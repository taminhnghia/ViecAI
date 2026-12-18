import {
  AutoMatchedCandidate,
  CVDocument,
  Company,
  EmployerApprovalStatus,
  Job,
  TalentProfile,
  UserProfile,
} from '../types';
import { RECRUITMENT_PACKAGES, TRIAL_PACKAGE_DEFAULTS } from '../data/seedData';

export const DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_GRACE_EXTENSIONS = 2;
export const GRACE_EXTENSION_DAYS = 3;
export const EXPIRY_WARNING_DAYS = 5;

export type EmployerPackageLifecycleStatus =
  | 'active'
  | 'expiring_soon'
  | 'grace_active'
  | 'expired_can_extend'
  | 'expired_final'
  | 'not_configured';

export interface EmployerPackageSnapshot {
  approvalStatus: EmployerApprovalStatus;
  packageId: string;
  packageName: string;
  maxJobSlots: number;
  usedJobSlots: number;
  remainingSlots: number;
  startsAtMs: number;
  expiresAtMs: number;
  daysRemaining: number;
  graceExtensionsUsed: number;
  graceExtensionsLeft: number;
  canExtendGrace: boolean;
  lifecycleStatus: EmployerPackageLifecycleStatus;
  statusLabel: string;
  expiresDateFormatted: string;
  canPostJob: boolean;
  blockReason: string | null;
}

