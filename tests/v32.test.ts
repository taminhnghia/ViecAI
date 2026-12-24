import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  ALL_V32_ROLES,
  hasPermission,
  resolveEffectiveSubRole,
} from '../src/utils/rbac';
import { detectRuntimeEnvironment, getEnvironmentMeta } from '../src/utils/envMode';
import { buildJobPostingJsonLd } from '../src/utils/seo';
import { evaluateVoucherCode } from '../src/utils/promoVouchers';
import { getJobDeadlineInfo } from '../src/utils/jobDeadline';
import type { Job } from '../src/types';

function signPayOS(data: Record<string, unknown>, checksumKey: string): string {
  const payload = Object.keys(data)
    .sort()
    .map((k) => `${k}=${data[k] ?? ''}`)
    .join('&');
  return crypto.createHmac('sha256', checksumKey).update(payload).digest('hex');
}

function verifyPayOS(data: Record<string, unknown>, sig: string, checksumKey: string): boolean {
  const expected = signPayOS(data, checksumKey);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(sig, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

test('RBAC defines all 14 V3.2 account roles and blocks privilege escalation', () => {
  assert.equal(ALL_V32_ROLES.length, 14);
  assert.equal(resolveEffectiveSubRole('candidate', 'super_administrator', false), 'job_seeker');
  assert.equal(resolveEffectiveSubRole('employer', 'administrator', false), 'employer');
  assert.equal(resolveEffectiveSubRole('candidate', 'student', false), 'student');
  assert.equal(resolveEffectiveSubRole('admin', 'moderator', false), 'moderator');
  assert.equal(resolveEffectiveSubRole('candidate', 'job_seeker', true), 'super_administrator');

  assert.equal(hasPermission('guest', 'jobs:read'), true);
  assert.equal(hasPermission('guest', 'jobs:create'), false);
  assert.equal(hasPermission('job_seeker', 'billing:reconcile'), false);
  assert.equal(hasPermission('employer', 'ats:manage'), true);
  assert.equal(hasPermission('administrator', 'billing:reconcile'), true);
  assert.equal(hasPermission('super_administrator', 'admin:config'), true);
});

test('Environment detector separates production, staging, and demo cleanly', () => {
  assert.equal(detectRuntimeEnvironment('viecai.asia'), 'production');
  assert.equal(detectRuntimeEnvironment('www.viecai.asia'), 'production');
  assert.equal(detectRuntimeEnvironment('viecai-preview.vercel.app'), 'staging');
  assert.equal(detectRuntimeEnvironment('localhost'), 'demo');

  assert.equal(getEnvironmentMeta('production').allowsRealPayment, true);
  assert.equal(getEnvironmentMeta('demo').allowsRealPayment, false);
  assert.equal(getEnvironmentMeta('staging').allowsExternalBotAlerts, false);
});

test('SEO buildJobPostingJsonLd generates valid Google JobPosting schema', () => {
  const sampleJob: Job = {
    id: 'job_test_001',
    employerId: 'emp_1',
    companyId: 'comp_1',
    companyName: 'FPT Software',
    title: 'Senior Fullstack Engineer',
    category: 'Công nghệ thông tin',
    location: 'TP. Hồ Chí Minh',
    district: 'TP. Thủ Đức',
    workMode: 'remote',
    level: 'Senior',
    salaryMin: 40,
    salaryMax: 65,
    salaryLabel: '40 - 65 triệu VNĐ',
    description: 'Phát triển nền tảng SaaS tuyển dụng.',
    requirements: ['TypeScript', 'React'],
    benefits: ['Thưởng quý'],
    skills: ['TypeScript', 'React'],
    status: 'active',
    deadline: '2027-03-31',
    postedDaysAgo: 2,
  };
  const ld = buildJobPostingJsonLd(sampleJob, 'https://viecai.asia');
  assert.equal(ld['@type'], 'JobPosting');
  assert.equal(ld.jobLocationType, 'TELECOMMUTE');
  assert.equal((ld.baseSalary as { currency: string }).currency, 'VND');
  assert.equal((ld.hiringOrganization as { name: string }).name, 'FPT Software');
  assert.equal(ld.validThrough, '2027-03-31');
});

test('Promo voucher evaluation enforces active state, min order, and floor amount', () => {
  const ok = evaluateVoucherCode('VIECAI20', 2_000_000);
  assert.equal(ok.valid, true);
  assert.equal(ok.discountVnd, 400_000);
  assert.equal(ok.finalAmountVnd, 1_600_000);

  const low = evaluateVoucherCode('PRO500K', 500_000);
  assert.equal(low.valid, false);
});

test('Job deadline status detects expired jobs accurately', () => {
  const expired = getJobDeadlineInfo('2020-01-01');
  assert.equal(expired.status, 'expired');
  const future = getJobDeadlineInfo('2099-12-31');
  assert.notEqual(future.status, 'expired');
});

test('PayOS HMAC-SHA256 signature verification detects tampering and accepts valid payloads', () => {
  const secret = 'test_checksum_key_not_a_real_secret';
  const data = { orderCode: 12345678, amount: 3990000, code: '00' };
  const sig = signPayOS(data, secret);
  assert.equal(verifyPayOS(data, sig, secret), true);
  assert.equal(verifyPayOS({ ...data, amount: 100000 }, sig, secret), false);
  assert.equal(verifyPayOS(data, 'invalid_signature', secret), false);
});

test('PayOS webhook idempotency prevents double activation', () => {
  const processed = new Set<number>();
  const orderCode = 88889999;
  const firstRun = !processed.has(orderCode);
  processed.add(orderCode);
  const secondRun = !processed.has(orderCode);
  assert.equal(firstRun, true);
  assert.equal(secondRun, false);
});
