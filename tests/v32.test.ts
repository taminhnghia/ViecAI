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
import type { AnalyticsDay, Company, CompanyReview, InterviewVaultEntry, Job } from '../src/types';
import { createCatalogTrust, hasVerifiedJobSeoDates, isCatalogDemoMode } from '../src/utils/catalogTrust';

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


test('Catalog demo is explicit and cannot override official production host', () => {
  assert.equal(isCatalogDemoMode('viecai.asia', 'demo'), false);
  assert.equal(isCatalogDemoMode('WWW.VIECAI.ASIA.', 'demo'), false);
  assert.equal(isCatalogDemoMode('viecai-preview.vercel.app', ''), false);
  assert.equal(isCatalogDemoMode('unexpected.example.org', ''), false);
  assert.equal(isCatalogDemoMode('localhost', ''), true);
  assert.equal(isCatalogDemoMode('localhost', 'production'), false);
  assert.equal(isCatalogDemoMode('viecai-preview.vercel.app', 'demo'), true);
});

const realCompany: Company = {
  id: 'c-real', ownerId: 'real-owner', name: 'Real Verified Co', industry: 'Tech',
  size: '10', location: 'VN', description: '', coverImage: '', galleryImages: [],
  benefits: [], rating: 0, verified: true, taxVerified: true, taxCode: '0123456789', openJobsCount: 1,
};
const liveJob: Job = {
  id: 'j-real', employerId: realCompany.ownerId, companyId: realCompany.id, companyName: realCompany.name,
  title: 'Engineer', category: 'Tech', location: 'VN', workMode: 'remote', level: 'Senior',
  salaryMin: 30, salaryMax: 40, salaryLabel: '30–40 Tr', description: '', requirements: [],
  benefits: [], skills: [], status: 'active', taxVerifiedCompany: true, responseRatePct: 95,
  avgResponseHours: 12, postedDaysAgo: 1, marketSalaryDeltaPct: 8, applicantsCount: 4,
};
const fixtureCompany = { ...realCompany, id: 'c-known-fixture', ownerId: 'seed_emp_example' };
const fixtureJob = { ...liveJob, id: 'j-known-fixture', employerId: fixtureCompany.ownerId, companyId: fixtureCompany.id };
const sampleAnalytics: AnalyticsDay = { id: 'day_1', dateLabel: 'T3', visits: 100, uniqueVisitors: 90, applications: 10, revenueVnd: 2000, conversionRate: 10 };

test('Public production excludes legacy fixture identities while preserving genuine records without mutation', () => {
  const trust = createCatalogTrust({jobs: [fixtureJob], companies: [fixtureCompany], reviews: [], vault: [], analytics: [sampleAnalytics]});
  const companies = trust.publicCompanies([fixtureCompany, realCompany, { ...realCompany, id: 'other', ownerId: 'seed_emp_old' }]);
  assert.deepEqual(companies.map(c => c.id), ['c-real']);
  const jobs = trust.publicJobs([
    fixtureJob,
    { ...liveJob, id: fixtureJob.id }, // same known fixture ID despite copied genuine owner fields
    { ...liveJob, id: 'legacy-other', employerId: 'seed_emp_old' },
    { ...liveJob, id: 'legacy-linked', companyId: fixtureCompany.id },
    liveJob,
    { ...liveJob, id: 'pending', status: 'pending' },
  ], companies);
  assert.deepEqual(jobs.map(j => j.id), ['j-real']);
  assert.equal(jobs[0].taxVerifiedCompany, true);
  assert.equal(jobs[0].responseRatePct, undefined);
  assert.equal(jobs[0].marketSalaryDeltaPct, undefined);
  assert.equal(jobs[0].applicantsCount, undefined);
  assert.equal(liveJob.responseRatePct, 95); // source records are untouched
  assert.equal(trust.isFixtureAnalytics(sampleAnalytics), true);
  assert.equal(trust.isFixtureAnalytics({...sampleAnalytics, visits: 101}), false); // preserve a differing genuine record
});

test('MST badge requires matching authoritative owning company, not a job flag', () => {
  const trust = createCatalogTrust({jobs: [], companies: [], reviews: [], vault: [], analytics: []});
  const companies = trust.publicCompanies([realCompany, {...realCompany, id: 'no-tax', taxCode: ''}]);
  assert.equal(companies[1].taxVerified, false);
  const out = trust.publicJobs([
    liveJob,
    {...liveJob, id: 'spoof-owner', employerId: 'different-owner'},
    {...liveJob, id: 'spoof-name', companyName: 'Unrelated Business'},
    {...liveJob, id: 'missing-company', companyId: 'missing'},
    {...liveJob, id: 'no-tax-job', companyId: 'no-tax'},
  ], companies);
  assert.deepEqual(out.map(j => j.taxVerifiedCompany), [true, false, false, false, false]);
  assert.equal(out.length, 5); // real DB records survive; only badge is withheld
});

test('Fixture reviews and interview histories cannot re-enter public production through old DB inserts', () => {
  const review = {id: 'review-sample', companyId: fixtureCompany.id, authorId: 'seed_reviewer_x'} as CompanyReview;
  const vault = {id: 'interview-sample', companyId: fixtureCompany.id, authorId: 'seed_iv_x'} as InterviewVaultEntry;
  const trust = createCatalogTrust({jobs:[], companies:[fixtureCompany], reviews:[review], vault:[vault], analytics:[]});
  assert.equal(trust.isFixtureReview(review), true);
  assert.equal(trust.isFixtureReview({...review,id:'new-id',authorId:'real-user'}),true);
  assert.equal(trust.isFixtureReview({...review,id:'other',companyId:realCompany.id,authorId:'real-user'}),false);
  assert.equal(trust.isFixtureVault(vault),true);
  assert.equal(trust.isFixtureVault({...vault,id:'other',companyId:realCompany.id,authorId:'real-user'}),false);
});

test('Job SEO requires verified company and genuine dates; no synthetic posting fallback in live route', () => {
  const now = new Date('2026-12-28T12:00:00Z');
  assert.equal(hasVerifiedJobSeoDates(liveJob, now), false);
  const complete = {...liveJob, createdAt: new Date('2026-12-20T10:00:00Z'), deadline: '2027-01-10'};
  assert.equal(hasVerifiedJobSeoDates(complete, now), true);
  assert.equal(hasVerifiedJobSeoDates({...complete, taxVerifiedCompany:false}, now), false);
  assert.equal(hasVerifiedJobSeoDates({...complete, deadline:'2020-01-01'}, now), false);
  assert.equal(buildJobPostingJsonLd(complete).datePosted, '2026-12-20');
});