export function formatVnDate(ms: number): string {
  if (!ms || Number.isNaN(ms)) return 'Chưa kích hoạt';
  const d = new Date(ms);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function getPackageSpecById(packageId?: string) {
  const found = RECRUITMENT_PACKAGES.find((p) => p.id === packageId);
  if (found) return found;
  return {
    id: TRIAL_PACKAGE_DEFAULTS.id,
    name: TRIAL_PACKAGE_DEFAULTS.name,
    durationDays: TRIAL_PACKAGE_DEFAULTS.durationDays,
    maxJobSlots: TRIAL_PACKAGE_DEFAULTS.maxJobSlots,
    planTier: TRIAL_PACKAGE_DEFAULTS.planTier,
    priceVnd: 0,
    period: `${TRIAL_PACKAGE_DEFAULTS.durationDays} ngày`,
    audience: 'Mặc định khi duyệt tài khoản',
    features: [] as string[],
  };
}

export function evaluateEmployerPackage(
  profile: UserProfile | null,
  activeJobCount: number,
  isAdmin = false,
  nowMs = Date.now()
): EmployerPackageSnapshot {
  const approvalStatus: EmployerApprovalStatus = isAdmin
    ? 'approved'
    : profile?.employerApprovalStatus || (profile?.role === 'admin' ? 'approved' : 'pending');

  const spec = getPackageSpecById(profile?.packageId);
  const packageId = profile?.packageId || TRIAL_PACKAGE_DEFAULTS.id;
  const packageName = profile?.packageName || spec.name;
  const maxJobSlots = isAdmin
    ? Math.max(profile?.maxJobSlots ?? 50, 50)
    : profile?.maxJobSlots ?? spec.maxJobSlots;

  const startsAtMs = profile?.packageStartsAtMs || nowMs;
  const expiresAtMs =
    profile?.packageExpiresAtMs ??
    (approvalStatus === 'approved' ? nowMs + spec.durationDays * DAY_MS : 0);

  const graceExtensionsUsed = Math.min(
    MAX_GRACE_EXTENSIONS,
    Math.max(0, profile?.graceExtensionsUsed ?? 0)
  );
  const graceExtensionsLeft = Math.max(0, MAX_GRACE_EXTENSIONS - graceExtensionsUsed);

  const rawDaysLeft = expiresAtMs ? Math.ceil((expiresAtMs - nowMs) / DAY_MS) : 0;
  const daysRemaining = Math.max(0, rawDaysLeft);
  const remainingSlots = Math.max(0, maxJobSlots - activeJobCount);

  let lifecycleStatus: EmployerPackageLifecycleStatus = 'active';
  let statusLabel = 'Đang hoạt động';

  if (!expiresAtMs) {
    lifecycleStatus = 'not_configured';
    statusLabel = 'Chờ kích hoạt gói';
  } else if (expiresAtMs <= nowMs) {
    if (graceExtensionsUsed >= MAX_GRACE_EXTENSIONS) {
      lifecycleStatus = 'expired_final';
      statusLabel = 'Hết hạn hoàn toàn (đã dùng 2/2 lần gia hạn)';
    } else {
      lifecycleStatus = 'expired_can_extend';
      statusLabel = `Đã hết hạn (còn ${graceExtensionsLeft} lần gia hạn 3 ngày)`;
    }
  } else if (graceExtensionsUsed > 0 && rawDaysLeft <= GRACE_EXTENSION_DAYS) {
    lifecycleStatus = 'grace_active';
    statusLabel = `Đang gia hạn lần ${graceExtensionsUsed}/${MAX_GRACE_EXTENSIONS} (còn ${daysRemaining} ngày)`;
  } else if (rawDaysLeft <= EXPIRY_WARNING_DAYS) {
    lifecycleStatus = 'expiring_soon';
    statusLabel = `Sắp hết hạn (còn ${daysRemaining} ngày)`;
  } else {
    lifecycleStatus = 'active';
    statusLabel = `Đang hoạt động (còn ${daysRemaining} ngày)`;
  }

  let canPostJob = true;
  let blockReason: string | null = null;

  if (!isAdmin) {
    if (approvalStatus === 'pending') {
      canPostJob = false;
      blockReason =
        'Tài khoản Nhà tuyển dụng đang chờ Admin duyệt nhanh 1 chạm trước khi xuất bản tin tuyển dụng.';
    } else if (approvalStatus === 'rejected') {
      canPostJob = false;
      blockReason =
        'Tài khoản Nhà tuyển dụng tạm thời chưa được duyệt. Vui lòng cập nhật MST/thông tin doanh nghiệp và gửi yêu cầu duyệt lại.';
    } else if (lifecycleStatus === 'expired_final' || lifecycleStatus === 'expired_can_extend') {
      canPostJob = false;
      blockReason =
        lifecycleStatus === 'expired_final'
          ? 'Gói đăng tin đã hết hạn hoàn toàn (đã sử dụng hết 2 lần gia hạn × 3 ngày). Vui lòng gia hạn hoặc mua gói mới.'
          : 'Gói đăng tin đã hết hạn. Bạn có thể yêu cầu Admin gia hạn khẩn cấp +3 ngày (tối đa 2 lần) hoặc mua gói mới.';
    } else if (remainingSlots <= 0) {
      canPostJob = false;
      blockReason = `Bạn đã sử dụng hết ${activeJobCount}/${maxJobSlots} vị trí đăng tin của ${packageName}. Vui lòng nâng cấp gói hoặc đóng tin cũ.`;
    }
  }

  return {
    approvalStatus,
    packageId,
    packageName,
    maxJobSlots,
    usedJobSlots: activeJobCount,
    remainingSlots,
    startsAtMs,
    expiresAtMs,
    daysRemaining,
    graceExtensionsUsed,
    graceExtensionsLeft,
    canExtendGrace: graceExtensionsUsed < MAX_GRACE_EXTENSIONS,
    lifecycleStatus,
    statusLabel,
    expiresDateFormatted: formatVnDate(expiresAtMs),
    canPostJob,
    blockReason,
  };
}

function normalizeToken(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9+#.\s]/g, ' ')
    .trim();
}

/**
 * Automatically matches candidates (from Talent Pool + registered candidate profiles)
 * against an Employer's open jobs and distributes the highest-scoring matches.
 */
export function computeAutoMatchedCandidates(
  targetJobs: Job[],
  talents: TalentProfile[],
  registeredCandidates: UserProfile[] = []
): AutoMatchedCandidate[] {
  const openJobs = targetJobs.filter((j) => j.status === 'active');
  if (openJobs.length === 0) return [];

  const combinedTalents: TalentProfile[] = [...talents];

  for (const u of registeredCandidates) {
    if (u.role !== 'candidate') continue;
    if (u.autoMatchEnabled === false) continue;
    if (!u.skills || u.skills.length === 0) continue;
    combinedTalents.push({
      id: `user_cand_${u.uid}`,
      fullName: u.displayName,
      maskedName: u.displayName,
      avatar: u.photoURL || talents[0]?.avatar || '',
      roleTitle: u.headline || `Ứng viên ${u.skills.slice(0, 2).join(' · ')}`,
      location: u.location || 'TP. Hồ Chí Minh',
      experienceYears: u.experienceYears || 2,
      expectedSalary: u.desiredSalary || '25 - 45 triệu VNĐ',
      skills: u.skills,
      summary:
        u.headline ||
        `Hồ sơ ứng viên thật trên ViecAi.asia có ${u.experienceYears || 2} năm kinh nghiệm tại ${u.location || 'Việt Nam'}.`,
      email: u.email,
      phone: u.phone || 'Liên hệ qua chat trực tiếp',
      availability: 'Đang mở tự động matching',
      verifiedScore: Math.min(95, 76 + (u.skills.length * 3)),
    });
  }

  const results: AutoMatchedCandidate[] = [];

  for (const talent of combinedTalents) {
    const talentSkillNorms = talent.skills.map(normalizeToken);
    const talentRoleNorm = normalizeToken(talent.roleTitle);
    const talentLocNorm = normalizeToken(talent.location);

    let bestMatch: AutoMatchedCandidate | null = null;

    for (const job of openJobs) {
      const jobSkills = job.skills || [];
      const matchedSkills: string[] = [];

      for (const js of jobSkills) {
        const jn = normalizeToken(js);
        const hit =
          talentSkillNorms.some((ts) => ts.includes(jn) || jn.includes(ts)) ||
          talentRoleNorm.includes(jn);
        if (hit) matchedSkills.push(js);
      }

      const skillRatio = jobSkills.length > 0 ? matchedSkills.length / jobSkills.length : 0.35;
      const locationMatch =
        job.workMode === 'remote' ||
        normalizeToken(job.location).includes(talentLocNorm) ||
        talentLocNorm.includes(normalizeToken(job.location));

      const titleOverlap = normalizeToken(job.title)
        .split(/\s+/)
        .filter((w) => w.length >= 3 && talentRoleNorm.includes(w)).length;

      const rawScore = Math.round(
        Math.min(
          98,
          Math.max(
            56,
            48 + skillRatio * 36 + (locationMatch ? 8 : 0) + Math.min(8, titleOverlap * 3)
          )
        )
      );

      if (!bestMatch || rawScore > bestMatch.matchScore) {
        const reasons: string[] = [];
        if (matchedSkills.length > 0) {
          reasons.push(`Khớp ${matchedSkills.length}/${Math.max(1, jobSkills.length)} kỹ năng cốt lõi`);
        }
        if (locationMatch) {
          reasons.push(job.workMode === 'remote' ? 'Phù hợp Remote toàn quốc' : `Cùng khu vực ${job.location}`);
        }
        if (talent.experienceYears >= 4 && /senior|lead|manager/i.test(job.level)) {
          reasons.push(`${talent.experienceYears} năm kinh nghiệm khớp cấp bậc ${job.level}`);
        }

        bestMatch = {
          id: `automatch_${talent.id}_${job.id}`,
          talent,
          matchedJobId: job.id,
          matchedJobTitle: job.title,
          matchScore: rawScore,
          matchedSkills: matchedSkills.length > 0 ? matchedSkills : talent.skills.slice(0, 3),
          matchReason: reasons.join(' · ') || 'AI đề xuất dựa trên chuyên môn & độ sẵn sàng nhận việc',
          distributedAtLabel: rawScore >= 85 ? 'Phân bổ ưu tiên hôm nay' : 'Tự động khớp hồ sơ',
        };
      }
    }

    if (bestMatch) {
      results.push(bestMatch);
    }
  }

  return results.sort((a, b) => b.matchScore - a.matchScore);
}

/**
 * Computes how many active Pro Employers & Jobs currently match the signed-in Candidate's profile/CV.
 */
export function computeCandidateDistributionSummary(
  profile: UserProfile | null,
  cvs: CVDocument[],
  jobs: Job[],
  companies: Company[]
): {
  matchedJobsCount: number;
  matchedEmployersCount: number;
  topMatchedJobs: { job: Job; score: number; matchedSkills: string[] }[];
  candidateSkills: string[];
} {
  const candidateSkills = Array.from(
    new Set([...(profile?.skills || []), ...(cvs[0]?.skills || [])])
  ).filter(Boolean);

  const activeJobs = jobs.filter((j) => j.status === 'active');
  const normSkills = candidateSkills.map(normalizeToken);
  const userLoc = normalizeToken(profile?.location || '');

  const scored = activeJobs
    .map((job) => {
      const matchedSkills = job.skills.filter((js) => {
        const jn = normalizeToken(js);
        return normSkills.some((cs) => cs.includes(jn) || jn.includes(cs));
      });
      const ratio = job.skills.length > 0 ? matchedSkills.length / job.skills.length : 0.3;
      const locBonus =
        job.workMode === 'remote' ||
        (userLoc && normalizeToken(job.location).includes(userLoc))
          ? 12
          : 0;
      const score =
        candidateSkills.length > 0
          ? Math.min(98, Math.round(52 + ratio * 38 + locBonus))
          : Math.min(86, 70 + locBonus);
      return { job, score, matchedSkills };
    })
    .filter((item) => item.score >= 68)
    .sort((a, b) => b.score - a.score);

  const uniqueCompanyIds = new Set(scored.map((s) => s.job.companyId));
  const verifiedEmployerCount = Math.max(
    uniqueCompanyIds.size,
    Math.min(companies.length, scored.length > 0 ? uniqueCompanyIds.size : 0)
  );

  return {
    matchedJobsCount: scored.length,
    matchedEmployersCount: verifiedEmployerCount,
    topMatchedJobs: scored.slice(0, 3),
    candidateSkills,
  };
}
