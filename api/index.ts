import express from 'express';
import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.set('trust proxy', 1);

app.use(express.json({ limit: '12mb' }));

const ALLOWED_ORIGINS = new Set(
  [
    'https://viecai.asia',
    'https://www.viecai.asia',
    ...(process.env.ALLOWED_ORIGIN ? process.env.ALLOWED_ORIGIN.split(',') : []),
  ]
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean)
);

app.use('/api', (req, res, next) => {
  const origin = req.headers.origin?.replace(/\/+$/, '');
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

// ==================== V3.2 SECURITY, AUTH, QUOTA, AUDIT & PAYOS ====================
const FIREBASE_PROJECT_ID = (process.env.FIREBASE_PROJECT_ID || 'aqueous-zephyr-v4cnq').trim();
const ADMIN_EMAILS = new Set(
  ['taminhnghia.com@gmail.com', ...(process.env.ADMIN_EMAILS ? process.env.ADMIN_EMAILS.split(',') : [])]
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
);
const SERVER_ENV =
  process.env.VERCEL_ENV === 'production'
    ? 'production'
    : process.env.VERCEL_ENV === 'preview'
      ? 'staging'
      : process.env.NODE_ENV === 'production'
        ? 'production'
        : 'demo';

const AI_QUOTA_FREE = Math.max(1, Number(process.env.AI_DAILY_QUOTA_FREE) || 25);
const AI_QUOTA_PRO = Math.max(1, Number(process.env.AI_DAILY_QUOTA_PRO) || 250);
const AI_QUOTA_ENT = Math.max(1, Number(process.env.AI_DAILY_QUOTA_ENTERPRISE) || 2000);
const RATE_LIMIT_PER_MIN = Math.max(10, Number(process.env.RATE_LIMIT_PER_MIN_IP) || 60);
const REQUIRE_AUTH_AI_API = process.env.REQUIRE_AUTH_AI_API === 'true';

interface VerifiedUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

interface AuditEntry {
  id: string;
  ts: string;
  actor: string;
  action: string;
  target: string;
  status: 'ok' | 'denied' | 'error';
  detail?: string;
}

interface PayOSOrderRecord {
  orderCode: number;
  userId: string;
  packageId: string;
  packageName: string;
  amountVnd: number;
  voucherCode?: string;
  status: 'pending' | 'paid' | 'cancelled';
  checkoutUrl?: string;
  qrCode?: string;
  mode: 'live_payos' | 'payos_unconfigured';
  createdAt: string;
  paidAt?: string;
}

const SERVER_PACKAGE_CATALOG: Record<
  string,
  { id: string; name: string; amountVnd: number; durationDays: number; maxJobSlots: number; planTier: 'free' | 'pro' | 'enterprise' }
> = {
  pkg_starter: { id: 'pkg_starter', name: 'Gói Cơ Bản (Starter)', amountVnd: 1_490_000, durationDays: 30, maxJobSlots: 5, planTier: 'pro' },
  pkg_pro: { id: 'pkg_pro', name: 'Gói Chuyên Nghiệp AI (Growth)', amountVnd: 3_990_000, durationDays: 60, maxJobSlots: 15, planTier: 'pro' },
  pkg_enterprise: { id: 'pkg_enterprise', name: 'Gói Doanh Nghiệp (Enterprise)', amountVnd: 8_990_000, durationDays: 90, maxJobSlots: 50, planTier: 'enterprise' },
  pkg_branding: { id: 'pkg_branding', name: 'Gói Employer Branding Pro', amountVnd: 4_500_000, durationDays: 60, maxJobSlots: 10, planTier: 'pro' },
  pkg_credit_100: { id: 'pkg_credit_100', name: 'Gói 100 AI & CV Unlock Credits', amountVnd: 990_000, durationDays: 90, maxJobSlots: 0, planTier: 'pro' },
};

const auditLogBuffer: AuditEntry[] = [];
const payosOrders = new Map<number, PayOSOrderRecord>();
const processedWebhookOrderCodes = new Set<number>();
const rateLimitBuckets = new Map<string, number[]>();
const aiUsageDaily = new Map<string, { day: string; count: number }>();
const aiUsageMonthly = new Map<string, { month: string; count: number }>();
const systemCounters = {
  aiRequestsTotal: 0,
  aiErrorsTotal: 0,
  rateLimitedTotal: 0,
  quotaBlockedTotal: 0,
  payosOrdersCreated: 0,
  payosWebhooksVerified: 0,
  payosWebhooksRejected: 0,
  payosWebhooksDuplicate: 0,
  estimatedAiCostUsd: 0,
};

function hashActor(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 12);
}

function getClientIp(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

function recordAudit(actor: string, action: string, target: string, status: AuditEntry['status'], detail?: string) {
  auditLogBuffer.unshift({
    id: `aud_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    ts: new Date().toISOString(),
    actor: actor.slice(0, 64),
    action: action.slice(0, 80),
    target: target.slice(0, 120),
    status,
    ...(detail ? { detail: detail.slice(0, 200) } : {}),
  });
  if (auditLogBuffer.length > 500) {
    auditLogBuffer.length = 500;
  }
}

let cachedCerts: Record<string, string> = {};
let cachedCertsExpiresAt = 0;

async function fetchFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (Object.keys(cachedCerts).length > 0 && now < cachedCertsExpiresAt) {
    return cachedCerts;
  }
  const resp = await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
  if (!resp.ok) {
    throw new Error(`Không thể tải chứng chỉ xác thực Firebase (HTTP ${resp.status}).`);
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cc = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cc.match(/max-age=(\d+)/i);
  const maxAgeMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600_000;
  cachedCerts = certs;
  cachedCertsExpiresAt = now + Math.max(60_000, Math.min(maxAgeMs, 6 * 3600_000));
  return certs;
}

function base64UrlDecode(segment: string): Buffer {
  const normalized = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, 'base64');
}

async function verifyFirebaseIdToken(authHeader?: string): Promise<VerifiedUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const header = JSON.parse(base64UrlDecode(parts[0]).toString('utf8')) as { alg?: string; kid?: string };
  const payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf8')) as {
    iss?: string;
    aud?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    email_verified?: boolean;
  };

  if (header.alg !== 'RS256' || !header.kid) return null;
  const certs = await fetchFirebasePublicCerts();
  const cert = certs[header.kid];
  if (!cert) return null;

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${parts[0]}.${parts[1]}`);
  verifier.end();
  const validSig = verifier.verify(cert, base64UrlDecode(parts[2]));
  if (!validSig) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  if (!payload.sub || !payload.exp || payload.exp <= nowSec) return null;
  if (payload.iat && payload.iat > nowSec + 300) return null;
  if (payload.aud !== FIREBASE_PROJECT_ID) return null;
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;

  const email = (payload.email || '').toLowerCase();
  const emailVerified = Boolean(payload.email_verified);
  return {
    uid: payload.sub,
    email,
    emailVerified,
    isAdmin: emailVerified && ADMIN_EMAILS.has(email),
  };
}

function checkRateLimit(bucketKey: string, limitPerMin: number): { allowed: boolean; remaining: number; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - 60_000;
  const hits = (rateLimitBuckets.get(bucketKey) || []).filter((t) => t > windowStart);
  if (hits.length >= limitPerMin) {
    const oldest = hits[0] || now;
    rateLimitBuckets.set(bucketKey, hits);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((oldest + 60_000 - now) / 1000)),
    };
  }
  hits.push(now);
  rateLimitBuckets.set(bucketKey, hits);
  if (rateLimitBuckets.size > 5000) {
    rateLimitBuckets.clear();
  }
  return { allowed: true, remaining: Math.max(0, limitPerMin - hits.length), retryAfterSec: 0 };
}

function checkAndIncrementAiQuota(actorKey: string, dailyLimit: number): { allowed: boolean; usedToday: number; limit: number; usedMonth: number } {
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  const dayRec = aiUsageDaily.get(actorKey);
  const curDayCount = dayRec && dayRec.day === today ? dayRec.count : 0;
  const monthRec = aiUsageMonthly.get(actorKey);
  const curMonthCount = monthRec && monthRec.month === month ? monthRec.count : 0;

  if (curDayCount >= dailyLimit) {
    return { allowed: false, usedToday: curDayCount, limit: dailyLimit, usedMonth: curMonthCount };
  }
  const nextDay = curDayCount + 1;
  const nextMonth = curMonthCount + 1;
  aiUsageDaily.set(actorKey, { day: today, count: nextDay });
  aiUsageMonthly.set(actorKey, { month, count: nextMonth });
  return { allowed: true, usedToday: nextDay, limit: dailyLimit, usedMonth: nextMonth };
}

function signPayOSData(data: Record<string, unknown>, checksumKey: string): string {
  const sortedKeys = Object.keys(data).sort();
  const payload = sortedKeys
    .map((key) => {
      const value = data[key];
      const normalized = value === null || value === undefined ? '' : typeof value === 'object' ? JSON.stringify(value) : String(value);
      return `${key}=${normalized}`;
    })
    .join('&');
  return crypto.createHmac('sha256', checksumKey).update(payload).digest('hex');
}

function verifyPayOSSignature(data: Record<string, unknown>, signature: string, checksumKey: string): boolean {
  if (!signature || !checksumKey) return false;
  const expected = signPayOSData(data, checksumKey);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(signature, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// Attach optional verified user, enforce per-IP rate limiting, and enforce daily AI quotas
app.use('/api', async (req, res, next) => {
  if (req.path === '/health' || req.path === '/payments/payos/webhook' || req.path.startsWith('/seo/')) {
    next();
    return;
  }

  const ip = getClientIp(req);
  const rl = checkRateLimit(`ip:${ip}`, RATE_LIMIT_PER_MIN);
  res.setHeader('X-RateLimit-Remaining', String(rl.remaining));
  if (!rl.allowed) {
    systemCounters.rateLimitedTotal += 1;
    res.setHeader('Retry-After', String(rl.retryAfterSec));
    recordAudit(`ip_${hashActor(ip)}`, 'rate_limit_blocked', req.path, 'denied');
    res.status(429).json({ error: `Quá nhiều yêu cầu. Vui lòng thử lại sau ${rl.retryAfterSec} giây.` });
    return;
  }

  let verifiedUser: VerifiedUser | null = null;
  if (req.headers.authorization?.startsWith('Bearer ')) {
    try {
      verifiedUser = await verifyFirebaseIdToken(req.headers.authorization);
    } catch {
      verifiedUser = null;
    }
  }
  (req as any).verifiedUser = verifiedUser;

  if (req.path.startsWith('/ai/')) {
    if (REQUIRE_AUTH_AI_API && !verifiedUser) {
      recordAudit(`ip_${hashActor(ip)}`, 'ai_auth_required', req.path, 'denied');
      res.status(401).json({ error: 'Vui lòng đăng nhập tài khoản ViecAi.asia để sử dụng tính năng AI.' });
      return;
    }
    const actorKey = verifiedUser ? `uid:${verifiedUser.uid}` : `ip:${hashActor(ip)}`;
    const limit = verifiedUser?.isAdmin ? AI_QUOTA_ENT * 2 : verifiedUser ? AI_QUOTA_PRO : AI_QUOTA_FREE;
    const quota = checkAndIncrementAiQuota(actorKey, limit);
    res.setHeader('X-AI-Quota-Used', String(quota.usedToday));
    res.setHeader('X-AI-Quota-Limit', String(quota.limit));
    if (!quota.allowed) {
      systemCounters.quotaBlockedTotal += 1;
      recordAudit(actorKey, 'ai_quota_exceeded', req.path, 'denied', `${quota.usedToday}/${quota.limit}`);
      res.status(429).json({
        error: `Bạn đã dùng hết hạn mức AI hôm nay (${quota.usedToday}/${quota.limit}). Vui lòng quay lại ngày mai hoặc nâng cấp gói doanh nghiệp.`,
      });
      return;
    }
    systemCounters.aiRequestsTotal += 1;
    systemCounters.estimatedAiCostUsd = Number((systemCounters.estimatedAiCostUsd + 0.0004).toFixed(4));
  }

  next();
});

let cachedAi: GoogleGenAI | null = null;
let cachedApiKey = '';

function getAiClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('Máy chủ chưa được cấu hình GEMINI_API_KEY.');
  }
  if (!cachedAi || cachedApiKey !== apiKey) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedApiKey = apiKey;
  }
  return cachedAi;
}

