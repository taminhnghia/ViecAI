import type { AnalyticsDay, Company, CompanyReview, InterviewVaultEntry, Job } from '../types';

// Official hosts must never render fixture catalogues, even if a build accidentally
// sets VITE_APP_ENV=demo. Outside local development demo requires an explicit option.
export function isCatalogDemoMode(
  hostname = typeof window !== 'undefined' ? window.location.hostname : '',
  overrideEnv = import.meta.env?.VITE_APP_ENV || ''
): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, '');
  const mode = overrideEnv.trim().toLowerCase();
  if (host === 'viecai.asia' || host === 'www.viecai.asia') return false;
  if (mode) return mode === 'demo';
  return ['localhost', '127.0.0.1', '::1', '[::1]'].includes(host);
}

// Fetch timestamps are accepted from genuine Firestore data only; a missing
// timestamp must not be replaced with today's date for public SEO metadata.
export function actualJobDate(value: unknown): Date | null {
  const date = value instanceof Date ? value :
    value && typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function'
      ? value.toDate() : null;
  return date instanceof Date && Number.isFinite(date.getTime()) ? date : null;
}
export function hasVerifiedJobSeoDates(job: Job, now = new Date()): boolean {
  const posted = actualJobDate(job.createdAt);
  const deadline = job.deadline && /^\d{4}-\d{2}-\d{2}$/.test(job.deadline) ? new Date(job.deadline + 'T23:59:59+07:00') : null;
  return job.status === 'active' && job.taxVerifiedCompany === true && Boolean(posted && posted <= now && deadline && deadline >= now);
}

export const isFixtureActor = (id?: string) => /^(seed|demo|mock)_/i.test(id || '');

type FixtureCatalogue = {
  jobs: readonly Job[];
  companies: readonly Company[];
  reviews: readonly CompanyReview[];
  vault: readonly InterviewVaultEntry[];
  analytics: readonly AnalyticsDay[];
};

function analyticsSignature(day: AnalyticsDay): string {
  return JSON.stringify([day.dateLabel, day.visits, day.uniqueVisitors, day.applications, day.revenueVnd, day.conversionRate]);
}

// All known fixture IDs and legacy synthetic actor names are quarantined from
// public production results. This is read-only: never delete imported records.
// Admin must independently review/re-onboard those identities before public use.
export function createCatalogTrust(fixtures: FixtureCatalogue) {
  const jobIds = new Set(fixtures.jobs.map(job => job.id));
  const companyIds = new Set(fixtures.companies.map(company => company.id));
  const reviewIds = new Set(fixtures.reviews.map(review => review.id));
  const vaultIds = new Set(fixtures.vault.map(entry => entry.id));
  const analyticsSignatures = new Set(fixtures.analytics.map(analyticsSignature));
  const isFixtureCompany = (company: Pick<Company, 'id' | 'ownerId'>) =>
    companyIds.has(company.id) || isFixtureActor(company.id) || isFixtureActor(company.ownerId);
  const isFixtureJob = (job: Pick<Job, 'id' | 'employerId' | 'companyId'>) =>
    jobIds.has(job.id) || companyIds.has(job.companyId) || isFixtureActor(job.id) ||
    isFixtureActor(job.employerId) || isFixtureActor(job.companyId);
  return {
    isFixtureCompany,
    isFixtureJob,
    isFixtureReview: (review: CompanyReview) => reviewIds.has(review.id) ||
      isFixtureActor(review.authorId) || companyIds.has(review.companyId) || isFixtureActor(review.companyId),
    isFixtureVault: (entry: InterviewVaultEntry) => vaultIds.has(entry.id) ||
      isFixtureActor(entry.authorId) || companyIds.has(entry.companyId) || isFixtureActor(entry.companyId),
    isFixtureAnalytics: (day: AnalyticsDay) => analyticsSignatures.has(analyticsSignature(day)),
    publicCompanies: (companies: readonly Company[]) =>
      companies.filter(company => company.verified === true && !isFixtureCompany(company))
        .map(company => ({
          ...company,
          taxVerified: company.taxVerified === true && Boolean(company.taxCode?.trim()),
        })),
    publicJobs: (jobs: readonly Job[], companies: readonly Company[]) =>
      jobs.filter(job => job.status === 'active' && !isFixtureJob(job)).map(job => {
        const company = companies.find(c => c.id === job.companyId && c.ownerId === job.employerId &&
          c.name.trim() === job.companyName.trim() && !isFixtureCompany(c));
        // The employer-writeable job flag and self-reported analytics alone
        // are not verification. No fabricated defaults for platform KPIs.
        return {
          ...job,
          taxVerifiedCompany: company?.verified === true && company.taxVerified === true && Boolean(company.taxCode?.trim()),
          responseRatePct: undefined,
          avgResponseHours: undefined,
          postedDaysAgo: undefined,
          marketSalaryDeltaPct: undefined,
          applicantsCount: undefined,
          viewsCount: undefined,
        };
      }),
  };
}
