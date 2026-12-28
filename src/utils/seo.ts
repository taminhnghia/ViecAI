import { actualJobDate } from './catalogTrust';
import type { Job } from '../types';

const DEFAULT_TITLE = 'ViecAi.asia — Nền tảng Tuyển dụng & Việc làm AI hàng đầu Việt Nam';
const DEFAULT_DESC =
  'Tìm việc làm chất lượng cao tại Việt Nam trên ViecAi.asia với AI lọc hồ sơ, tạo CV chuẩn ATS, tính lương Gross-Net, bản đồ việc làm và kết nối trực tiếp HR.';
const JOB_LD_ID = 'viecai-job-posting-jsonld';

function mapEmploymentType(workMode: Job['workMode']): string {
  if (workMode === 'remote') return 'FULL_TIME';
  return 'FULL_TIME';
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let tag = document.querySelector(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function setCanonicalUrl(url: string): void {
  if (typeof document === 'undefined') return;
  let link = document.querySelector('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', url);
}

export function buildJobPostingJsonLd(job: Job, baseUrl = 'https://viecai.asia'): Record<string, unknown> {
  const canonicalUrl = `${baseUrl.replace(/\/+$/, '')}/?job=${encodeURIComponent(job.id)}`;
  const validThrough = job.deadline || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const posted = (actualJobDate(job.createdAt) || new Date(Date.now() - (job.postedDaysAgo || 1) * 24 * 60 * 60 * 1000)).toISOString().slice(0, 10);

  return {
    '@context': 'https://schema.org/',
    '@type': 'JobPosting',
    title: job.title,
    description: `${job.description}${job.requirements?.length ? `\n\nYêu cầu: ${job.requirements.join('; ')}` : ''}`,
    datePosted: posted,
    validThrough,
    employmentType: mapEmploymentType(job.workMode),
    url: canonicalUrl,
    hiringOrganization: {
      '@type': 'Organization',
      name: job.companyName,
      sameAs: baseUrl,
    },
    ...(job.workMode === 'remote'
      ? {
          jobLocationType: 'TELECOMMUTE',
          applicantLocationRequirements: {
            '@type': 'Country',
            name: 'VN',
          },
        }
      : {
          jobLocation: {
            '@type': 'Place',
            address: {
              '@type': 'PostalAddress',
              addressLocality: job.district || job.location,
              addressRegion: job.location,
              addressCountry: 'VN',
            },
          },
        }),
    ...(job.salaryMin > 0 || job.salaryMax > 0
      ? {
          baseSalary: {
            '@type': 'MonetaryAmount',
            currency: 'VND',
            value: {
              '@type': 'QuantitativeValue',
              minValue: Math.round(job.salaryMin * 1_000_000),
              maxValue: Math.round(job.salaryMax * 1_000_000),
              unitText: 'MONTH',
            },
          },
        }
      : {}),
  };
}

export function applyJobSeoMetadata(job: Job | null): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  const origin = window.location.origin || 'https://viecai.asia';

  const existingScript = document.getElementById(JOB_LD_ID);
  if (!job) {
    document.title = DEFAULT_TITLE;
    setMetaTag('name', 'description', DEFAULT_DESC);
    setMetaTag('property', 'og:title', DEFAULT_TITLE);
    setMetaTag('property', 'og:description', DEFAULT_DESC);
    setCanonicalUrl(`${origin}/`);
    existingScript?.remove();
    return;
  }

  const title = `${job.title} – ${job.companyName} | ViecAi.asia`;
  const desc = `${job.companyName} tuyển ${job.title} tại ${job.location} (${job.salaryLabel}). ${job.description.slice(0, 100)}`.slice(0, 158);
  const url = `${origin}/?job=${encodeURIComponent(job.id)}`;

  document.title = title;
  setMetaTag('name', 'description', desc);
  setMetaTag('property', 'og:title', title);
  setMetaTag('property', 'og:description', desc);
  setMetaTag('property', 'og:url', url);
  setMetaTag('name', 'twitter:title', title);
  setMetaTag('name', 'twitter:description', desc);
  setCanonicalUrl(url);

  const script = existingScript || document.createElement('script');
  script.id = JOB_LD_ID;
  script.setAttribute('type', 'application/ld+json');
  script.textContent = JSON.stringify(buildJobPostingJsonLd(job, origin));
  if (!existingScript) {
    document.head.appendChild(script);
  }
}