const AI_MODEL = (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
const FREE_MODEL_CHAIN = [AI_MODEL, 'gemini-helium', 'gemini-4-hydrogen'].filter(
  (m, idx, arr) => Boolean(m) && arr.indexOf(m) === idx
);

function isRetryableModelError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  if (msg.includes('api_key') || msg.includes('permission_denied') || msg.includes('403')) {
    return false;
  }
  return (
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('429') ||
    msg.includes('resource_exhausted') ||
    msg.includes('timeout') ||
    msg.includes('404') ||
    msg.includes('not_found') ||
    msg.includes('500')
  );
}

async function createInteractionWithFallback(params: Record<string, any>): Promise<any> {
  const client = getAiClient();
  const baseModel = typeof params.model === 'string' ? params.model : AI_MODEL;
  const candidates = [baseModel, ...FREE_MODEL_CHAIN].filter(
    (m, idx, arr) => Boolean(m) && arr.indexOf(m) === idx
  );
  let lastErr: unknown;

  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const attempt = client.interactions.create({ ...params, model } as any);
      attempt.catch(() => {});
      const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`Timeout after 18s on ${model}`)), 18000);
      });
      return await Promise.race([attempt, timeout]);
    } catch (err) {
      lastErr = err;
      const canRetry = i < candidates.length - 1 && isRetryableModelError(err);
      console.warn(
        `[ViecAI Model Fallback] ${model} failed (${err instanceof Error ? err.message : String(err)})${canRetry ? ' -> switching to next free Gemini model' : ''}`
      );
      if (!canRetry) throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  throw lastErr;
}

function sendAiError(res: express.Response, err: unknown, fallbackMsg: string) {
  const message = err instanceof Error ? err.message : String(err);
  console.error('[ViecAI Server Error]:', message);

  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: `${fallbackMsg}: Máy chủ chưa được cấu hình GEMINI_API_KEY.`,
    });
    return;
  }

  const status =
    message.includes('429') || message.includes('RESOURCE_EXHAUSTED')
      ? 429
      : message.includes('403') || message.includes('PERMISSION_DENIED') || message.includes('API_KEY')
        ? 403
        : message.includes('404') || message.includes('NOT_FOUND')
          ? 404
          : message.includes('503') || message.includes('UNAVAILABLE') || message.includes('high demand')
            ? 503
            : 500;

  const friendlyDetail =
    status === 503
      ? 'Dịch vụ AI đang quá tải tạm thời, vui lòng thử lại sau ít phút.'
      : status === 429
        ? 'Vượt giới hạn lượt gọi AI tạm thời, vui lòng thử lại sau.'
        : message;

  res.status(status).json({ error: `${fallbackMsg}: ${friendlyDetail}` });
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'viecai-api',
    version: '3.2.0',
    env: SERVER_ENV,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    payosConfigured: Boolean(
      process.env.PAYOS_CLIENT_ID && process.env.PAYOS_API_KEY && process.env.PAYOS_CHECKSUM_KEY
    ),
    firebaseAuthProject: FIREBASE_PROJECT_ID,
    firebaseAdminConfigured: Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON),
    model: AI_MODEL,
    fallbackModels: FREE_MODEL_CHAIN,
    uptimeSec: Math.round(process.uptime()),
  });
});

// ==================== V3.2 QUOTA, MONITORING, AUDIT & SEO ROUTES ====================
app.get('/api/usage/me', (req, res) => {
  const user = (req as any).verifiedUser as VerifiedUser | null;
  if (!user) {
    return res.status(401).json({ error: 'Cần đăng nhập để xem hạn mức AI.' });
  }
  const actorKey = `uid:${user.uid}`;
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  const dayRec = aiUsageDaily.get(actorKey);
  const monthRec = aiUsageMonthly.get(actorKey);
  const limit = user.isAdmin ? AI_QUOTA_ENT * 2 : AI_QUOTA_PRO;
  return res.json({
    uid: user.uid,
    isAdmin: user.isAdmin,
    usedToday: dayRec && dayRec.day === today ? dayRec.count : 0,
    dailyLimit: limit,
    usedMonth: monthRec && monthRec.month === month ? monthRec.count : 0,
    resetDate: today,
  });
});

app.get('/api/admin/monitoring', (req, res) => {
  const user = (req as any).verifiedUser as VerifiedUser | null;
  if (!user || !user.isAdmin) {
    recordAudit(user?.uid || `ip_${hashActor(getClientIp(req))}`, 'admin_monitoring_access', '/api/admin/monitoring', 'denied');
    return res.status(403).json({ error: 'Chỉ Quản trị viên đã xác thực mới được xem giám sát hệ thống.' });
  }
  const mem = process.memoryUsage();
  return res.json({
    version: '3.2.0',
    env: SERVER_ENV,
    counters: systemCounters,
    activeOrdersCount: payosOrders.size,
    processedWebhooksCount: processedWebhookOrderCodes.size,
    auditLogCount: auditLogBuffer.length,
    memoryRssMb: Math.round(mem.rss / (1024 * 1024)),
    uptimeSec: Math.round(process.uptime()),
  });
});

app.get('/api/admin/audit-logs', (req, res) => {
  const user = (req as any).verifiedUser as VerifiedUser | null;
  if (!user || !user.isAdmin) {
    recordAudit(user?.uid || `ip_${hashActor(getClientIp(req))}`, 'admin_audit_access', '/api/admin/audit-logs', 'denied');
    return res.status(403).json({ error: 'Chỉ Quản trị viên đã xác thực mới được xem Audit Log.' });
  }
  const limitParam = Math.min(200, Math.max(10, Number(req.query.limit) || 50));
  return res.json({
    total: auditLogBuffer.length,
    logs: auditLogBuffer.slice(0, limitParam),
  });
});

app.get('/api/seo/robots.txt', (_req, res) => {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.send(
    ['User-agent: *', 'Allow: /', 'Disallow: /api/admin/', 'Disallow: /api/payments/', 'Disallow: /admin', 'Sitemap: https://viecai.asia/api/seo/sitemap.xml'].join('\n')
  );
});

app.get('/api/seo/sitemap.xml', (_req, res) => {
  const base = 'https://viecai.asia';
  const staticPaths = ['/', '/?view=companies', '/?view=cv-builder', '/?view=ecosystem', '/?view=tools', '/?view=assessments'];
  const xmlItems = staticPaths
    .map((p) => `<url><loc>${base}${p.replace(/&/g, '&amp;')}</loc><changefreq>daily</changefreq><priority>${p === '/' ? '1.0' : '0.8'}</priority></url>`)
    .join('');
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${xmlItems}</urlset>`);
});

// ==================== V3.2 PAYOS PAYMENT GATEWAY ====================
app.post('/api/payments/payos/create-order', async (req, res) => {
  const user = (req as any).verifiedUser as VerifiedUser | null;
  if (!user) {
    return res.status(401).json({ error: 'Vui lòng đăng nhập để tạo đơn thanh toán PayOS.' });
  }
  const { packageId, voucherCode } = req.body ?? {};
  const pkg = SERVER_PACKAGE_CATALOG[String(packageId || '')];
  if (!pkg) {
    return res.status(400).json({ error: 'Gói dịch vụ không hợp lệ.' });
  }

  let amountVnd = pkg.amountVnd;
  let appliedVoucher: string | undefined;
  const vCode = String(voucherCode || '').trim().toUpperCase();
  if (vCode === 'VIECAI20' && amountVnd >= 1_000_000) {
    amountVnd = Math.max(100_000, Math.round(amountVnd * 0.8));
    appliedVoucher = vCode;
  } else if (vCode === 'PRO500K' && amountVnd >= 1_500_000) {
    amountVnd = Math.max(100_000, amountVnd - 500_000);
    appliedVoucher = vCode;
  }

  const orderCode = Number(`${Date.now().toString().slice(-8)}${Math.floor(10 + Math.random() * 89)}`);
  const clientId = (process.env.PAYOS_CLIENT_ID || '').trim();
  const apiKey = (process.env.PAYOS_API_KEY || '').trim();
  const checksumKey = (process.env.PAYOS_CHECKSUM_KEY || '').trim();

  if (!clientId || !apiKey || !checksumKey) {
    const pendingOrder: PayOSOrderRecord = {
      orderCode,
      userId: user.uid,
      packageId: pkg.id,
      packageName: pkg.name,
      amountVnd,
      voucherCode: appliedVoucher,
      status: 'pending',
      mode: 'payos_unconfigured',
      createdAt: new Date().toISOString(),
    };
    payosOrders.set(orderCode, pendingOrder);
    systemCounters.payosOrdersCreated += 1;
    recordAudit(user.uid, 'payos_order_created_sandbox', String(orderCode), 'ok', `${pkg.id}:${amountVnd}`);
    return res.json({
      order: pendingOrder,
      notice:
        'Đơn hàng đang ở trạng thái chờ thanh toán (pending). Cấu hình PAYOS_CLIENT_ID, PAYOS_API_KEY và PAYOS_CHECKSUM_KEY trên server để tạo mã QR PayOS thật và kích hoạt tự động qua webhook.',
    });
  }

  try {
    const returnUrl = process.env.PAYOS_RETURN_URL || 'https://viecai.asia/?payment=success';
    const cancelUrl = process.env.PAYOS_CANCEL_URL || 'https://viecai.asia/?payment=cancelled';
    const description = `ViecAI ${pkg.id.replace('pkg_', '').toUpperCase()} ${orderCode}`.slice(0, 25);
    const sigPayload = { amount: amountVnd, cancelUrl, description, orderCode, returnUrl };
    const signature = signPayOSData(sigPayload, checksumKey);

    const payosRes = await fetch('https://api-merchant.payos.vn/v2/payment-requests', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-client-id': clientId,
        'x-api-key': apiKey,
      },
      body: JSON.stringify({ ...sigPayload, signature }),
    });
    const payosJson = (await payosRes.json().catch(() => ({}))) as any;
    if (!payosRes.ok || payosJson?.code !== '00') {
      recordAudit(user.uid, 'payos_order_failed', String(orderCode), 'error', payosJson?.desc || `HTTP ${payosRes.status}`);
      return res.status(502).json({ error: `PayOS từ chối tạo đơn: ${payosJson?.desc || `HTTP ${payosRes.status}`}` });
    }

    const order: PayOSOrderRecord = {
      orderCode,
      userId: user.uid,
      packageId: pkg.id,
      packageName: pkg.name,
      amountVnd,
      voucherCode: appliedVoucher,
      status: 'pending',
      checkoutUrl: payosJson.data?.checkoutUrl,
      qrCode: payosJson.data?.qrCode,
      mode: 'live_payos',
      createdAt: new Date().toISOString(),
    };
    payosOrders.set(orderCode, order);
    systemCounters.payosOrdersCreated += 1;
    recordAudit(user.uid, 'payos_order_created_live', String(orderCode), 'ok', `${pkg.id}:${amountVnd}`);
    return res.json({ order });
  } catch (err) {
    recordAudit(user.uid, 'payos_order_exception', String(orderCode), 'error');
    return res.status(500).json({ error: `Không thể kết nối cổng thanh toán PayOS: ${err instanceof Error ? err.message : String(err)}` });
  }
});

app.post('/api/payments/payos/webhook', (req, res) => {
  const checksumKey = (process.env.PAYOS_CHECKSUM_KEY || '').trim();
  const body = req.body ?? {};
  const data = body.data;
  const signature = String(body.signature || '');

  if (!checksumKey) {
    return res.status(503).json({ error: 'Máy chủ chưa cấu hình PAYOS_CHECKSUM_KEY để xác minh chữ ký webhook.' });
  }
  if (!data || typeof data !== 'object' || !verifyPayOSSignature(data, signature, checksumKey)) {
    systemCounters.payosWebhooksRejected += 1;
    recordAudit(`ip_${hashActor(getClientIp(req))}`, 'payos_webhook_invalid_sig', String(data?.orderCode || 'unknown'), 'denied');
    return res.status(401).json({ error: 'Chữ ký webhook PayOS không hợp lệ.' });
  }

  const orderCode = Number(data.orderCode);
  const amount = Number(data.amount);
  const code = String(data.code || body.code || '');

  if (processedWebhookOrderCodes.has(orderCode)) {
    systemCounters.payosWebhooksDuplicate += 1;
    return res.json({ ok: true, duplicate: true, orderCode });
  }

  const order = payosOrders.get(orderCode);
  if (order && amount !== order.amountVnd) {
    systemCounters.payosWebhooksRejected += 1;
    recordAudit('payos_webhook', 'payos_amount_mismatch', String(orderCode), 'denied', `expected:${order.amountVnd},got:${amount}`);
    return res.status(400).json({ error: 'Số tiền thanh toán không khớp với đơn hàng.' });
  }

  if (code === '00') {
    processedWebhookOrderCodes.add(orderCode);
    if (order) {
      order.status = 'paid';
      order.paidAt = new Date().toISOString();
    }
    systemCounters.payosWebhooksVerified += 1;
    recordAudit('payos_webhook', 'payos_payment_verified', String(orderCode), 'ok', `amount:${amount}`);
  }

  return res.json({ ok: true, verified: true, orderCode, paid: code === '00' });
});

app.get('/api/payments/payos/status/:orderCode', (req, res) => {
  const user = (req as any).verifiedUser as VerifiedUser | null;
  if (!user) {
    return res.status(401).json({ error: 'Cần đăng nhập để kiểm tra trạng thái đơn hàng.' });
  }
  const code = Number(req.params.orderCode);
  const order = payosOrders.get(code);
  if (!order) {
    return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
  }
  if (order.userId !== user.uid && !user.isAdmin) {
    return res.status(403).json({ error: 'Không có quyền xem đơn hàng của tài khoản khác.' });
  }
  return res.json({ order });
});

// 1. AI Resume Screening & Job Matching
app.post('/api/ai/match-candidate', async (req, res) => {
  try {
    const { candidateProfile, job } = req.body ?? {};
    if (!candidateProfile || !job) {
      return res.status(400).json({ error: 'Thiếu dữ liệu hồ sơ ứng viên hoặc tin tuyển dụng.' });
    }

    const prompt = `Bạn là chuyên gia nhân sự và hệ thống lọc hồ sơ AI tại Việt Nam.
Hãy phân tích mức độ phù hợp giữa ứng viên và vị trí tuyển dụng sau bằng tiếng Việt tự nhiên, súc tích, chính xác:

TIN TUYỂN DỤNG:
- Tiêu đề: ${String(job.title || '').slice(0, 180)}
- Công ty: ${String(job.companyName || '').slice(0, 150)}
- Cấp bậc: ${String(job.level || '').slice(0, 60)}
- Địa điểm: ${String(job.location || '').slice(0, 100)}
- Kỹ năng yêu cầu: ${Array.isArray(job.skills) ? job.skills.slice(0, 15).join(', ') : ''}
- Mô tả: ${String(job.description || '').slice(0, 1500)}

HỒ SƠ ỨNG VIÊN:
- Chức danh / Tiêu đề: ${String(candidateProfile.roleTitle || candidateProfile.headline || '').slice(0, 180)}
- Kinh nghiệm: ${String(candidateProfile.experienceYears ?? 0)} năm
- Kỹ năng: ${Array.isArray(candidateProfile.skills) ? candidateProfile.skills.slice(0, 20).join(', ') : ''}
- Tóm tắt hồ sơ: ${String(candidateProfile.summary || '').slice(0, 1500)}

Đánh giá điểm tương thích từ 0 đến 100, nêu rõ điểm mạnh phù hợp, kỹ năng còn thiếu và lời khuyên ngắn gọn để tăng tỷ lệ trúng tuyển.`;

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            score: { type: 'integer', description: 'Điểm tương thích từ 0 đến 100' },
            verdict: { type: 'string', description: 'Đánh giá ngắn gọn 1 câu' },
            reasons: {
              type: 'array',
              items: { type: 'string' },
              description: '3 đến 4 lý do phù hợp nổi bật',
            },
            missingSkills: {
              type: 'array',
              items: { type: 'string' },
              description: 'Danh sách kỹ năng cần bổ sung (tối đa 4)',
            },
            advice: { type: 'string', description: 'Lời khuyên cải thiện hồ sơ cho vị trí này' },
          },
          required: ['score', 'verdict', 'reasons', 'missingSkills', 'advice'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể phân tích tương thích hồ sơ AI');
  }
});

// 2. AI Job Recommendations based on Candidate Profile
app.post('/api/ai/recommend-jobs', async (req, res) => {
  try {
    const { profile, jobs } = req.body ?? {};
    if (!profile || !Array.isArray(jobs) || jobs.length === 0) {
      return res.status(400).json({ error: 'Thiếu dữ liệu hồ sơ hoặc danh sách việc làm.' });
    }

    const compactJobs = jobs.slice(0, 12).map((j: any) => ({
      id: String(j.id || ''),
      title: String(j.title || '').slice(0, 120),
      companyName: String(j.companyName || '').slice(0, 80),
      location: String(j.location || '').slice(0, 60),
      level: String(j.level || '').slice(0, 40),
      salaryLabel: String(j.salaryLabel || '').slice(0, 50),
      skills: Array.isArray(j.skills) ? j.skills.slice(0, 8) : [],
    }));

    const prompt = `Dựa trên hồ sơ ứng viên dưới đây, hãy chấm điểm mức độ phù hợp (0-100) và viết lý do gợi ý ngắn gọn bằng tiếng Việt cho tối đa 5 công việc phù hợp nhất.

Hồ sơ ứng viên:
- Chức danh mong muốn: ${String(profile.headline || 'Ứng viên tìm việc').slice(0, 150)}
- Kỹ năng: ${Array.isArray(profile.skills) ? profile.skills.slice(0, 20).join(', ') : 'Chưa cập nhật'}
- Khu vực ưu tiên: ${String(profile.location || 'Toàn quốc').slice(0, 80)}
- Kinh nghiệm: ${String(profile.experienceYears ?? 1)} năm
- Mức lương mong muốn: ${String(profile.desiredSalary || 'Thỏa thuận').slice(0, 60)}

Danh sách việc làm:
${JSON.stringify(compactJobs)}`;

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recommendations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  jobId: { type: 'string' },
                  matchScore: { type: 'integer' },
                  reason: { type: 'string' },
                },
                required: ['jobId', 'matchScore', 'reason'],
              },
            },
          },
          required: ['recommendations'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{"recommendations":[]}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể gợi ý việc làm AI');
  }
});

// 3. AI Smart CV Enhancer & ATS Scorer
app.post('/api/ai/enhance-cv', async (req, res) => {
  try {
    const { cv, targetRole } = req.body ?? {};
    if (!cv) {
      return res.status(400).json({ error: 'Thiếu dữ liệu CV.' });
    }

    const prompt = `Bạn là chuyên gia tối ưu hóa CV chuẩn ATS hàng đầu tại Việt Nam.
Hãy nâng cấp CV sau cho vị trí mục tiêu "${String(targetRole || cv.roleTitle || 'Chuyên viên').slice(0, 120)}".
Viết lại phần tóm tắt bản thân (summary) thật ấn tượng theo hướng định lượng thành tựu, tối ưu hóa mô tả kinh nghiệm (dùng động từ mạnh + số liệu cụ thể), đề xuất thêm từ khóa kỹ năng chuẩn ATS và chấm điểm ATS (0-100). Trả lời hoàn toàn bằng tiếng Việt chuyên nghiệp.

CV hiện tại:
${JSON.stringify({
  fullName: cv.fullName,
  roleTitle: cv.roleTitle,
  summary: cv.summary,
  skills: cv.skills,
  experiences: cv.experiences,
}).slice(0, 4000)}`;

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            improvedSummary: { type: 'string' },
            suggestedSkills: { type: 'array', items: { type: 'string' } },
            improvedExperiences: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  company: { type: 'string' },
                  role: { type: 'string' },
                  period: { type: 'string' },
                  highlights: { type: 'string' },
                },
                required: ['company', 'role', 'period', 'highlights'],
              },
            },
            atsScore: { type: 'integer' },
            feedback: { type: 'string' },
          },
          required: ['improvedSummary', 'suggestedSkills', 'improvedExperiences', 'atsScore', 'feedback'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể tối ưu CV bằng AI');
  }
});

// 4. 24/7 AI Career Advisor Chatbot
app.post('/api/ai/career-chat', async (req, res) => {
  try {
    const { messages, userContext } = req.body ?? {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Tin nhắn không hợp lệ.' });
    }

    const transcript = messages
      .slice(-10)
      .map((m: any) => `${m.role === 'user' ? 'Người dùng' : 'Cố vấn ViecAi.asia'}: ${String(m.text || '').slice(0, 1200)}`)
      .join('\n');

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      system_instruction: `Bạn là Cố vấn Nghề nghiệp 24/7 của nền tảng tuyển dụng ViecAi.asia tại Việt Nam.
Tư vấn tận tâm, thực tế về: định hướng nghề nghiệp, đàm phán lương theo mặt bằng thị trường Việt Nam (Triệu VNĐ), chuẩn bị phỏng vấn, viết CV chuẩn ATS, chuyển ngành và kỹ năng phát triển sự nghiệp.
Trả lời bằng tiếng Việt rõ ràng, ngắn gọn, có cấu trúc gạch đầu dòng dễ đọc.
Ngữ cảnh người dùng: ${String(userContext || 'Ứng viên đang tìm việc tại Việt Nam').slice(0, 400)}`,
      input: transcript,
      store: false,
      generation_config: { thinking_level: 'low' },
    });

    res.json({ reply: interaction.output_text || 'Xin lỗi, tôi chưa thể phản hồi ngay lúc này.' });
  } catch (err) {
    sendAiError(res, err, 'Lỗi kết nối cố vấn nghề nghiệp AI');
  }
});

// 5. AI Mock Video Interview Evaluation & Question Generation
app.post('/api/ai/evaluate-interview', async (req, res) => {
  try {
    const { role, question, answerTranscript, durationSeconds } = req.body ?? {};
    if (!role || !question || !answerTranscript) {
      return res.status(400).json({ error: 'Thiếu nội dung câu trả lời phỏng vấn.' });
    }

    const prompt = `Bạn là Giám đốc Tuyển dụng (Hiring Manager) tại một tập đoàn công nghệ hàng đầu Việt Nam.
Hãy đánh giá câu trả lời phỏng vấn thử qua video của ứng viên cho vị trí "${String(role).slice(0, 120)}".

Câu hỏi phỏng vấn: "${String(question).slice(0, 400)}"
Thời lượng trả lời: ${Number(durationSeconds || 45)} giây
Nội dung câu trả lời của ứng viên:
"${String(answerTranscript).slice(0, 2500)}"

Chấm điểm từ 0 đến 100 theo mô hình STAR (Situation - Task - Action - Result), đánh giá độ tự tin/mạch lạc, nêu điểm mạnh, điểm cần cải thiện và gợi ý câu trả lời mẫu ngắn gọn bằng tiếng Việt.`;

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            score: { type: 'integer' },
            levelBadge: { type: 'string' },
            summaryFeedback: { type: 'string' },
            strengths: { type: 'array', items: { type: 'string' } },
            improvements: { type: 'array', items: { type: 'string' } },
            sampleBetterAnswer: { type: 'string' },
          },
          required: ['score', 'levelBadge', 'summaryFeedback', 'strengths', 'improvements', 'sampleBetterAnswer'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể chấm điểm phỏng vấn AI');
  }
});

// 6. AI Job Description Generator for Employers
app.post('/api/ai/generate-jd', async (req, res) => {
  try {
    const { title, companyName, level, salaryLabel, location } = req.body ?? {};
    if (!title) {
      return res.status(400).json({ error: 'Vui lòng nhập chức danh tuyển dụng.' });
    }

    const prompt = `Hãy viết tin tuyển dụng (JD) chuyên nghiệp, thu hút ứng viên giỏi tại Việt Nam cho vị trí:
- Chức danh: ${String(title).slice(0, 150)}
- Doanh nghiệp: ${String(companyName || 'Doanh nghiệp công nghệ').slice(0, 120)}
- Cấp bậc: ${String(level || 'Middle/Senior').slice(0, 60)}
- Mức lương: ${String(salaryLabel || 'Cạnh tranh').slice(0, 80)}
- Địa điểm: ${String(location || 'TP. Hồ Chí Minh').slice(0, 80)}

Trả về JSON gồm mô tả công việc (description), danh sách yêu cầu (requirements, 4-5 ý), phúc lợi nổi bật (benefits, 4-5 ý), và bộ kỹ năng chính (skills, 5-7 từ khóa).`;

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            description: { type: 'string' },
            requirements: { type: 'array', items: { type: 'string' } },
            benefits: { type: 'array', items: { type: 'string' } },
            skills: { type: 'array', items: { type: 'string' } },
          },
          required: ['description', 'requirements', 'benefits', 'skills'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể tạo nội dung JD bằng AI');
  }
});

// 7. AI CV Parser (PDF / Image / Raw Text -> Structured ATS CV)
app.post('/api/ai/parse-cv', async (req, res) => {
  try {
    const { base64Data, fileBase64, mimeType, rawText } = req.body ?? {};
    const encodedData = base64Data || fileBase64;
    if (!encodedData && !rawText) {
      return res.status(400).json({ error: 'Vui lòng tải lên tệp CV (PDF/Ảnh/TXT) hoặc dán nội dung CV.' });
    }

    const instructionText = `Bạn là hệ thống AI CV Parser chuẩn ATS. Hãy trích xuất đầy đủ thông tin từ CV sau thành JSON tiếng Việt sạch, mạch lạc, không bịa đặt dữ liệu, đồng thời chấm điểm ATS ban đầu (0-100) và đưa nhận xét ngắn gọn.`;

    const inputBlocks: any[] = [];
    if (encodedData && mimeType) {
      if (mimeType.startsWith('image/')) {
        inputBlocks.push({ type: 'image', mime_type: mimeType, data: String(encodedData) });
      } else {
        inputBlocks.push({ type: 'document', mime_type: mimeType, data: String(encodedData) });
      }
      inputBlocks.push({ type: 'text', text: instructionText });
    } else {
      inputBlocks.push({
        type: 'text',
        text: `${instructionText}\n\nNỘI DUNG CV:\n${String(rawText).slice(0, 8000)}`,
      });
    }

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: inputBlocks,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            fullName: { type: 'string' },
            roleTitle: { type: 'string' },
            email: { type: 'string' },
            phone: { type: 'string' },
            location: { type: 'string' },
            summary: { type: 'string' },
            skills: { type: 'array', items: { type: 'string' } },
            experiences: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  company: { type: 'string' },
                  role: { type: 'string' },
                  period: { type: 'string' },
                  highlights: { type: 'string' },
                },
                required: ['company', 'role', 'period', 'highlights'],
              },
            },
            education: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  school: { type: 'string' },
                  degree: { type: 'string' },
                  period: { type: 'string' },
                },
                required: ['school', 'degree', 'period'],
              },
            },
            projects: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  role: { type: 'string' },
                  impact: { type: 'string' },
                },
                required: ['name', 'role', 'impact'],
              },
            },
            atsScore: { type: 'integer' },
            aiFeedback: { type: 'string' },
          },
          required: ['fullName', 'roleTitle', 'summary', 'skills', 'experiences', 'atsScore', 'aiFeedback'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể bóc tách dữ liệu CV bằng AI');
  }
});

// 8. AI Salary Offer Negotiation Coach
app.post('/api/ai/negotiate-salary', async (req, res) => {
  try {
    const { role, experienceYears, city, currentGross, offeredGross, skills } = req.body ?? {};
    const prompt = `Bạn là chuyên gia đàm phán thu nhập và phúc lợi cấp cao tại thị trường lao động Việt Nam.
Phân tích và xây dựng chiến lược đàm phán lương bằng tiếng Việt cho ứng viên:
- Vị trí: "${String(role || 'Chuyên gia công nghệ').slice(0, 120)}" (${Number(experienceYears || 3)} năm kinh nghiệm)
- Khu vực: ${String(city || 'TP. Hồ Chí Minh / Hà Nội').slice(0, 80)}
- Lương Gross hiện tại: ${Number(currentGross || 0)} triệu VNĐ/tháng
- Mức Offer đang nhận: ${Number(offeredGross || 0)} triệu VNĐ/tháng
- Kỹ năng nổi bật: ${String(skills || 'Không cung cấp').slice(0, 400)}

Trả về JSON gồm:
- marketAssessment: đánh giá ngắn gọn mức Offer so với mặt bằng thị trường VN
- recommendedAskGross: mức lương Gross hợp lý nên đề xuất (VD: "54 - 58 triệu VNĐ/tháng")
- negotiationScript: 1 mẫu tin nhắn/email phản hồi HR lịch sự, chuyên nghiệp, thuyết phục
- tactics: 3 chiến thuật thương lượng thực tế (lương cứng, thưởng ký hợp đồng, review sớm 6 tháng, ESOP/Hybrid).`;

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            marketAssessment: { type: 'string' },
            recommendedAskGross: { type: 'string' },
            negotiationScript: { type: 'string' },
            tactics: { type: 'array', items: { type: 'string' } },
          },
          required: ['marketAssessment', 'recommendedAskGross', 'negotiationScript', 'tactics'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể tạo kịch bản đàm phán lương AI');
  }
});

// 9. AI Skill Gap & Career Roadmap Generator
app.post('/api/ai/career-roadmap', async (req, res) => {
  try {
    const { currentRole, targetRole, currentSkills, experienceYears } = req.body ?? {};
    const prompt = `Bạn là Giám đốc phát triển năng lực nghề nghiệp tại Việt Nam.
Hãy phân tích lỗ hổng kỹ năng (Skill Gap) và lập lộ trình phát triển sự nghiệp thực chiến cho ứng viên:
- Vị trí hiện tại: ${String(currentRole || 'Middle Developer').slice(0, 120)} (${Number(experienceYears || 2)} năm kinh nghiệm)
- Mục tiêu: ${String(targetRole || 'Senior Engineer').slice(0, 120)}
- Kỹ năng hiện có: ${Array.isArray(currentSkills) ? currentSkills.slice(0, 20).join(', ') : String(currentSkills || '')}

Trả về JSON tiếng Việt gồm:
- readinessScore: điểm độ sẵn sàng hiện tại (0-100)
- estimatedMonths: số tháng dự kiến để đạt mục tiêu (số nguyên từ 3 đến 18)
- salaryUpside: khoảng thu nhập tiềm năng khi đạt vị trí mục tiêu (VD: "55 - 80 triệu VNĐ/tháng")
- missingSkills: danh sách 4-6 kỹ năng trọng yếu còn thiếu
- phases: 3 giai đoạn hành động cụ thể, mỗi giai đoạn có title, duration (VD: "Tháng 1 - 2"), focus (trọng tâm học & thực hành), deliverable (sản phẩm/dự án thực tế để ghi vào CV).`;

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            readinessScore: { type: 'integer' },
            estimatedMonths: { type: 'integer' },
            salaryUpside: { type: 'string' },
            missingSkills: { type: 'array', items: { type: 'string' } },
            phases: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  duration: { type: 'string' },
                  focus: { type: 'string' },
                  deliverable: { type: 'string' },
                },
                required: ['title', 'duration', 'focus', 'deliverable'],
              },
            },
          },
          required: ['readinessScore', 'estimatedMonths', 'salaryUpside', 'missingSkills', 'phases'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể lập lộ trình sự nghiệp AI');
  }
});

// 10. AI Headhunt Talent Pool Search
app.post('/api/ai/headhunt-search', async (req, res) => {
  try {
    const queryText = req.body?.query || req.body?.queryText;
    const talentList = req.body?.talents || req.body?.candidates;
    if (!queryText || !Array.isArray(talentList)) {
      return res.status(400).json({ error: 'Thiếu yêu cầu tìm kiếm ứng viên.' });
    }

    const prompt = `Bạn là Headhunter AI chuyên săn nhân sự cấp cao tại Việt Nam.
Dựa trên yêu cầu tuyển dụng: "${String(queryText).slice(0, 500)}"
Hãy đưa ra 1 câu nhận định tổng quan (summary) và chấm điểm (0-100) kèm lý do ngắn gọn bằng tiếng Việt cho từng ứng viên trong danh sách dưới đây (sắp xếp từ cao đến thấp, dùng đúng "id" làm "talentId"):
${JSON.stringify(talentList.slice(0, 12))}`;

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            matches: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  talentId: { type: 'string' },
                  matchScore: { type: 'integer' },
                  reason: { type: 'string' },
                },
                required: ['talentId', 'matchScore', 'reason'],
              },
            },
          },
          required: ['summary', 'matches'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{"summary":"","matches":[]}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể tìm kiếm ứng viên Headhunt AI');
  }
});

// 11. AI 1-Click JD-to-CV Tailoring & ATS Keyword Scanner
app.post('/api/ai/tailor-cv', async (req, res) => {
  try {
    const { cv, job } = req.body ?? {};
    if (!job) {
      return res.status(400).json({ error: 'Thiếu dữ liệu tin tuyển dụng để tối ưu CV.' });
    }

    const prompt = `Bạn là chuyên gia tối ưu CV vượt qua hệ thống ATS hàng đầu tại Việt Nam.
Hãy đối chiếu hồ sơ ứng viên dưới đây với tin tuyển dụng mục tiêu và đề xuất bản may đo CV + thư ứng tuyển + tin nhắn mở đầu gửi HR bằng tiếng Việt chuyên nghiệp, sắc bén:

TIN TUYỂN DỤNG MỤC TIÊU:
- Chức danh: ${String(job.title || '').slice(0, 180)}
- Công ty: ${String(job.companyName || '').slice(0, 150)}
- Cấp bậc: ${String(job.level || '').slice(0, 60)}
- Kỹ năng yêu cầu: ${Array.isArray(job.skills) ? job.skills.slice(0, 15).join(', ') : ''}
- Yêu cầu chính: ${Array.isArray(job.requirements) ? job.requirements.slice(0, 8).join(' | ') : ''}
- Mô tả: ${String(job.description || '').slice(0, 1500)}

HỒ SƠ / CV HIỆN TẠI CỦA ỨNG VIÊN:
- Họ tên: ${String(cv?.fullName || 'Ứng viên').slice(0, 100)}
- Chức danh: ${String(cv?.roleTitle || '').slice(0, 150)}
- Tóm tắt: ${String(cv?.summary || '').slice(0, 1200)}
- Kỹ năng hiện có: ${Array.isArray(cv?.skills) ? cv.skills.slice(0, 20).join(', ') : ''}

Trả về JSON gồm: điểm ATS hiện tại (0-100), các từ khóa quan trọng trong JD còn thiếu trong CV, đoạn tóm tắt mục tiêu nghề nghiệp đã được viết lại khớp JD, 3 gạch đầu dòng kinh nghiệm định lượng (Action + Metric) gợi ý đưa vào CV, 1 bức thư ứng tuyển ngắn gọn thuyết phục (120-180 chữ) và 1 tin nhắn mở đầu thân thiện chuyên nghiệp để gửi trực tiếp cho HR.`;

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            atsScore: { type: 'integer' },
            missingKeywords: { type: 'array', items: { type: 'string' } },
            tailoredSummary: { type: 'string' },
            bulletSuggestions: { type: 'array', items: { type: 'string' } },
            coverLetter: { type: 'string' },
            hrIntroMessage: { type: 'string' },
          },
          required: [
            'atsScore',
            'missingKeywords',
            'tailoredSummary',
            'bulletSuggestions',
            'coverLetter',
            'hrIntroMessage',
          ],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể tối ưu CV theo JD bằng AI');
  }
});

// 12. AI Vietnam Labor Contract & Offer Letter Auditor
app.post('/api/ai/review-contract', async (req, res) => {
  try {
    const { contractText, role, grossSalaryM } = req.body ?? {};
    if (!contractText || String(contractText).trim().length < 20) {
      return res.status(400).json({ error: 'Vui lòng dán nội dung hợp đồng hoặc Offer Letter (tối thiểu 20 ký tự).' });
    }

    const prompt = `Bạn là chuyên gia pháp lý lao động tại Việt Nam, am hiểu sâu sắc Bộ luật Lao động 2019 (Luật số 45/2019/QH14) và Luật BHXH.
Hãy rà soát nội dung Hợp đồng thử việc / Hợp đồng lao động / Offer Letter dưới đây cho vị trí "${String(role || 'Nhân sự').slice(0, 120)}" (mức lương tham khảo ${Number(grossSalaryM) || 30} triệu VNĐ):

"""
${String(contractText).slice(0, 5000)}
"""

Kiểm tra các điểm quan trọng: lương thử việc (>= 85% lương chính thức, tối đa 60 ngày với trình độ đại học), mức đóng BHXH trên lương cơ bản, điều khoản phạt nghỉ việc/bồi thường trái luật, điều khoản không cạnh tranh (NDA/NCA) quá rộng, thời giờ làm việc & lương OT, ngày phép năm (>= 12 ngày), và tính minh bạch thưởng.
Trả về JSON tiếng Việt rõ ràng, khách quan (lưu ý tính chất tham khảo).`;

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            safetyScore: { type: 'integer', description: 'Điểm an toàn pháp lý từ 0 đến 100' },
            overallVerdict: { type: 'string', description: 'Nhận định tổng quan 1-2 câu' },
            redFlags: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  clause: { type: 'string' },
                  risk: { type: 'string' },
                  lawReference: { type: 'string' },
                  suggestion: { type: 'string' },
                },
                required: ['clause', 'risk', 'lawReference', 'suggestion'],
              },
            },
            positivePoints: { type: 'array', items: { type: 'string' } },
            negotiationChecklist: { type: 'array', items: { type: 'string' } },
          },
          required: ['safetyScore', 'overallVerdict', 'redFlags', 'positivePoints', 'negotiationChecklist'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể rà soát hợp đồng lao động bằng AI');
  }
});

// 13. AI Company-Specific Interview Roleplay Question Generator
app.post('/api/ai/company-interview-coach', async (req, res) => {
  try {
    const { companyName, jobTitle, jobSkills, candidateSummary, candidateSkills } = req.body ?? {};
    if (!jobTitle) {
      return res.status(400).json({ error: 'Thiếu thông tin vị trí tuyển dụng để tạo kịch bản phỏng vấn.' });
    }

    const prompt = `Bạn là Hiring Manager trực tiếp tuyển vị trí "${String(jobTitle).slice(0, 160)}" tại doanh nghiệp "${String(companyName || 'Doanh nghiệp Việt Nam').slice(0, 140)}".
Kỹ năng JD yêu cầu: ${Array.isArray(jobSkills) ? jobSkills.slice(0, 12).join(', ') : ''}.
Hồ sơ ứng viên: ${String(candidateSummary || 'Ứng viên có kinh nghiệm thực chiến').slice(0, 800)}.
Kỹ năng ứng viên: ${Array.isArray(candidateSkills) ? candidateSkills.slice(0, 12).join(', ') : ''}.

Hãy tạo 1 chân dung người phỏng vấn thực tế (interviewerPersona), lời chào mở màn ngắn gọn (openingRemark), và đúng 3 câu hỏi phỏng vấn sắc bén theo đúng công ty/vị trí (xoáy vào tình huống thực tế và điểm yếu/khoảng trống kỹ năng giữa CV và JD), kèm gợi ý trả lời theo mô hình STAR.`;

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            interviewerPersona: { type: 'string' },
            openingRemark: { type: 'string' },
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  focusArea: { type: 'string' },
                  weakSpotTarget: { type: 'string' },
                  hint: { type: 'string' },
                },
                required: ['question', 'focusArea', 'weakSpotTarget', 'hint'],
              },
            },
          },
          required: ['interviewerPersona', 'openingRemark', 'questions'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể tạo bộ câu hỏi phỏng vấn theo công ty');
  }
});

// 14. AI HR Copilot — Explainable Candidate Screening & Polite Rejection Draft
app.post('/api/ai/hr-copilot-screen', async (req, res) => {
  try {
    const { application, job } = req.body ?? {};
    if (!application) {
      return res.status(400).json({ error: 'Thiếu dữ liệu hồ sơ ứng viên.' });
    }

    const prompt = `Bạn là trợ lý tuyển dụng cao cấp HR Copilot tại Việt Nam.
Hãy phân tích hồ sơ ứng viên sau một cách minh bạch, giải thích rõ lý do cho Hội đồng tuyển dụng:
- Ứng viên: ${String(application.candidateName || '').slice(0, 120)}
- Vị trí ứng tuyển: ${String(application.jobTitle || job?.title || '').slice(0, 160)}
- Doanh nghiệp: ${String(application.companyName || '').slice(0, 140)}
- Tóm tắt CV: ${String(application.cvSummary || '').slice(0, 1200)}
- Kỹ năng ứng viên: ${Array.isArray(application.candidateSkills) ? application.candidateSkills.join(', ') : ''}
- Thư ứng tuyển: ${String(application.coverLetter || '').slice(0, 1000)}
- Điểm AI ban đầu: ${Number(application.aiMatchScore) || 75}%

Trả về JSON tiếng Việt gồm:
- recommendation: "Ưu tiên phỏng vấn" | "Cân nhắc thêm" | "Chưa phù hợp hiện tại"
- score: điểm đánh giá tổng hợp 0-100
- strengths: đúng 3 điểm mạnh nổi bật nhất
- risks: 2 rủi ro hoặc khoảng trống cần kiểm chứng kỹ khi phỏng vấn
- customInterviewQuestions: đúng 5 câu hỏi phỏng vấn riêng cho ứng viên này
- politeRejectionDraft: mẫu tin nhắn từ chối cực kỳ lịch sự, có góp ý tích cực giúp giữ gìn thương hiệu tuyển dụng (Employer Branding).`;

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            recommendation: { type: 'string' },
            score: { type: 'integer' },
            strengths: { type: 'array', items: { type: 'string' } },
            risks: { type: 'array', items: { type: 'string' } },
            customInterviewQuestions: { type: 'array', items: { type: 'string' } },
            politeRejectionDraft: { type: 'string' },
          },
          required: [
            'recommendation',
            'score',
            'strengths',
            'risks',
            'customInterviewQuestions',
            'politeRejectionDraft',
          ],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể chạy HR Copilot phân tích ứng viên');
  }
});

// 14. AI JD Red-Flag Detector for Job Seekers
app.post('/api/ai/detect-jd-redflags', async (req, res) => {
  try {
    const { job } = req.body ?? {};
    if (!job || !job.title) {
      return res.status(400).json({ error: 'Thiếu dữ liệu tin tuyển dụng cần kiểm tra.' });
    }

    const prompt = `Bạn là chuyên gia thẩm định tin tuyển dụng và bảo vệ quyền lợi người tìm việc tại Việt Nam.
Hãy soi kỹ tin tuyển dụng dưới đây để tìm các dấu hiệu rủi ro (Red-Flag) hoặc điểm mập mờ (ví dụ: dải lương quá rộng, yêu cầu ôm đồm nhiều vai trò, không rõ chính sách OT/BHXH/thưởng, mô tả chung chung, áp lực ẩn) và các điểm minh bạch uy tín (Green-Flag).

TIN TUYỂN DỤNG:
- Chức danh: ${String(job.title || '').slice(0, 180)}
- Công ty: ${String(job.companyName || '').slice(0, 150)}
- Cấp bậc: ${String(job.level || '').slice(0, 60)}
- Hình thức: ${String(job.workMode || '').slice(0, 40)}
- Mức lương: ${Number(job.salaryMin) || 0} - ${Number(job.salaryMax) || 0} triệu VNĐ (${String(job.salaryLabel || '').slice(0, 60)})
- Địa điểm: ${String(job.location || '').slice(0, 100)}
- Kỹ năng: ${Array.isArray(job.skills) ? job.skills.slice(0, 15).join(', ') : ''}
- Mô tả: ${String(job.description || '').slice(0, 1800)}
- Yêu cầu: ${Array.isArray(job.requirements) ? job.requirements.slice(0, 10).join(' | ') : ''}
- Quyền lợi: ${Array.isArray(job.benefits) ? job.benefits.slice(0, 10).join(' | ') : ''}

Trả về JSON tiếng Việt ngắn gọn, khách quan, thực tế cho ứng viên Việt Nam.`;

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            trustScore: { type: 'integer', description: 'Điểm minh bạch & an toàn của JD từ 0 đến 100' },
            verdict: { type: 'string', description: 'Kết luận tổng quan 1 câu' },
            salaryRealismNote: { type: 'string', description: 'Nhận xét tính thực tế của dải lương so với cấp bậc & yêu cầu' },
            redFlags: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  severity: { type: 'string', description: 'high | medium | low' },
                  issue: { type: 'string', description: 'Tên dấu hiệu cần lưu ý' },
                  evidence: { type: 'string', description: 'Chi tiết trích từ JD hoặc điểm bị thiếu' },
                  questionToAskHR: { type: 'string', description: 'Câu hỏi khéo léo ứng viên nên hỏi HR trong buổi phỏng vấn' },
                },
                required: ['severity', 'issue', 'evidence', 'questionToAskHR'],
              },
            },
            greenFlags: {
              type: 'array',
              items: { type: 'string' },
              description: '2 đến 4 điểm minh bạch, tích cực của JD',
            },
          },
          required: ['trustScore', 'verdict', 'salaryRealismNote', 'redFlags', 'greenFlags'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể soi Red-Flag tin tuyển dụng bằng AI');
  }
});

// 15. AI Formal Offer Letter Generator for Employers (Vietnam Labor Code 2019 compliant)
app.post('/api/ai/generate-offer-letter', async (req, res) => {
  try {
    const {
      candidateName,
      jobTitle,
      companyName,
      grossSalaryM,
      netEstimateM,
      probationDays,
      probationSalaryPct,
      startDate,
      workLocation,
      benefitsSummary,
      responseDeadline,
    } = req.body ?? {};

    if (!candidateName || !jobTitle || !companyName) {
      return res.status(400).json({ error: 'Thiếu thông tin ứng viên, vị trí hoặc tên công ty.' });
    }

    const prompt = `Bạn là Giám đốc Nhân sự (HRD) chuyên nghiệp tại Việt Nam, am hiểu Bộ luật Lao động 2019.
Hãy soạn một Thư mời nhận việc (Official Job Offer Letter) trang trọng, ấm áp, rõ ràng và chuẩn mực bằng tiếng Việt dựa trên thông tin sau:
- Ứng viên: ${String(candidateName).slice(0, 120)}
- Chức danh: ${String(jobTitle).slice(0, 160)}
- Công ty: ${String(companyName).slice(0, 160)}
- Lương chính thức (Gross): ${Number(grossSalaryM) || 30} triệu VNĐ/tháng (ước tính thực nhận Net ~${Number(netEstimateM) || 25} triệu VNĐ/tháng)
- Thời gian thử việc: ${Number(probationDays) || 60} ngày, hưởng ${Number(probationSalaryPct) || 85}% lương chính thức (đúng quy định BLLĐ 2019 tối thiểu 85%)
- Ngày dự kiến nhận việc (Onboard): ${String(startDate || '01/02/2027').slice(0, 60)}
- Địa điểm làm việc: ${String(workLocation || 'Văn phòng công ty / Hybrid').slice(0, 140)}
- Phúc lợi & Thưởng: ${String(benefitsSummary || 'BHXH full lương, lương tháng 13, thưởng KPI, bảo hiểm sức khỏe PVI').slice(0, 500)}
- Hạn xác nhận Offer: ${String(responseDeadline || 'Trong vòng 03 ngày làm việc').slice(0, 80)}

Trả về JSON với các trường rõ ràng để HR có thể chỉnh sửa, gửi email hoặc xuất PDF ngay.`;

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            subject: { type: 'string', description: 'Tiêu đề email thư mời nhận việc chuyên nghiệp' },
            greeting: { type: 'string', description: 'Lời chào mở đầu trang trọng' },
            bodyParagraphs: {
              type: 'array',
              items: { type: 'string' },
              description: '3 đến 4 đoạn nội dung chính (chúc mừng, quyền lợi lương thưởng, quy trình nhận việc)',
            },
            compensationSummary: {
              type: 'array',
              items: { type: 'string' },
              description: '5 đến 6 gạch đầu dòng tóm tắt đãi ngộ & điều khoản chính',
            },
            closingNote: { type: 'string', description: 'Lời kết và hướng dẫn xác nhận Offer' },
            fullText: { type: 'string', description: 'Toàn văn thư mời nhận việc định dạng đẹp sẵn sàng gửi/in PDF' },
          },
          required: ['subject', 'greeting', 'bodyParagraphs', 'compensationSummary', 'closingNote', 'fullText'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể soạn Thư mời nhận việc bằng AI');
  }
});

// 16. AI Voice Mock Interview Evaluator (Confidence, WPM Pace, Clarity & Salary Closing Coaching)
app.post('/api/ai/evaluate-voice-interview', async (req, res) => {
  try {
    const {
      role,
      question,
      transcript,
      language = 'vi-VN',
      durationSeconds = 45,
      wordCount = 0,
      wpm = 0,
      fillerCount = 0,
    } = req.body ?? {};

    if (!transcript || String(transcript).trim().length < 5) {
      return res.status(400).json({ error: 'Vui lòng ghi âm giọng nói hoặc nhập câu trả lời trước khi chấm điểm.' });
    }

    const langLabel = language === 'en-US' ? 'Tiếng Anh (English interview)' : 'Tiếng Việt';
    const prompt = `Bạn là Giám đốc Tuyển dụng & Chuyên gia Huấn luyện Phỏng vấn Giọng nói tại Việt Nam.
Hãy chấm điểm câu trả lời phỏng vấn bằng giọng nói của ứng viên (trả về nhận xét tiếng Việt dễ hiểu, thực chiến; nếu câu hỏi tiếng Anh thì phần sampleBetterAnswer viết bằng tiếng Anh chuẩn tự nhiên):

- Vị trí ứng tuyển: ${String(role || 'Chuyên viên').slice(0, 120)}
- Ngôn ngữ phỏng vấn: ${langLabel}
- Câu hỏi: ${String(question || '').slice(0, 500)}
- Thời lượng nói: ${Number(durationSeconds) || 30} giây · Số từ: ${Number(wordCount) || 0} · Tốc độ nói: ${Number(wpm) || 0} từ/phút · Số từ đệm (à/ờ/um/uh): ${Number(fillerCount) || 0}
- Nội dung ứng viên trả lời (Voice Transcript):
"${String(transcript).slice(0, 3000)}"

Hãy đánh giá 3 chỉ số (0–100): Độ tự tin (confidenceScore), Tốc độ & độ mạch lạc (paceClarityScore), Chất lượng nội dung STAR (contentScore), điểm tổng (overallScore), nhận xét tốc độ nói, điểm mạnh, điểm cần cải thiện, mẹo chốt lương liên quan và 1 câu trả lời mẫu ấn tượng.`;

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            overallScore: { type: 'integer' },
            confidenceScore: { type: 'integer' },
            paceClarityScore: { type: 'integer' },
            contentScore: { type: 'integer' },
            levelBadge: { type: 'string' },
            paceAssessment: { type: 'string' },
            summaryFeedback: { type: 'string' },
            strengths: { type: 'array', items: { type: 'string' } },
            improvements: { type: 'array', items: { type: 'string' } },
            salaryNegotiationTip: { type: 'string' },
            sampleBetterAnswer: { type: 'string' },
          },
          required: [
            'overallScore',
            'confidenceScore',
            'paceClarityScore',
            'contentScore',
            'levelBadge',
            'paceAssessment',
            'summaryFeedback',
            'strengths',
            'improvements',
            'salaryNegotiationTip',
            'sampleBetterAnswer',
          ],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể chấm điểm phỏng vấn giọng nói AI');
  }
});

// 17. AI Skill-Gap 14-Day Micro-Roadmap & Verification Mini-Quiz
app.post('/api/ai/skill-gap-roadmap', async (req, res) => {
  try {
    const { jobTitle, companyName, jobSkills, jobRequirements, candidateSkills, candidateSummary } = req.body ?? {};
    if (!jobTitle) {
      return res.status(400).json({ error: 'Thiếu thông tin vị trí mục tiêu.' });
    }

    const prompt = `Bạn là Kiến trúc sư Lộ trình Nghề nghiệp AI của ViecAi.asia.
Hãy phân tích khoảng trống kỹ năng (Skill-Gap) giữa hồ sơ ứng viên và tin tuyển dụng mơ ước, sau đó lập LỘ TRÌNH 14 NGÀY thực chiến kèm BÀI MINI-QUIZ 3 CÂU để ứng viên học nhanh và lấy huy hiệu xác thực:

VỊ TRÍ MỤC TIÊU:
- Chức danh: ${String(jobTitle).slice(0, 150)}
- Công ty: ${String(companyName || 'Doanh nghiệp Pro').slice(0, 120)}
- Kỹ năng JD yêu cầu: ${Array.isArray(jobSkills) ? jobSkills.slice(0, 12).join(', ') : ''}
- Yêu cầu chính: ${Array.isArray(jobRequirements) ? jobRequirements.slice(0, 6).join(' | ') : ''}

HỒ SƠ ỨNG VIÊN HIỆN TẠI:
- Kỹ năng hiện có: ${Array.isArray(candidateSkills) ? candidateSkills.slice(0, 20).join(', ') : 'Chưa cập nhật'}
- Tóm tắt: ${String(candidateSummary || '').slice(0, 800)}

Yêu cầu trả JSON tiếng Việt chuẩn xác:
1. currentMatchPct (45-92) và projectedMatchPct (85-98) sau 14 ngày.
2. missingSkills: đúng 2 đến 3 kỹ năng quan trọng nhất còn thiếu (kèm độ ưu tiên và lý do).
3. sprint14Days: đúng 3 chặng (Ngày 1–4, Ngày 5–9, Ngày 10–14) với chủ đề, bài tập thực hành 45 phút/ngày và sản phẩm đầu ra bỏ vào CV/Portfolio.
4. miniQuiz: đúng 3 câu hỏi trắc nghiệm thực tế xoay quanh các kỹ năng còn thiếu (mỗi câu 4 đáp án A/B/C/D, correctIndex từ 0 đến 3, và giải thích ngắn gọn).`;

    const interaction = await createInteractionWithFallback({
      model: AI_MODEL,
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            currentMatchPct: { type: 'integer' },
            projectedMatchPct: { type: 'integer' },
            badgeName: { type: 'string' },
            missingSkills: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  skill: { type: 'string' },
                  priority: { type: 'string' },
                  whyItMatters: { type: 'string' },
                },
                required: ['skill', 'priority', 'whyItMatters'],
              },
            },
            sprint14Days: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  dayRange: { type: 'string' },
                  title: { type: 'string' },
                  dailyDrill: { type: 'string' },
                  deliverable: { type: 'string' },
                },
                required: ['dayRange', 'title', 'dailyDrill', 'deliverable'],
              },
            },
            miniQuiz: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctIndex: { type: 'integer' },
                  explanation: { type: 'string' },
                },
                required: ['question', 'options', 'correctIndex', 'explanation'],
              },
            },
          },
          required: ['currentMatchPct', 'projectedMatchPct', 'badgeName', 'missingSkills', 'sprint14Days', 'miniQuiz'],
        },
      },
    });

    const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
    res.json(parsed);
  } catch (err) {
    sendAiError(res, err, 'Không thể tạo lộ trình bù kỹ năng 14 ngày bằng AI');
  }
});

// 18. Real Telegram Bot / Zalo OA Webhook Instant Alert Dispatcher
function isSafePublicHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host === '0.0.0.0' ||
      host === '::1' ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.startsWith('169.254.')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

app.post('/api/alerts/send-bot', async (req, res) => {
  try {
    const user = (req as any).verifiedUser as VerifiedUser | null;
    if (!user) {
      recordAudit(`ip_${hashActor(getClientIp(req))}`, 'bot_alert_unauthenticated', '/api/alerts/send-bot', 'denied');
      return res.status(401).json({ error: 'Vui lòng đăng nhập để cấu hình hoặc gửi thông báo Bot.' });
    }
    const {
      channel,
      telegramChatId,
      telegramBotToken,
      zaloWebhookUrl,
      zaloPhone,
      title,
      message,
    } = req.body ?? {};

    const cleanTitle = String(title || 'Thông báo ViecAi.asia').slice(0, 160);
    const cleanBody = String(message || '').slice(0, 1200);
    if (!cleanBody) {
      return res.status(400).json({ error: 'Thiếu nội dung thông báo cần gửi.' });
    }

    const formattedText = `🔔 *${cleanTitle}*\n\n${cleanBody}\n\n— ViecAi.asia`;

    if (channel === 'telegram') {
      const chatId = String(telegramChatId || '').trim();
      const token = String(telegramBotToken || process.env.TELEGRAM_BOT_TOKEN || '').trim();
      if (!chatId || !/^-?\d{5,20}$/.test(chatId)) {
        return res.status(400).json({ error: 'Telegram Chat ID không hợp lệ (chỉ gồm chữ số, ví dụ: 123456789).' });
      }
      if (!token) {
        return res.json({
          delivered: false,
          mode: 'configured_local',
          channel: 'telegram',
          formattedText,
          notice:
            'Đã lưu Chat ID & tạo mẫu tin Telegram Bot. Nhập Bot Token từ @BotFather (hoặc cấu hình TELEGRAM_BOT_TOKEN trên server) để đẩy tin nhắn trực tiếp ra ứng dụng Telegram.',
        });
      }
      if (!/^\d{6,15}:[A-Za-z0-9_-]{20,80}$/.test(token)) {
        return res.status(400).json({ error: 'Định dạng Telegram Bot Token không hợp lệ.' });
      }

      const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: formattedText,
          parse_mode: 'Markdown',
        }),
      });
      const tgJson: any = await tgRes.json().catch(() => ({}));
      if (!tgRes.ok || !tgJson.ok) {
        return res.status(502).json({
          error: `Telegram API từ chối: ${tgJson.description || `HTTP ${tgRes.status}`}`,
        });
      }
      return res.json({
        delivered: true,
        mode: 'live_telegram',
        channel: 'telegram',
        messageId: tgJson.result?.message_id,
        formattedText,
        notice: 'Đã gửi thành công tin nhắn trực tiếp tới Telegram của bạn!',
      });
    }

    if (channel === 'zalo') {
      const webhook = String(zaloWebhookUrl || process.env.ZALO_OA_WEBHOOK_URL || '').trim();
      const phone = String(zaloPhone || '').trim().slice(0, 20);
      if (!webhook) {
        return res.json({
          delivered: false,
          mode: 'configured_local',
          channel: 'zalo',
          formattedText,
          notice:
            'Đã lưu số Zalo & cấu hình ngưỡng cảnh báo. Dán Webhook Zalo OA / Make / n8n (HTTPS) để gửi ZNS trực tiếp về Zalo.',
        });
      }
      if (!isSafePublicHttpsUrl(webhook)) {
        return res.status(400).json({ error: 'URL Zalo Webhook phải dùng giao thức HTTPS công khai hợp lệ.' });
      }
      const hookRes = await fetch(webhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'ViecAi.asia',
          phone,
          title: cleanTitle,
          message: cleanBody,
          sentAt: new Date().toISOString(),
        }),
      });
      if (!hookRes.ok) {
        return res.status(502).json({ error: `Zalo Webhook phản hồi lỗi HTTP ${hookRes.status}` });
      }
      return res.json({
        delivered: true,
        mode: 'live_zalo_webhook',
        channel: 'zalo',
        formattedText,
        notice: 'Đã đẩy thành công cảnh báo tới Zalo OA Webhook!',
      });
    }

    return res.status(400).json({ error: 'Kênh bot không hỗ trợ (chọn telegram hoặc zalo).' });
  } catch (err) {
    sendAiError(res, err, 'Không thể gửi thông báo qua Bot');
  }
});

// JSON 404 guard for unknown /api/* routes
app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Không tìm thấy API route yêu cầu trên máy chủ ViecAi.asia.' });
});

// JSON error guard so unexpected middleware/body-parser failures never emit opaque HTML/text 500
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = err instanceof Error ? err.message : String(err);
  console.error('[ViecAI Unhandled API Error]:', message);
  if (!res.headersSent) {
    res.status(500).json({ error: `Lỗi máy chủ AI: ${message}` });
  }
});

export default app;
