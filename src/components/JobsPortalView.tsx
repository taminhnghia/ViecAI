import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  MapPin,
  SlidersHorizontal,
  Sparkles,
  ArrowUpRight,
  MessageSquare,
  CheckCircle2,
  X,
  Loader2,
  Bell,
  FileText,
  Briefcase,
  Building2,
  Columns2,
  LayoutGrid,
  Scale,
  ShieldCheck,
  Clock,
  TrendingUp,
  Video,
  Wand2,
  Copy,
  AlertTriangle,
  Command,
  BadgeCheck,
  Star,
  Bookmark,
  ShieldAlert,
  Highlighter,
  Flame,
  GraduationCap,
  Navigation,
  Map as MapIcon,
  Calendar,
  Share2,
  Check,
  Lock,
} from 'lucide-react';
import { CompanyBrandMark, CompanyVisualCover } from './CompanyVisual';
import { LocationPicker } from './LocationPicker';
import { getJobDeadlineInfo } from '../utils/jobDeadline';
import {
  AIJobRecommendation,
  ApplicationRecord,
  AssessmentRecord,
  CVDocument,
  Company,
  InterviewSchedule,
  Job,
  JobSearchFilterPreset,
  UserProfile,
} from '../types';
import {
  GENERATED_IMAGES,
  JOB_CATEGORIES,
  JOB_LEVELS,
  REAL_JOB_SOURCES,
  VIETNAM_LOCATIONS,
} from '../data/seedData';
import {
  JDRedFlagResult,
  MatchAnalysisResult,
  TailoredCVResult,
  analyzeCandidateJobMatch,
  detectJDRedFlags,
  getAIJobRecommendations,
  tailorCVForJob,
} from '../services/aiService';
import { SafeImage } from './SafeImage';
import { computeCandidateDistributionSummary } from '../utils/employerPackages';
import { JobSwipeDeckModal } from './JobSwipeDeckModal';
import { SkillGapRoadmapModal } from './SkillGapRoadmapModal';

interface JobsPortalViewProps {
  demoCatalog: boolean;
  jobs: Job[];
  companies: Company[];
  userProfile: UserProfile | null;
  userCVs: CVDocument[];
  candidateApplications: ApplicationRecord[];
  candidateInterviews: InterviewSchedule[];
  appliedJobIds: Set<string>;
  externalFilterPreset?: JobSearchFilterPreset | null;
  onConsumeFilterPreset?: () => void;
  onOpenCommandPalette: () => void;
  onRequireAuth: () => void;
  onOpenAlerts: () => void;
  onApplyJob: (
    job: Job,
    payload: {
      cvTitle: string;
      cvSummary: string;
      candidateSkills: string[];
      coverLetter: string;
      aiMatchScore: number;
      aiMatchReasons: string[];
      aiMissingSkills: string[];
    }
  ) => Promise<void>;
  onStartChat: (job: Job) => Promise<void>;
  onInspectCompany: (companyId: string) => void;
  onGoToCVBuilder: () => void;
  onPracticeJobInterview: (job: Job) => void;
  onOpenSkillPassport: () => void;
  onOpenKanban?: () => void;
  onOpenMapView?: () => void;
  onToggleAutoMatch?: (enabled: boolean) => Promise<void>;
  onSaveAssessment?: (record: Omit<AssessmentRecord, 'id' | 'createdAt'>) => Promise<void>;
  hasMoreServerJobs?: boolean;
  loadingMoreServerJobs?: boolean;
  onLoadMoreServerJobs?: () => Promise<void>;
}

function calcDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function isExecutiveJob(job: Job): boolean {
  return /trưởng nhóm|trưởng phòng|giám đốc|tổng giám đốc|c-level|head|director|vp |ceo|cfo|cto|cmo|coo|cdo|managing director|general manager/i.test(
    `${job.level} ${job.title}`
  );
}

const WORK_MODE_LABELS: Record<Job['workMode'], string> = {
  onsite: 'Tại văn phòng',
  hybrid: 'Hybrid linh hoạt',
  remote: 'Làm từ xa (Remote)',
};

// Quick accurate Vietnam Gross -> Net estimate (Region I, 0 dependents) in million VND
function estimateNetMillionVnd(grossMillion: number): number {
  const gross = grossMillion * 1_000_000;
  const bhxhBase = Math.min(gross, 46_800_000);
  const bhtnBase = Math.min(gross, 99_200_000);
  const insurance = bhxhBase * 0.095 + bhtnBase * 0.01;
  const beforeTax = Math.max(0, gross - insurance);
  const taxable = Math.max(0, beforeTax - 11_000_000);
  const brackets: [number, number][] = [
    [5_000_000, 0.05],
    [10_000_000, 0.1],
    [18_000_000, 0.15],
    [32_000_000, 0.2],
    [52_000_000, 0.25],
    [80_000_000, 0.3],
    [Infinity, 0.35],
  ];
  let pit = 0;
  let prev = 0;
  for (const [cap, rate] of brackets) {
    if (taxable <= prev) break;
    pit += (Math.min(taxable, cap) - prev) * rate;
    prev = cap;
  }
  return Math.round(((beforeTax - pit) / 1_000_000) * 10) / 10;
}

function getJobTransparency(job: Job, demoCatalog: boolean) {
  const responseRate = demoCatalog ? job.responseRatePct ?? null : null;
  const avgHours = demoCatalog ? job.avgResponseHours ?? null : null;
  const postedDays = demoCatalog ? job.postedDaysAgo ?? null : null;
  const marketDelta = demoCatalog ? job.marketSalaryDeltaPct ?? null : null;
  const isGhostRisk = (postedDays !== null && postedDays >= 30) || (responseRate !== null && responseRate < 60);
  const estNetMin = estimateNetMillionVnd(job.salaryMin);
  const estNetMax = estimateNetMillionVnd(job.salaryMax);
  return {
    responseRate,
    avgHours,
    postedDays,
    marketDelta,
    isGhostRisk,
    estNetLabel: `${estNetMin}–${estNetMax} Tr Net`,
  };
}

export const JobsPortalView: React.FC<JobsPortalViewProps> = ({
  demoCatalog,
  jobs,
  companies,
  userProfile,
  userCVs,
  candidateApplications,
  candidateInterviews,
  appliedJobIds,
  externalFilterPreset,
  onConsumeFilterPreset,
  onOpenCommandPalette,
  onRequireAuth,
  onOpenAlerts,
  onApplyJob,
  onStartChat,
  onInspectCompany,
  onGoToCVBuilder,
  onPracticeJobInterview,
  onOpenSkillPassport,
  onOpenKanban,
  onOpenMapView,
  onToggleAutoMatch,
  onSaveAssessment,
  hasMoreServerJobs = false,
  loadingMoreServerJobs = false,
  onLoadMoreServerJobs,
}) => {
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('Tất cả địa điểm');
  const [category, setCategory] = useState('Tất cả ngành nghề');
  const [level, setLevel] = useState('Tất cả cấp bậc');
  const [workMode, setWorkMode] = useState<'all' | Job['workMode']>('all');
  const [minSalary, setMinSalary] = useState<number>(0);
  const [onlyUrgent, setOnlyUrgent] = useState(false);
  const [onlyHighResponse, setOnlyHighResponse] = useState(false);
  const [onlySaved, setOnlySaved] = useState(false);
  const [onlyApplied, setOnlyApplied] = useState(false);
  const [quickFilter, setQuickFilter] = useState<'all' | 'executive' | 'verified' | 'urgent' | 'expiring_soon' | 'remote' | 'junior' | 'high_salary' | 'fast_hr'>('all');
  const [visibleCount, setVisibleCount] = useState<number>(24);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(0);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [copiedJobId, setCopiedJobId] = useState<string | null>(null);
  const [gpsAlertSavedMsg, setGpsAlertSavedMsg] = useState<string | null>(null);
  const [savedJobIds, setSavedJobIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('viecai-saved-jobs');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [hideChecklist, setHideChecklist] = useState(false);
  const [sortBy, setSortBy] = useState<'newest' | 'salary' | 'ai' | 'response'>('newest');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [layoutMode, setLayoutMode] = useState<'split' | 'grid'>('split');

  // AI Recommendations state
  const [aiRecs, setAiRecs] = useState<Record<string, AIJobRecommendation>>({});
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [recError, setRecError] = useState<string | null>(null);

  // Split-pane active job + Mobile modal detail
  const [activeJobId, setActiveJobId] = useState<string>('');
  const [mobileDetailOpen, setMobileDetailOpen] = useState(false);

  // Match Analysis & 1-Click JD-to-CV Tailoring
  const [matchResult, setMatchResult] = useState<MatchAnalysisResult | null>(null);
  const [analyzingMatch, setAnalyzingMatch] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);

  const [tailorResult, setTailorResult] = useState<TailoredCVResult | null>(null);
  const [tailoring, setTailoring] = useState(false);
  const [tailorError, setTailorError] = useState<string | null>(null);
  const [copiedHrMsg, setCopiedHrMsg] = useState(false);

  // JD Red-Flag Detector & Live CV-to-JD Keyword Highlighting
  const [redFlagResult, setRedFlagResult] = useState<JDRedFlagResult | null>(null);
  const [scanningRedFlags, setScanningRedFlags] = useState(false);
  const [redFlagError, setRedFlagError] = useState<string | null>(null);
  const [highlightKeywords, setHighlightKeywords] = useState(true);

  // Quick Apply form
  const [selectedCvId, setSelectedCvId] = useState<string>('');
  const [coverLetter, setCoverLetter] = useState('');
  const [submittingApp, setSubmittingApp] = useState(false);
  const [applySuccessJobId, setApplySuccessJobId] = useState<string | null>(null);

  // Side-by-Side Job Comparator (up to 3 jobs)
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [swipeOpen, setSwipeOpen] = useState(false);
  const [roadmapJob, setRoadmapJob] = useState<Job | null>(null);

  const activeJobs = useMemo(
    () => jobs.filter((j) => j.status === 'active'),
    [jobs]
  );

  // Consume Command Palette, Company Booths & Map presets — guarantee target JD opens on both mobile & desktop
  useEffect(() => {
    if (!externalFilterPreset) return;
    if (externalFilterPreset.selectedJobId) {
      setKeyword('');
      setLocation('Tất cả địa điểm');
      setCategory('Tất cả ngành nghề');
      setLevel('Tất cả cấp bậc');
      setWorkMode('all');
      setMinSalary(0);
      setOnlyUrgent(false);
      setOnlyHighResponse(false);
      setOnlySaved(false);
      setOnlyApplied(false);
      setQuickFilter('all');
      setRadiusKm(0);
      setActiveJobId(externalFilterPreset.selectedJobId);
      setMatchResult(null);
      setMatchError(null);
      setTailorResult(null);
      setTailorError(null);
      setRedFlagResult(null);
      setRedFlagError(null);
      setApplySuccessJobId(null);
      setCoverLetter('');
      setLayoutMode('split');
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setMobileDetailOpen(true);
      }
      const idx = activeJobs.findIndex((j) => j.id === externalFilterPreset.selectedJobId);
      if (idx >= 24) setVisibleCount(Math.min(activeJobs.length, idx + 12));
    } else {
      if (externalFilterPreset.keyword !== undefined) setKeyword(externalFilterPreset.keyword);
      if (externalFilterPreset.location) setLocation(externalFilterPreset.location);
      if (externalFilterPreset.category) setCategory(externalFilterPreset.category);
      if (externalFilterPreset.workMode) setWorkMode(externalFilterPreset.workMode);
      if (externalFilterPreset.minSalary !== undefined) setMinSalary(externalFilterPreset.minSalary);
      if (externalFilterPreset.onlyUrgent !== undefined) setOnlyUrgent(externalFilterPreset.onlyUrgent);
      if (externalFilterPreset.onlySaved !== undefined) setOnlySaved(externalFilterPreset.onlySaved);
    }
    window.setTimeout(() => {
      const el = document.getElementById('job-feed');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    onConsumeFilterPreset?.();
  }, [externalFilterPreset, onConsumeFilterPreset, activeJobs]);

  const handleRequestGeolocation = () => {
    setGeoError(null);
    if (userCoords && radiusKm > 0) {
      setRadiusKm(0);
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Trình duyệt không hỗ trợ định vị GPS.');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setRadiusKm((prev) => (prev > 0 ? prev : 30));
        setLocation('Tất cả địa điểm');
        setGeoLoading(false);
      },
      () => {
        setGeoError('Chưa được cấp quyền vị trí. Bạn vẫn có thể chọn tỉnh/thành thủ công.');
        setGeoLoading(false);
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  };

  const [autoMatchLocal, setAutoMatchLocal] = useState<boolean>(
    userProfile?.autoMatchEnabled === true
  );
  useEffect(() => {
    if (userProfile) {
      setAutoMatchLocal(userProfile.autoMatchEnabled === true);
    }
  }, [userProfile]);

  const distributionSummary = useMemo(
    () => computeCandidateDistributionSummary(userProfile, userCVs, activeJobs, companies),
    [userProfile, userCVs, activeJobs, companies]
  );

  const filteredJobs = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const list = activeJobs.filter((job) => {
      if (q) {
        const hay = `${job.title} ${job.companyName} ${job.category} ${(job.skills || []).join(' ')} ${job.location} ${job.district || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (location !== 'Tất cả địa điểm' && !job.location.toLowerCase().includes(location.toLowerCase())) {
        return false;
      }
      if (category !== 'Tất cả ngành nghề' && job.category !== category) {
        return false;
      }
      if (level !== 'Tất cả cấp bậc' && job.level !== level) {
        return false;
      }
      if (workMode !== 'all' && job.workMode !== workMode) {
        return false;
      }
      if (minSalary > 0 && job.salaryMax < minSalary) {
        return false;
      }
      if (onlyUrgent && !job.isUrgent) {
        return false;
      }
      if (onlyHighResponse && (job.responseRatePct ?? 0) < 90) {
        return false;
      }
      if (onlySaved && !savedJobIds.includes(job.id)) {
        return false;
      }
      if (onlyApplied && !appliedJobIds.has(job.id)) {
        return false;
      }
      if (quickFilter === 'executive' && !isExecutiveJob(job)) return false;
      if (quickFilter === 'verified' && !job.taxVerifiedCompany) return false;
      if (quickFilter === 'urgent' && !job.isUrgent) return false;
      if (quickFilter === 'expiring_soon') {
        const dl = getJobDeadlineInfo(job.deadline);
        if (dl.status !== 'urgent') return false;
      }
      if (quickFilter === 'remote' && job.workMode !== 'remote') return false;
      if (quickFilter === 'junior' && job.level !== 'Fresher' && job.level !== 'Junior') return false;
      if (quickFilter === 'high_salary' && job.salaryMax < 40) return false;
      if (quickFilter === 'fast_hr' && (job.responseRatePct ?? 0) < 92) return false;
      if (userCoords && radiusKm > 0 && job.workMode !== 'remote') {
        if (typeof job.lat !== 'number' || typeof job.lng !== 'number') return false;
        const d = calcDistanceKm(userCoords.lat, userCoords.lng, job.lat, job.lng);
        if (d > radiusKm) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (userCoords && radiusKm > 0) {
        const da = typeof a.lat === 'number' && typeof a.lng === 'number' ? calcDistanceKm(userCoords.lat, userCoords.lng, a.lat, a.lng) : 99999;
        const db = typeof b.lat === 'number' && typeof b.lng === 'number' ? calcDistanceKm(userCoords.lat, userCoords.lng, b.lat, b.lng) : 99999;
        return da - db;
      }
      if (sortBy === 'salary') return b.salaryMax - a.salaryMax;
      if (sortBy === 'response') return (b.responseRatePct ?? 0) - (a.responseRatePct ?? 0);
      if (sortBy === 'ai') {
        const scoreA = aiRecs[a.id]?.matchScore ?? 0;
        const scoreB = aiRecs[b.id]?.matchScore ?? 0;
        return scoreB - scoreA;
      }
      return Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
    });
  }, [
    activeJobs,
    keyword,
    location,
    category,
    level,
    workMode,
    minSalary,
    onlyUrgent,
    onlyHighResponse,
    onlySaved,
    onlyApplied,
    savedJobIds,
    appliedJobIds,
    quickFilter,
    userCoords,
    radiusKm,
    sortBy,
    aiRecs,
  ]);

  const quickCounts = useMemo(
    () => ({
      all: activeJobs.length,
      executive: activeJobs.filter((j) => isExecutiveJob(j)).length,
      verified: activeJobs.filter((j) => Boolean(j.taxVerifiedCompany)).length,
      urgent: activeJobs.filter((j) => Boolean(j.isUrgent)).length,
      expiring_soon: activeJobs.filter((j) => getJobDeadlineInfo(j.deadline).status === 'urgent').length,
      remote: activeJobs.filter((j) => j.workMode === 'remote').length,
      junior: activeJobs.filter((j) => j.level === 'Fresher' || j.level === 'Junior').length,
      high_salary: activeJobs.filter((j) => j.salaryMax >= 40).length,
      fast_hr: activeJobs.filter((j) => (j.responseRatePct ?? 0) >= 92).length,
    }),
    [activeJobs]
  );

  const visibleJobs = useMemo(
    () => filteredJobs.slice(0, visibleCount),
    [filteredJobs, visibleCount]
  );

  useEffect(() => {
    setVisibleCount(24);
  }, [keyword, location, category, level, workMode, minSalary, onlyUrgent, onlyHighResponse, onlySaved, onlyApplied, quickFilter, radiusKm, sortBy]);

  const selectedJob = useMemo(() => {
    if (activeJobId) {
      const fromFiltered = filteredJobs.find((j) => j.id === activeJobId);
      if (fromFiltered) return fromFiltered;
      const fromAll = activeJobs.find((j) => j.id === activeJobId);
      if (fromAll) return fromAll;
    }
    return filteredJobs[0] || null;
  }, [filteredJobs, activeJobs, activeJobId]);

  useEffect(() => {
    if (!selectedCvId && userCVs[0]?.id) {
      setSelectedCvId(userCVs[0].id);
    }
  }, [userCVs, selectedCvId]);

  const selectJobForReading = (job: Job, openMobileSheet = false) => {
    if (selectedJob?.id !== job.id) {
      setActiveJobId(job.id);
      setMatchResult(null);
      setMatchError(null);
      setTailorResult(null);
      setTailorError(null);
      setRedFlagResult(null);
      setRedFlagError(null);
      setApplySuccessJobId(null);
      setCoverLetter('');
    }
    if (openMobileSheet) setMobileDetailOpen(true);
  };

  const toggleCompareJob = (jobId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setCompareIds((prev) => {
      if (prev.includes(jobId)) return prev.filter((id) => id !== jobId);
      if (prev.length >= 3) return [...prev.slice(1), jobId];
      return [...prev, jobId];
    });
  };

  const toggleSaveJob = (jobId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setSavedJobIds((prev) => {
      const next = prev.includes(jobId) ? prev.filter((id) => id !== jobId) : [...prev, jobId];
      try {
        localStorage.setItem('viecai-saved-jobs', JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const comparedJobs = useMemo(
    () => compareIds.map((id) => activeJobs.find((j) => j.id === id)).filter(Boolean) as Job[],
    [compareIds, activeJobs]
  );

  const handleRunAIRecommendations = async () => {
    setRecError(null);
    setLoadingRecs(true);
    try {
      const activeCV = userCVs[0];
      const profilePayload = {
        headline: userProfile?.headline || activeCV?.roleTitle || keyword || 'Kỹ sư Phần mềm & Sản phẩm số',
        skills:
          userProfile?.skills && userProfile.skills.length > 0
            ? userProfile.skills
            : activeCV?.skills || ['React', 'TypeScript', 'SQL', 'Product'],
        location: userProfile?.location || (location !== 'Tất cả địa điểm' ? location : 'TP. Hồ Chí Minh'),
        experienceYears: userProfile?.experienceYears ?? 3,
        desiredSalary: userProfile?.desiredSalary || '30 - 50 triệu VNĐ',
      };

      const { recommendations } = await getAIJobRecommendations(profilePayload, activeJobs);
      const map: Record<string, AIJobRecommendation> = {};
      for (const rec of recommendations || []) {
        map[rec.jobId] = rec;
      }
      setAiRecs(map);
      setSortBy('ai');
    } catch (err) {
      setRecError(err instanceof Error ? err.message : 'Không thể phân tích gợi ý việc làm AI.');
    } finally {
      setLoadingRecs(false);
    }
  };

  const handleAnalyzeMatch = async (job: Job) => {
    setAnalyzingMatch(true);
    setMatchError(null);
    try {
      const chosenCv = userCVs.find((c) => c.id === selectedCvId) || userCVs[0];
      const candidateData = {
        roleTitle: chosenCv?.roleTitle || userProfile?.headline || 'Ứng viên chuyên nghiệp',
        headline: userProfile?.headline || chosenCv?.roleTitle || '',
        experienceYears: userProfile?.experienceYears ?? 2,
        skills: chosenCv?.skills?.length ? chosenCv.skills : userProfile?.skills || ['React', 'TypeScript', 'SQL'],
        summary:
          chosenCv?.summary ||
          `Ứng viên tại ${userProfile?.location || 'Việt Nam'}, định hướng ${userProfile?.headline || job.category}.`,
      };
      const result = await analyzeCandidateJobMatch(candidateData, job);
      setMatchResult(result);
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : 'Không thể chấm điểm hồ sơ AI.');
    } finally {
      setAnalyzingMatch(false);
    }
  };

  const handleDetectRedFlags = async (job: Job) => {
    setScanningRedFlags(true);
    setRedFlagError(null);
    try {
      const res = await detectJDRedFlags(job);
      setRedFlagResult(res);
    } catch (err) {
      setRedFlagError(err instanceof Error ? err.message : 'Không thể soi Red-Flag tin tuyển dụng.');
    } finally {
      setScanningRedFlags(false);
    }
  };

  // Candidate skill source for instant Live CV <-> JD Keyword Highlighting
  const activeCandidateSkillInfo = useMemo(() => {
    const chosenCv = userCVs.find((c) => c.id === selectedCvId) || userCVs[0];
    if (chosenCv?.skills?.length) {
      return {
        sourceLabel: `CV "${chosenCv.title}"`,
        skills: chosenCv.skills,
      };
    }
    if (userProfile?.skills?.length) {
      return {
        sourceLabel: 'Hồ sơ cá nhân',
        skills: userProfile.skills,
      };
    }
    return {
      sourceLabel: 'Bộ kỹ năng mẫu (tạo CV để cá nhân hóa)',
      skills: ['React', 'TypeScript', 'Node.js', 'SQL', 'Product Management', 'Figma', 'Tailwind CSS'],
    };
  }, [userCVs, selectedCvId, userProfile]);

  const isSkillMatched = (jdSkill: string, candSkills: string[]) => {
    const target = jdSkill.trim().toLowerCase();
    return candSkills.some((cs) => {
      const c = cs.trim().toLowerCase();
      return c === target || c.includes(target) || target.includes(c);
    });
  };

  const renderHighlightedText = (text: string, jdSkills: string[], candSkills: string[]): React.ReactNode => {
    if (!highlightKeywords || !text || jdSkills.length === 0) return text;
    const escaped = jdSkills
      .map((s) => s.trim())
      .filter((s) => s.length >= 2)
      .sort((a, b) => b.length - a.length)
      .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (escaped.length === 0) return text;

    const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
    const parts = text.split(regex);
    return parts.map((part, idx) => {
      const matchedJd = jdSkills.find((s) => s.toLowerCase() === part.toLowerCase());
      if (!matchedJd) return <React.Fragment key={idx}>{part}</React.Fragment>;
      const hasIt = isSkillMatched(matchedJd, candSkills);
      return (
        <mark
          key={idx}
          title={hasIt ? 'Bạn đã có kỹ năng này trong CV' : 'Kỹ năng JD yêu cầu — chưa thấy trong CV của bạn'}
          className={`px-1 py-0.5 rounded font-semibold ${
            hasIt
              ? 'bg-emerald-100/90 dark:bg-emerald-950/80 text-emerald-900 dark:text-emerald-300'
              : 'bg-amber-100/90 dark:bg-amber-950/70 text-amber-900 dark:text-amber-300'
          }`}
        >
          {part}
        </mark>
      );
    });
  };

  const handleTailorCV = async (job: Job) => {
    setTailoring(true);
    setTailorError(null);
    try {
      const chosenCv = userCVs.find((c) => c.id === selectedCvId) || userCVs[0];
      const cvPayload = chosenCv || {
        fullName: userProfile?.displayName || 'Ứng viên ViecAi.asia',
        roleTitle: userProfile?.headline || job.title,
        summary: `Ứng viên có ${userProfile?.experienceYears ?? 3} năm kinh nghiệm trong lĩnh vực ${job.category}, tập trung vào hiệu quả sản phẩm và tăng trưởng thực tế.`,
        skills: userProfile?.skills?.length ? userProfile.skills : job.skills.slice(0, 3),
      };
      const res = await tailorCVForJob(cvPayload, job);
      setTailorResult(res);
    } catch (err) {
      setTailorError(err instanceof Error ? err.message : 'Không thể may đo CV theo JD bằng AI.');
    } finally {
      setTailoring(false);
    }
  };

  const handleShareJobLink = async (job: Job) => {
    const shareUrl = `${window.location.origin}/?job=${encodeURIComponent(job.id)}`;
    try {
      window.history.replaceState(null, '', `/?job=${encodeURIComponent(job.id)}`);
    } catch {
      // ignore history errors in sandboxed iframes
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedJobId(job.id);
      window.setTimeout(() => setCopiedJobId((curr) => (curr === job.id ? null : curr)), 2200);
    } catch {
      setCopiedJobId(job.id);
      window.setTimeout(() => setCopiedJobId((curr) => (curr === job.id ? null : curr)), 2200);
    }
  };

  const handleSaveGpsAlert = () => {
    if (!userCoords || radiusKm <= 0) return;
    const payload = {
      lat: userCoords.lat,
      lng: userCoords.lng,
      radiusKm,
      keyword: keyword.trim(),
      category,
      savedAt: new Date().toISOString(),
    };
    try {
      const existingRaw = localStorage.getItem('viecai-gps-alerts');
      const existing = existingRaw ? JSON.parse(existingRaw) : [];
      const next = [payload, ...(Array.isArray(existing) ? existing : [])].slice(0, 10);
      localStorage.setItem('viecai-gps-alerts', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
    setGpsAlertSavedMsg(`Đã lưu cảnh báo GPS (${radiusKm} km · ${filteredJobs.length} việc khớp hiện tại)`);
    window.setTimeout(() => setGpsAlertSavedMsg(null), 4000);
  };

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;
    if (demoCatalog) { setMatchError('Tin minh hoạ không nhận hồ sơ thật.'); return; }
    if (getJobDeadlineInfo(selectedJob.deadline).status === 'expired') {
      setMatchError('Vị trí này đã hết hiệu lực tuyển dụng nên tạm khóa nhận hồ sơ mới.');
      return;
    }
    if (!userProfile) {
      onRequireAuth();
      return;
    }
    setSubmittingApp(true);
    try {
      const chosenCv = userCVs.find((c) => c.id === selectedCvId);
      const skills = chosenCv?.skills?.length ? chosenCv.skills : userProfile.skills || [];
      const recScore = aiRecs[selectedJob.id]?.matchScore;
      const computedScore = matchResult?.score ?? tailorResult?.atsScore ?? recScore ?? 0;

      await onApplyJob(selectedJob, {
        cvTitle: chosenCv?.title || `Hồ sơ nhanh - ${userProfile.displayName}`,
        cvSummary:
          tailorResult?.tailoredSummary ||
          chosenCv?.summary ||
          userProfile.headline ||
          'Ứng tuyển trực tiếp qua ViecAi.asia',
        candidateSkills: skills.slice(0, 20),
        coverLetter: coverLetter.trim().slice(0, 2500),
        aiMatchScore: Math.max(0, Math.min(100, Math.round(computedScore))),
        aiMatchReasons:
          matchResult?.reasons?.slice(0, 6) ||
          (aiRecs[selectedJob.id]?.reason ? [aiRecs[selectedJob.id].reason] : ['Chưa có kết quả phân tích phù hợp']),
        aiMissingSkills:
          matchResult?.missingSkills?.slice(0, 6) || tailorResult?.missingKeywords?.slice(0, 6) || [],
      });
      setApplySuccessJobId(selectedJob.id);
    } catch (err) {
      setMatchError(err instanceof Error ? err.message : 'Không thể gửi đơn ứng tuyển.');
    } finally {
      setSubmittingApp(false);
    }
  };

  const resetFilters = () => {
    setKeyword('');
    setLocation('Tất cả địa điểm');
    setCategory('Tất cả ngành nghề');
    setLevel('Tất cả cấp bậc');
    setWorkMode('all');
    setMinSalary(0);
    setOnlyUrgent(false);
    setOnlyHighResponse(false);
    setOnlySaved(false);
    setOnlyApplied(false);
    setQuickFilter('all');
    setRadiusKm(0);
    setGeoError(null);
  };

  const hasActiveFilters =
    Boolean(keyword.trim()) ||
    location !== 'Tất cả địa điểm' ||
    category !== 'Tất cả ngành nghề' ||
    level !== 'Tất cả cấp bậc' ||
    workMode !== 'all' ||
    minSalary > 0 ||
    onlyUrgent ||
    onlyHighResponse ||
    onlySaved ||
    onlyApplied ||
    quickFilter !== 'all' ||
    radiusKm > 0;

  const readinessSteps = [
    {
      id: 'cv',
      done: userCVs.length > 0,
      title: 'Tạo hoặc tải CV chuẩn ATS',
      detail: userCVs.length > 0 ? `Đã có ${userCVs.length} CV sẵn sàng nộp` : 'Mất 60 giây với AI Builder',
      cta: userCVs.length > 0 ? 'Quản lý CV' : 'Tạo CV AI ngay',
      onClick: onGoToCVBuilder,
    },
    {
      id: 'discover',
      done: savedJobIds.length > 0 || Object.keys(aiRecs).length > 0,
      title: 'Đo độ khớp AI & Lưu việc mục tiêu',
      detail:
        savedJobIds.length > 0
          ? `Đã lưu ${savedJobIds.length} việc để so sánh`
          : 'Để AI xếp hạng việc phù hợp nhất với bạn',
      cta: loadingRecs ? 'Đang quét AI...' : 'Gợi ý việc AI',
      onClick: handleRunAIRecommendations,
    },
    {
      id: 'apply',
      done: candidateApplications.length > 0,
      title: 'Ứng tuyển 1 chạm & Theo dõi Kanban',
      detail:
        candidateApplications.length > 0
          ? `${candidateApplications.length} đơn đang theo dõi phản hồi HR`
          : 'Theo dõi phản hồi theo từng hồ sơ; không cam kết thời gian',
      cta: candidateApplications.length > 0 && onOpenKanban ? 'Mở Kanban' : 'Xem việc phù hợp',
      onClick: () => {
        if (candidateApplications.length > 0 && onOpenKanban) {
          onOpenKanban();
        } else {
          document.getElementById('job-feed')?.scrollIntoView({ behavior: 'smooth' });
        }
      },
    },
  ];
  const readinessCompletedCount = readinessSteps.filter((s) => s.done).length;

  const topMatchedJob = useMemo(() => {
    const entries = Object.values(aiRecs) as AIJobRecommendation[];
    if (entries.length > 0) {
      const best = entries.sort((a, b) => b.matchScore - a.matchScore)[0];
      const found = activeJobs.find((j) => j.id === best.jobId);
      if (found) return { job: found, score: best.matchScore };
    }
    return demoCatalog && activeJobs[0] ? { job: activeJobs[0], score: 92 } : null;
  }, [aiRecs, activeJobs, demoCatalog]);

  // Reusable Job Detail Reader (used in desktop right split-pane & mobile drawer)
  const renderJobReaderPanel = (job: Job, inModal = false) => {
    const meta = getJobTransparency(job, demoCatalog);
    const isApplied = appliedJobIds.has(job.id) || applySuccessJobId === job.id;
    return (
      <div className={`space-y-6 ${inModal ? '' : ''}`}>
        {/* Sticky-feel Header Block */}
        <div className="space-y-3 pb-5 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                <button
                  type="button"
                  onClick={() => onInspectCompany(job.companyId)}
                  className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
                >
                  <Building2 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                  {job.companyName}
                </button>
                {job.taxVerifiedCompany === true && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Đã xác thực MST
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span>{job.district || job.location}</span>
                {REAL_JOB_SOURCES[job.id] && (
                  <>
                    <span aria-hidden="true">·</span>
                    <a
                      href={REAL_JOB_SOURCES[job.id].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                    >
                      Trang tuyển dụng gốc
                      <ArrowUpRight className="w-3 h-3" />
                    </a>
                  </>
                )}
              </div>
              <div className="flex items-start gap-2.5 pt-0.5">
                {(() => {
                  const brandComp = companies.find((c) => c.id === job.companyId);
                  return brandComp ? <CompanyBrandMark company={brandComp} size="sm" className="mt-0.5" /> : null;
                })()}
                <h3 className="text-xl font-extrabold text-slate-950 dark:text-white leading-snug tracking-tight">
                  {job.title}
                </h3>
              </div>
              {(() => {
                const dl = getJobDeadlineInfo(job.deadline);
                return (
                  <div
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold pt-1 ${
                      dl.status === 'expired'
                        ? 'text-red-600 dark:text-red-400'
                        : dl.status === 'urgent'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span>{dl.detailLabel}</span>
                  </div>
                );
              })()}
            </div>
            {inModal && (
              <button
                type="button"
                onClick={() => setMobileDetailOpen(false)}
                aria-label="Đóng chi tiết"
                className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* Zero-BS Salary Truth & Anti-Ghosting Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="p-3 bg-slate-50/90 dark:bg-[#090E1A] rounded-xl border border-slate-200/80 dark:border-slate-800">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Lương Gross</div>
              <div className="text-sm font-extrabold font-mono tabular-nums text-blue-700 dark:text-blue-400 mt-0.5">
                {job.salaryMin}–{job.salaryMax} Tr
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                ≈ {meta.estNetLabel}
              </div>
            </div>
            <div className="p-3 bg-slate-50/90 dark:bg-[#090E1A] rounded-xl border border-slate-200/80 dark:border-slate-800">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">So với thị trường VN</div>
              <div className="text-sm font-bold font-mono tabular-nums text-slate-950 dark:text-white mt-0.5 flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                {meta.marketDelta === null ? "Chưa có số liệu" : `${meta.marketDelta >= 0 ? "+" : ""}${meta.marketDelta}%`}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {demoCatalog ? 'Số liệu minh hoạ' : 'Chưa xác minh độc lập'}
              </div>
            </div>
            <div className="p-3 bg-slate-50/90 dark:bg-[#090E1A] rounded-xl border border-slate-200/80 dark:border-slate-800">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Tỷ lệ HR phản hồi</div>
              <div className="text-sm font-bold font-mono tabular-nums text-slate-950 dark:text-white mt-0.5">
                {meta.responseRate === null ? "Chưa có số liệu" : `${meta.responseRate}%${meta.avgHours === null ? "" : ` · ~${meta.avgHours}h`}`}
              </div>
              <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium">
                {demoCatalog ? 'Số liệu minh hoạ' : 'Không cam kết thời gian phản hồi'}
              </div>
            </div>
            <div className="p-3 bg-slate-50/90 dark:bg-[#090E1A] rounded-xl border border-slate-200/80 dark:border-slate-800">
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Độ tươi & Cạnh tranh</div>
              <div className="text-sm font-bold font-mono tabular-nums text-slate-950 dark:text-white mt-0.5">
                {meta.postedDays === null ? "Chưa có số liệu" : `${meta.postedDays} ngày trước`}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {demoCatalog && job.applicantsCount !== undefined ? `${job.applicantsCount} ứng viên (mẫu)` : "Chưa có thống kê ứng tuyển"}
              </div>
            </div>
          </div>

          {meta.isGhostRisk && (
            <div className="flex items-center gap-2 text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-xl px-3.5 py-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>Cảnh báo tin cũ hoặc phản hồi chậm — nên nhắn tin hỏi trực tiếp HR trước khi nộp.</span>
            </div>
          )}

          {/* Fast Action Bar */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => handleTailorCV(job)}
              disabled={tailoring}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#090E1A] dark:bg-blue-600 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 dark:hover:bg-blue-500 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer shadow-xs"
            >
              {tailoring ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5 text-amber-400 dark:text-white" />}
              {tailoring ? 'AI đang may đo CV...' : 'May đo CV 1-chạm cho job này'}
            </button>

            <button
              type="button"
              onClick={() => handleAnalyzeMatch(job)}
              disabled={analyzingMatch}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl hover:border-blue-600 transition-colors whitespace-nowrap cursor-pointer"
            >
              {analyzingMatch ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />}
              Chấm điểm tương thích AI
            </button>

            <button
              type="button"
              onClick={() => handleDetectRedFlags(job)}
              disabled={scanningRedFlags}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-red-200 dark:border-red-900/70 bg-red-50/60 dark:bg-red-950/30 text-red-800 dark:text-red-300 text-xs font-semibold rounded-xl hover:border-red-500 disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
            >
              {scanningRedFlags ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldAlert className="w-3.5 h-3.5" />}
              {scanningRedFlags ? 'Đang soi JD...' : 'Soi Red-Flag JD'}
            </button>

            <button
              type="button"
              onClick={() => onPracticeJobInterview(job)}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl hover:border-blue-600 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Video className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              Luyện phỏng vấn đúng JD
            </button>

            <button
              type="button"
              onClick={() => setRoadmapJob(job)}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 text-xs font-semibold rounded-xl hover:border-emerald-500 transition-colors whitespace-nowrap cursor-pointer"
            >
              <GraduationCap className="w-3.5 h-3.5" />
              Lộ trình 14N bù kỹ năng
            </button>

            <button
              type="button"
              onClick={() => (userProfile ? onStartChat(job) : onRequireAuth())}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl hover:border-blue-600 transition-colors whitespace-nowrap cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Chat HR
            </button>

            <button
              type="button"
              onClick={() => toggleSaveJob(job.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 border text-xs font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer ${
                savedJobIds.includes(job.id)
                  ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 dark:border-amber-600 text-amber-800 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-amber-500'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${savedJobIds.includes(job.id) ? 'fill-amber-500 text-amber-500' : ''}`} />
              {savedJobIds.includes(job.id) ? 'Đã lưu' : 'Lưu tin'}
            </button>

            <button
              type="button"
              onClick={() => handleShareJobLink(job)}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl hover:border-blue-600 transition-colors whitespace-nowrap cursor-pointer"
            >
              {copiedJobId === job.id ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  Đã chép link
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                  Chia sẻ
                </>
              )}
            </button>
          </div>
        </div>

        {/* AI JD Red-Flag Detector Panel */}
        {redFlagError && (
          <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl px-3.5 py-2.5">
            {redFlagError}
          </p>
        )}

        {redFlagResult && (
          <div className="bg-slate-50/90 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Báo cáo Soi Red-Flag & Độ minh bạch JD
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">{redFlagResult.verdict}</p>
              </div>
              <div className="text-right">
                <span
                  className={`text-xl font-extrabold font-mono tabular-nums ${
                    redFlagResult.trustScore >= 80
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : redFlagResult.trustScore >= 60
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {redFlagResult.trustScore}/100
                </span>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Độ minh bạch</div>
              </div>
            </div>

            {redFlagResult.salaryRealismNote && (
              <div className="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-[#0D1424] border border-slate-200/80 dark:border-slate-800 rounded-xl p-3">
                <strong className="text-slate-900 dark:text-white">Đánh giá dải lương: </strong>
                {redFlagResult.salaryRealismNote}
              </div>
            )}

            {redFlagResult.redFlags?.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-red-700 dark:text-red-400">
                  Điểm cần làm rõ trước khi nhận việc ({redFlagResult.redFlags.length})
                </div>
                {redFlagResult.redFlags.map((flag, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-white dark:bg-[#0D1424] border border-red-200/80 dark:border-red-900/60 rounded-xl text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 dark:text-white">{flag.issue}</span>
                      <span
                        className={`font-semibold uppercase text-[10px] ${
                          flag.severity === 'high'
                            ? 'text-red-600 dark:text-red-400'
                            : flag.severity === 'medium'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        Mức {flag.severity === 'high' ? 'Cao' : flag.severity === 'medium' ? 'Trung bình' : 'Nhẹ'}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-400">{flag.evidence}</p>
                    <p className="text-blue-800 dark:text-blue-300 pt-0.5">
                      <strong>Gợi ý hỏi HR:</strong> &ldquo;{flag.questionToAskHR}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            )}

            {redFlagResult.greenFlags?.length > 0 && (
              <div className="text-xs space-y-1">
                <div className="font-bold text-emerald-700 dark:text-emerald-400">Điểm minh bạch uy tín</div>
                <ul className="list-disc pl-4 space-y-0.5 text-slate-700 dark:text-slate-300">
                  {redFlagResult.greenFlags.map((g, idx) => (
                    <li key={idx}>{g}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* 1-Click AI JD-to-CV Tailoring Result Panel */}
        {tailorError && (
          <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl px-3.5 py-2.5">
            {tailorError}
          </p>
        )}

        {tailorResult && (
          <div className="bg-blue-50/70 dark:bg-blue-950/35 border border-blue-200/90 dark:border-blue-800/80 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-blue-950 dark:text-blue-200">
                  Kết quả May đo CV & Kiểm tra ATS cho {job.companyName}
                </div>
                <div className="text-[11px] text-blue-800/90 dark:text-blue-400">
                  Bấm 1 chạm để điền Cover Letter vào đơn nộp hoặc chép lời nhắn gửi HR
                </div>
              </div>
              <div className="text-right">
                <span className="text-xl font-extrabold font-mono tabular-nums text-blue-700 dark:text-blue-400">
                  ATS {tailorResult.atsScore}/100
                </span>
              </div>
            </div>

            {tailorResult.missingKeywords?.length > 0 && (
              <div className="text-xs">
                <span className="font-semibold text-slate-900 dark:text-slate-100">Từ khóa JD cần bổ sung vào CV: </span>
                <span className="text-slate-700 dark:text-slate-300">
                  {tailorResult.missingKeywords.join(' · ')}
                </span>
              </div>
            )}

            <div className="text-xs space-y-1">
              <div className="font-semibold text-slate-900 dark:text-slate-100">Tóm tắt CV gợi ý khớp JD</div>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed bg-white dark:bg-[#090E1A] border border-blue-200/70 dark:border-slate-800 rounded-xl p-3">
                {tailorResult.tailoredSummary}
              </p>
            </div>

            {tailorResult.bulletSuggestions?.length > 0 && (
              <div className="text-xs space-y-1.5">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  3 gạch đầu dòng kinh nghiệm định lượng nên thêm
                </div>
                <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                  {tailorResult.bulletSuggestions.map((b, idx) => (
                    <li key={idx}>{b}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-blue-200/80 dark:border-blue-800/80">
              <button
                type="button"
                onClick={() => {
                  setCoverLetter(tailorResult.coverLetter);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Điền Cover Letter vào đơn ứng tuyển
              </button>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard?.writeText(tailorResult.hrIntroMessage);
                  setCopiedHrMsg(true);
                  window.setTimeout(() => setCopiedHrMsg(false), 2500);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl hover:border-blue-600 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                {copiedHrMsg ? 'Đã chép tin nhắn gửi HR' : 'Chép tin nhắn mở đầu gửi HR'}
              </button>
            </div>
          </div>
        )}

        {/* AI Match Result Panel */}
        {matchError && (
          <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2">
            {matchError}
          </p>
        )}

        {matchResult && (
          <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-xl p-5 space-y-3">
            <div className="flex items-baseline gap-3">
              <span className="text-2xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                {matchResult.score}%
              </span>
              <span className="text-sm font-semibold text-slate-900 dark:text-white">{matchResult.verdict}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <div className="font-semibold text-slate-800 dark:text-slate-200">Điểm mạnh phù hợp</div>
                <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                  {matchResult.reasons.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1">
                <div className="font-semibold text-slate-800 dark:text-slate-200">Kỹ năng cần bổ sung</div>
                {matchResult.missingSkills.length > 0 ? (
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                    {matchResult.missingSkills.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-emerald-700 dark:text-emerald-400">Đáp ứng đầy đủ kỹ năng cốt lõi.</p>
                )}
              </div>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg p-3">
              <span className="font-semibold">Lời khuyên AI: </span>
              {matchResult.advice}
            </p>
          </div>
        )}

        {/* Live CV-to-JD Skill Keyword Match & Highlighter Bar */}
        {(job.skills?.length ?? 0) > 0 && (() => {
          const jdSkills = job.skills || [];
          const matched = jdSkills.filter((s) => isSkillMatched(s, activeCandidateSkillInfo.skills));
          const missing = jdSkills.filter((s) => !isSkillMatched(s, activeCandidateSkillInfo.skills));
          return (
            <div className="bg-slate-50/85 dark:bg-[#090E1A]/90 border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  <span className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-1.5">
                    <Highlighter className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                    Đối chiếu từ khóa CV ↔ JD:
                  </span>
                  <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                    Khớp {matched.length}/{jdSkills.length} kỹ năng
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">({activeCandidateSkillInfo.sourceLabel})</span>
                </div>
                <button
                  type="button"
                  onClick={() => setHighlightKeywords((v) => !v)}
                  className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  {highlightKeywords ? 'Tắt tô sáng trong JD' : 'Bật tô sáng trong JD'}
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                {matched.length > 0 && (
                  <div className="text-emerald-800 dark:text-emerald-300">
                    <span className="font-semibold">✓ Đã có: </span>
                    <span>{matched.join(' · ')}</span>
                  </div>
                )}
                {missing.length > 0 && (
                  <div className="text-amber-800 dark:text-amber-300">
                    <span className="font-semibold">+ Còn thiếu: </span>
                    <span>{missing.join(' · ')}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* Full Job Description */}
        <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
          <div>
            <h4 className="font-bold text-slate-900 dark:text-white mb-1.5">Mô tả công việc</h4>
            <p className="whitespace-pre-line">
              {renderHighlightedText(job.description, job.skills || [], activeCandidateSkillInfo.skills)}
            </p>
          </div>
          {job.requirements?.length > 0 && (
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-1.5">Yêu cầu ứng viên</h4>
              <ul className="list-disc pl-5 space-y-1">
                {job.requirements.map((req, idx) => (
                  <li key={idx}>
                    {renderHighlightedText(req, job.skills || [], activeCandidateSkillInfo.skills)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {job.benefits?.length > 0 && (
            <div>
              <h4 className="font-bold text-slate-900 dark:text-white mb-1.5">Quyền lợi & Phúc lợi</h4>
              <ul className="list-disc pl-5 space-y-1">
                {job.benefits.map((b, idx) => (
                  <li key={idx}>{b}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Inline Fast Apply Box */}
        <div className="pt-5 border-t border-slate-200/80 dark:border-slate-800">
          {demoCatalog ? (
            <p className="p-4 rounded-xl border border-amber-300 bg-amber-50 text-amber-950 text-sm">Tin minh hoạ — không nhận hồ sơ thật.</p>
          ) : isApplied ? (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-2xl flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <div>
                  <div className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                    Đã gửi hồ sơ ứng tuyển thành công
                  </div>
                  <div className="text-xs text-emerald-800 dark:text-emerald-400">
                    Theo dõi tiến độ tại bảng Kanban. Chưa có cam kết thời gian phản hồi.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onStartChat(job)}
                className="px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-xl hover:bg-blue-800 whitespace-nowrap cursor-pointer"
              >
                Nhắn tin cho HR
              </button>
            </div>
          ) : getJobDeadlineInfo(job.deadline).status === 'expired' ? (
            <div className="p-4 bg-red-50/90 dark:bg-red-950/35 border border-red-200 dark:border-red-900/70 rounded-2xl flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <Lock className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
                <div>
                  <div className="text-sm font-bold text-red-900 dark:text-red-200">
                    Vị trí này đã hết hiệu lực tuyển dụng ({getJobDeadlineInfo(job.deadline).dateText})
                  </div>
                  <div className="text-xs text-red-700 dark:text-red-300 mt-0.5">
                    Hệ thống tạm khóa nộp hồ sơ mới. Hãy xem thêm vị trí đang mở cùng công ty hoặc ngành nghề bên dưới.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMobileDetailOpen(false);
                  onInspectCompany(job.companyId);
                }}
                className="px-3.5 py-2 bg-white dark:bg-slate-900 border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300 text-xs font-semibold rounded-xl hover:bg-red-50 whitespace-nowrap cursor-pointer"
              >
                Xem vị trí khác của công ty
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitApplication} className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-950 dark:text-white">Ứng tuyển nhanh 1 chạm</h4>
                <button
                  type="button"
                  onClick={onGoToCVBuilder}
                  className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  + Chỉnh sửa / Quét CV AI
                </button>
              </div>
              <select
                value={selectedCvId}
                onChange={(e) => setSelectedCvId(e.target.value)}
                aria-label="Chọn CV đính kèm"
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
              >
                {userCVs.map((cv) => (
                  <option key={cv.id} value={cv.id}>
                    {cv.title} (ATS {cv.atsScore}/100)
                  </option>
                ))}
                <option value="quick_profile">
                  Hồ sơ ViecAi.asia trực tuyến ({userProfile?.displayName || 'Đăng nhập để nộp'})
                </option>
              </select>
              <textarea
                rows={3}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                maxLength={2500}
                placeholder="Thư giới thiệu ngắn gửi HR (hoặc bấm nút 'May đo CV 1-chạm' ở trên để AI tự soạn)..."
                className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
              />
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="submit"
                  disabled={submittingApp}
                  className="px-5 py-2.5 bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-sm font-semibold rounded-xl disabled:opacity-60 transition-colors cursor-pointer shadow-sm"
                >
                  {submittingApp
                    ? 'Đang gửi hồ sơ...'
                    : userProfile
                      ? 'Xác nhận ứng tuyển ngay'
                      : 'Đăng nhập 1 chạm để ứng tuyển'}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Interlinks & Related Jobs for effortless navigation */}
        <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => {
                setMobileDetailOpen(false);
                onInspectCompany(job.companyId);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#090E1A] text-slate-700 dark:text-slate-200 font-semibold hover:border-blue-500 cursor-pointer"
            >
              <Building2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              Hồ sơ {job.companyName}
            </button>
            {onOpenMapView && (
              <button
                type="button"
                onClick={() => {
                  setMobileDetailOpen(false);
                  onOpenMapView();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#090E1A] text-slate-700 dark:text-slate-200 font-semibold hover:border-blue-500 cursor-pointer"
              >
                <MapIcon className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Bản đồ & Mức lương
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileDetailOpen(false);
                onPracticeJobInterview(job);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#090E1A] text-slate-700 dark:text-slate-200 font-semibold hover:border-blue-500 cursor-pointer"
            >
              <Video className="w-3.5 h-3.5 text-amber-500" />
              Phỏng vấn thử AI
            </button>
          </div>
          {(() => {
            const related = activeJobs
              .filter((r) => r.id !== job.id && (r.companyId === job.companyId || r.category === job.category))
              .slice(0, 3);
            if (!related.length) return null;
            return (
              <div className="space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Vị trí liên quan gợi ý
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {related.map((rel) => (
                    <button
                      key={rel.id}
                      type="button"
                      onClick={() => selectJobForReading(rel, inModal)}
                      className="text-left p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090E1A] hover:border-blue-500 transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">{rel.title}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {rel.companyName} · {rel.salaryMin}–{rel.salaryMax} Tr
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3 sm:space-y-7 lg:space-y-9">
      {/* Executive Midnight Obsidian Hero Section (Compact) */}
      <section className="viecai-hero-surface relative rounded-2xl overflow-hidden border border-slate-800/90 shadow-lg shadow-slate-950/15">
        <div className="viecai-hero-grid absolute inset-0 pointer-events-none" />
        <div className="viecai-hero-inner relative grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-5 p-3.5 sm:p-5 lg:px-7 lg:py-5 items-center">
          <div className="lg:col-span-8 flex flex-col justify-center space-y-2.5 sm:space-y-3 min-w-0">
            <div className="space-y-1">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-amber-400">
                <Sparkles className="w-3 h-3 shrink-0" />
                <span className="truncate">Minh bạch lương Net · Chống tin ảo · CV chuẩn ATS</span>
              </p>
              <h1 className="viecai-hero-title text-lg sm:text-2xl lg:text-[28px] font-extrabold tracking-tight text-white leading-[1.18] [text-wrap:balance]">
                Tìm việc chất lượng cao, minh bạch phản hồi HR bằng AI
              </h1>
              <p className="viecai-hero-desc hidden sm:block text-xs sm:text-[13px] text-slate-300 leading-snug max-w-2xl">
                Đọc JD, xem lương Net ước tính, so sánh việc làm và xem trạng thái xác minh MST của doanh nghiệp.
              </p>
            </div>

            {/* Compact Elevated Search Console */}
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-1.5 p-1 sm:p-1.5 bg-white dark:bg-[#0D1424] border border-white/15 dark:border-slate-700 rounded-xl shadow-lg shadow-black/25">
                <div className="sm:col-span-6 relative flex items-center">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Vị trí, kỹ năng (React, AI, Sales)..."
                    className="w-full pl-9 pr-3 py-1.5 sm:py-2 bg-transparent text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-4 relative flex items-center border-t border-slate-100 dark:border-slate-800 sm:border-t-0 sm:border-l sm:border-slate-200 dark:sm:border-slate-800">
                  <LocationPicker
                    value={location}
                    onChange={setLocation}
                    availableLocations={VIETNAM_LOCATIONS}
                  />
                </div>
                <div className="sm:col-span-2">
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('job-feed');
                      el?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="w-full h-full px-3.5 py-1.5 sm:py-2 bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer shadow-sm"
                  >
                    Tìm việc
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
                  <button
                    type="button"
                    onClick={handleRunAIRecommendations}
                    disabled={loadingRecs}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] sm:text-xs font-bold rounded-lg disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                  >
                    {loadingRecs ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    {loadingRecs ? 'Đang xếp hạng...' : 'AI gợi ý khớp CV'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSwipeOpen(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-[11px] sm:text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                  >
                    <Flame className="w-3.5 h-3.5 text-amber-300" />
                    Lướt việc 1 chạm
                  </button>
                  <button
                    type="button"
                    onClick={onOpenCommandPalette}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] text-slate-100 text-[11px] sm:text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Command className="w-3.5 h-3.5 text-blue-400" />
                    Tìm nhanh
                  </button>
                  <button
                    type="button"
                    onClick={onGoToCVBuilder}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] text-slate-100 text-[11px] sm:text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5 text-amber-400" />
                    Tạo CV ATS
                  </button>
                </div>
                <button
                  type="button"
                  onClick={userProfile ? onOpenAlerts : onRequireAuth}
                  className="hidden sm:inline-flex items-center gap-1 text-[11px] sm:text-xs font-medium text-slate-300 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  Cảnh báo việc mới
                </button>
              </div>
              {recError && (
                <p className="text-[11px] text-red-200 bg-red-950/60 border border-red-700/60 rounded-lg px-2.5 py-1.5">
                  {recError}
                </p>
              )}
            </div>
          </div>

          {/* Compact Hero Visual Anchor */}
          <div className="hidden md:block lg:col-span-4 relative rounded-xl overflow-hidden border border-white/10 h-[156px] lg:h-[168px]">
            <SafeImage
              src={GENERATED_IMAGES.hero}
              alt="Ảnh minh hoạ không gian làm việc công nghệ"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#090E1A]/90 via-[#090E1A]/25 to-transparent flex flex-col justify-end p-3.5">
              <p className="text-[11px] font-semibold text-amber-400 mb-0.5">
                Chuẩn minh bạch mới
              </p>
              <p className="text-xs font-semibold text-white leading-snug line-clamp-2">
                Xem tin tuyển dụng, hồ sơ doanh nghiệp và trạng thái xác minh khi có dữ liệu.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Personalized Bento Career Pulse Strip (2x2 compact grid on mobile) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
        <div className="viecai-card bg-white dark:bg-[#0D1424] border border-slate-200/80 dark:border-slate-800 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 space-y-0.5 sm:space-y-1">
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">Ứng tuyển của bạn</div>
          <div className="text-base sm:text-2xl font-extrabold font-mono tabular-nums text-slate-950 dark:text-white leading-tight">
            {candidateApplications.length} đơn · {candidateInterviews.length} PV
          </div>
          <div className="hidden sm:block text-xs text-slate-500 dark:text-slate-400">
            {userProfile ? 'Đồng bộ thời gian thực trên bảng Kanban' : 'Đăng nhập để theo dõi tiến độ HR'}
          </div>
        </div>

        <div className="viecai-card bg-white dark:bg-[#0D1424] border border-slate-200/80 dark:border-slate-800 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 space-y-0.5 sm:space-y-1">
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">Việc khớp AI nhất</div>
          {topMatchedJob ? (
            <>
              <button
                type="button"
                onClick={() => selectJobForReading(topMatchedJob.job)}
                className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white hover:text-blue-700 dark:hover:text-blue-400 text-left line-clamp-1 cursor-pointer"
              >
                {topMatchedJob.job.title}
              </button>
              <div className="text-[11px] sm:text-xs font-mono tabular-nums text-blue-700 dark:text-blue-400 font-semibold truncate">
                {topMatchedJob.score}% · {topMatchedJob.job.salaryMin}–{topMatchedJob.job.salaryMax} Tr
              </div>
            </>
          ) : (
            <div className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">Đang cập nhật</div>
          )}
        </div>

        <div className="viecai-card bg-white dark:bg-[#0D1424] border border-slate-200/80 dark:border-slate-800 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 space-y-0.5 sm:space-y-1">
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">HR phản hồi toàn sàn</div>
          <div className="text-base sm:text-2xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 leading-tight">
            {demoCatalog ? "91,8% · <16h (mẫu)" : "Chưa có số liệu"}
          </div>
          <div className="hidden sm:block text-xs text-slate-500 dark:text-slate-400">
            Chưa có số liệu phản hồi đã xác minh toàn sàn
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenSkillPassport}
          className="text-left bg-gradient-to-br from-[#090E1A] via-[#0F1B3D] to-[#1D4ED8] border border-blue-800/70 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 space-y-0.5 sm:space-y-1 hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-blue-950/15"
        >
          <div className="text-[10px] sm:text-xs text-amber-400 font-semibold inline-flex items-center gap-1">
            <BadgeCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="truncate">Skill Passport</span>
          </div>
          <div className="text-xs sm:text-sm font-bold text-white leading-tight line-clamp-1">Hồ sơ Năng lực AI</div>
          <div className="hidden sm:block text-xs text-blue-100/90">
            Tạo link hồ sơ tương tác gắn chứng nhận AI →
          </div>
        </button>
      </section>

      {/* Guided 3-Step Candidate Readiness Checklist (horizontal snap strip on mobile) */}
      {!hideChecklist && (
        <section className="viecai-card bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-slate-800 rounded-xl sm:rounded-2xl p-2.5 sm:p-5 space-y-2 sm:space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                Lộ trình nhanh
              </span>
              <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
              <span className="text-[11px] sm:text-xs font-mono tabular-nums font-semibold text-slate-600 dark:text-slate-300">
                {readinessCompletedCount}/3 bước
              </span>
            </div>
            <button
              type="button"
              onClick={() => setHideChecklist(true)}
              className="text-[11px] sm:text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label="Ẩn lộ trình hướng dẫn"
            >
              Ẩn
            </button>
          </div>

          <div className="flex overflow-x-auto no-scrollbar gap-2 md:grid md:grid-cols-3 md:gap-3">
            {readinessSteps.map((step, index) => (
              <div
                key={step.id}
                className={`min-w-[235px] md:min-w-0 shrink-0 rounded-xl p-2.5 sm:p-3.5 border flex items-start justify-between gap-2.5 transition-colors ${
                  step.done
                    ? 'bg-emerald-50/50 dark:bg-emerald-950/25 border-emerald-200/80 dark:border-emerald-800/60'
                    : 'bg-slate-50/80 dark:bg-[#090E1A]/80 border-slate-200/80 dark:border-slate-800'
                }`}
              >
                <div className="flex items-start gap-2 min-w-0">
                  <div
                    className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full flex items-center justify-center text-[11px] sm:text-xs font-bold font-mono shrink-0 mt-0.5 ${
                      step.done
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {step.done ? <CheckCircle2 className="w-3.5 h-3.5" /> : index + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                      {step.title}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1 sm:line-clamp-none">
                      {step.detail}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={step.onClick}
                  className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 mt-0.5 cursor-pointer"
                >
                  {step.cta} →
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Job Discovery: Split-Pane Reader + Advanced Filters */}
      <section id="job-feed" className="space-y-2.5 sm:space-y-5">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 sm:gap-4">
          <div>
            <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white">
              Việc làm Minh bạch & So sánh AI
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Hiển thị{' '}
              <span className="font-semibold font-mono tabular-nums text-blue-700 dark:text-blue-400">
                {visibleJobs.length}/{filteredJobs.length}
              </span>{' '}
              tin tuyển dụng
              <span className="hidden sm:inline"> · {quickCounts.verified} tin thuộc doanh nghiệp xác thực MST trong danh mục hiện có</span>
            </p>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2">
              <button
                type="button"
                onClick={handleRequestGeolocation}
                disabled={geoLoading}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  userCoords && radiusKm > 0
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white dark:bg-[#0D1424] text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-700 hover:border-emerald-500'
                }`}
              >
                {geoLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Navigation className="w-3 h-3" />}
                {userCoords && radiusKm > 0 ? `Quanh tôi (${radiusKm} km)` : 'Tìm quanh tôi'}
              </button>
              {userCoords && (
                <>
                  <select
                    value={radiusKm}
                    onChange={(e) => setRadiusKm(Number(e.target.value))}
                    aria-label="Mở rộng bán kính tìm kiếm"
                    className="px-2 py-1 rounded-lg text-[11px] font-semibold bg-white dark:bg-[#0D1424] text-slate-700 dark:text-slate-200 border border-emerald-300 dark:border-emerald-700 shrink-0"
                  >
                    <option value={5}>5 km</option>
                    <option value={15}>15 km</option>
                    <option value={30}>30 km</option>
                    <option value={60}>60 km</option>
                    <option value={150}>150 km</option>
                    <option value={0}>Toàn quốc</option>
                  </select>
                  {radiusKm > 0 && (
                    <button
                      type="button"
                      onClick={handleSaveGpsAlert}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Bell className="w-3 h-3" />
                      Lưu cảnh báo GPS
                    </button>
                  )}
                </>
              )}
              {(
                [
                  ['all', `Tất cả (${quickCounts.all})`],
                  ['executive', `Quản lý / TGĐ (${quickCounts.executive})`],
                  ['verified', `Xác thực MST (${quickCounts.verified})`],
                  ['urgent', `Tuyển gấp (${quickCounts.urgent})`],
                  ['expiring_soon', `Sắp hết hạn (${quickCounts.expiring_soon})`],
                  ['remote', `Remote (${quickCounts.remote})`],
                  ['junior', `Fresher / Junior (${quickCounts.junior})`],
                  ['high_salary', `Lương 40Tr+ (${quickCounts.high_salary})`],
                  ['fast_hr', `HR ≥92% (${quickCounts.fast_hr})`],
                ] as const
              )
                .filter(([key]) => key === 'all' || quickCounts[key] > 0)
                .map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setQuickFilter(val)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      quickFilter === val
                        ? 'bg-blue-700 dark:bg-blue-600 text-white border-blue-700 dark:border-blue-600'
                        : 'bg-white dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-500'
                    }`}
                  >
                    {label}
                  </button>
                ))}
            </div>
            {gpsAlertSavedMsg && (
              <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 pt-1">
                {gpsAlertSavedMsg}
              </p>
            )}
            {geoError && (
              <p className="text-[11px] text-amber-600 dark:text-amber-400 pt-1">{geoError}</p>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar sm:flex-wrap">
            {/* Work mode segmented filter */}
            <div className="flex items-center gap-0.5 sm:gap-1 p-0.5 sm:p-1 bg-white dark:bg-[#0D1424] border border-slate-200/80 dark:border-slate-800 rounded-lg sm:rounded-xl shrink-0">
              {(
                [
                  ['all', 'Tất cả'],
                  ['remote', 'Remote'],
                  ['hybrid', 'Hybrid'],
                  ['onsite', 'Văn phòng'],
                ] as const
              ).map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setWorkMode(val)}
                  className={`px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold rounded-md sm:rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    workMode === val
                      ? 'bg-[#090E1A] dark:bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Split-Pane vs Grid switch (Desktop) */}
            <div className="hidden lg:flex items-center gap-1 p-1 bg-white dark:bg-[#0D1424] border border-slate-200/80 dark:border-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setLayoutMode('split')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  layoutMode === 'split'
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                Chia đôi
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('grid')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  layoutMode === 'grid'
                    ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                Lưới
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold rounded-lg sm:rounded-xl border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showAdvanced
                  ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-700 text-blue-800 dark:text-blue-300'
                  : 'bg-white dark:bg-[#0D1424] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-600'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Lọc sâu
            </button>
          </div>
        </div>

        {/* Live Candidate Auto-Matching & Distribution Status Bar */}
        <div className="viecai-card bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-slate-800 rounded-xl sm:rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
            <div className="w-7 h-7 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl bg-blue-50 dark:bg-blue-950/50 border border-blue-200/80 dark:border-blue-800/60 flex items-center justify-center shrink-0 mt-0.5 sm:mt-0">
              <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-700 dark:text-blue-400" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] sm:text-xs font-bold text-slate-900 dark:text-white leading-snug">
                {autoMatchLocal
                  ? `Gợi ý nội bộ: ${distributionSummary.matchedEmployersCount} nhà tuyển dụng (${distributionSummary.matchedJobsCount} gợi ý việc làm). Chưa gửi hồ sơ.`
                  : 'Đang tạm dừng tự động phân bổ hồ sơ đến Nhà tuyển dụng'}
              </div>
              <div className="hidden sm:block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                {userProfile && distributionSummary.topMatchedJobs.length > 0
                  ? `Đề xuất ưu tiên: ${distributionSummary.topMatchedJobs
                      .map((m) => `${m.job.companyName} (${m.score}%)`)
                      .join(' · ')}`
                  : 'Cập nhật kỹ năng trên CV AI để tăng độ chính xác khi hệ thống tự động phân bổ đến HR.'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={async () => {
                const next = !autoMatchLocal;
                setAutoMatchLocal(next);
                if (userProfile && onToggleAutoMatch) {
                  await onToggleAutoMatch(next);
                }
              }}
              className={`px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                autoMatchLocal
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {autoMatchLocal ? 'Đang bật tự phân bổ' : 'Bật lại phân bổ AI'}
            </button>
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-semibold rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Command className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              Tìm đa năng
            </button>
          </div>
        </div>

        {/* 1-Click Quick-Filter Bar (Single-row horizontal swipe on mobile) */}
        <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar sm:flex-wrap text-[11px] sm:text-xs pb-0.5">
          <button
            type="button"
            onClick={resetFilters}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg border font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              !hasActiveFilters
                ? 'bg-[#090E1A] dark:bg-blue-600 text-white border-[#090E1A] dark:border-blue-600'
                : 'bg-white dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-600'
            }`}
          >
            Tất cả ({activeJobs.length})
          </button>
          <button
            type="button"
            onClick={() => setOnlyUrgent((v) => !v)}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg border font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              onlyUrgent
                ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-400 dark:border-amber-600'
                : 'bg-white dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-amber-500'
            }`}
          >
            Tuyển gấp
          </button>
          <button
            type="button"
            onClick={() => setMinSalary((v) => (v >= 40 ? 0 : 40))}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg border font-semibold font-mono tabular-nums whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              minSalary >= 40
                ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300 border-blue-600'
                : 'bg-white dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-blue-600'
            }`}
          >
            Lương ≥ 40Tr
          </button>
          <button
            type="button"
            onClick={() => setOnlyHighResponse((v) => !v)}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg border font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              onlyHighResponse
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-500'
                : 'bg-white dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-emerald-600'
            }`}
          >
            HR ≥ 90%
          </button>
          <button
            type="button"
            onClick={() => {
              setOnlyApplied(false);
              setOnlySaved((v) => !v);
            }}
            className={`inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg border font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              onlySaved
                ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-400 dark:border-amber-600'
                : 'bg-white dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-amber-500'
            }`}
          >
            <Bookmark className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${onlySaved || savedJobIds.length > 0 ? 'fill-amber-500 text-amber-500' : ''}`} />
            Yêu thích (<span className="font-mono tabular-nums">{savedJobIds.length}</span>)
          </button>
          <button
            type="button"
            onClick={() => {
              setOnlySaved(false);
              setOnlyApplied((v) => !v);
            }}
            className={`px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg border font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              onlyApplied
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-500'
                : 'bg-white dark:bg-[#0D1424] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-emerald-600'
            }`}
          >
            Đã nộp (<span className="font-mono tabular-nums">{appliedJobIds.size}</span>)
          </button>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="px-2 py-1 text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white font-semibold underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Xóa lọc
            </button>
          )}
        </div>

        {/* Expandable Advanced Filter Bar */}
        {showAdvanced && (
          <div className="viecai-card bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Ngành nghề</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100"
              >
                {JOB_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Cấp bậc</label>
              <select
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100"
              >
                {JOB_LEVELS.map((l) => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Lương tối thiểu:{' '}
                <span className="font-mono tabular-nums text-blue-700 dark:text-blue-400">
                  {minSalary > 0 ? `${minSalary} triệu` : 'Mọi mức lương'}
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={70}
                step={5}
                value={minSalary}
                onChange={(e) => setMinSalary(Number(e.target.value))}
                className="w-full accent-blue-700 mt-2"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'newest' | 'salary' | 'ai' | 'response')}
                  className="flex-1 px-3 py-2 text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100"
                >
                  <option value="newest">Nổi bật nhất</option>
                  <option value="salary">Lương cao nhất</option>
                  <option value="response">HR phản hồi nhanh nhất</option>
                  <option value="ai">Tương thích AI cao nhất</option>
                </select>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl whitespace-nowrap cursor-pointer"
                >
                  Đặt lại
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700 dark:text-slate-300">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyUrgent}
                    onChange={(e) => setOnlyUrgent(e.target.checked)}
                    className="accent-blue-700"
                  />
                  Tuyển gấp
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onlyHighResponse}
                    onChange={(e) => setOnlyHighResponse(e.target.checked)}
                    className="accent-blue-700"
                  />
                  HR phản hồi ≥ 90%
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Job List / Split-Pane Reader */}
        {filteredJobs.length === 0 ? (
          <div className="viecai-card bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
            <Briefcase className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="text-base font-bold text-slate-950 dark:text-white">
              Không tìm thấy công việc phù hợp với bộ lọc
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Hãy mở rộng mức lương, khu vực hoặc xóa bớt từ khóa tìm kiếm để xem thêm cơ hội mới.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="px-4 py-2 bg-blue-700 text-white text-sm font-semibold rounded-xl hover:bg-blue-800 cursor-pointer"
            >
              Xóa toàn bộ bộ lọc
            </button>
            {hasMoreServerJobs && onLoadMoreServerJobs && (
              <button type="button" onClick={onLoadMoreServerJobs} disabled={loadingMoreServerJobs}
                className="block mx-auto px-4 py-2 border rounded-lg text-xs font-semibold disabled:opacity-60">
                {loadingMoreServerJobs ? 'Đang tải…' : 'Tải thêm tin chính thức từ máy chủ'}
              </button>
            )}
          </div>
        ) : layoutMode === 'split' ? (
          /* SPLIT-PANE WORKSPACE */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-5 items-start">
            {/* Left Scrollable Zero-BS Job Cards */}
            <div className="lg:col-span-5 space-y-2 sm:space-y-3 lg:max-h-[820px] lg:overflow-y-auto lg:pr-1">
              {visibleJobs.map((job) => {
                const rec = aiRecs[job.id];
                const isSelected = selectedJob?.id === job.id;
                const isApplied = appliedJobIds.has(job.id);
                const isCompared = compareIds.includes(job.id);
                const meta = getJobTransparency(job, demoCatalog);

                return (
                  <article
                    key={job.id}
                    onClick={() => selectJobForReading(job, window.innerWidth < 1024)}
                    className={`viecai-card rounded-xl sm:rounded-2xl p-3 sm:p-5 border transition-all duration-150 cursor-pointer space-y-2 sm:space-y-3 ${
                      isSelected
                        ? 'bg-blue-50/45 dark:bg-blue-950/30 border-blue-700 dark:border-blue-500 ring-1 ring-blue-600/20'
                        : 'bg-white dark:bg-[#0D1424] border-slate-200/90 dark:border-slate-800 hover:border-blue-600/50 hover:-translate-y-0.5'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mb-0.5">
                          <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                            {job.companyName}
                          </span>
                          {job.isUrgent && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-amber-600 dark:text-amber-400">Tuyển gấp</span>
                            </>
                          )}
                          {isApplied && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-emerald-700 dark:text-emerald-400">Đã nộp</span>
                            </>
                          )}
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white leading-snug">
                          {job.title}
                        </h3>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs sm:text-sm font-extrabold font-mono tabular-nums text-blue-700 dark:text-blue-400 whitespace-nowrap">
                          {job.salaryMin}–{job.salaryMax} Tr
                        </div>
                        <div className="text-[10px] sm:text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          ≈ {meta.estNetLabel}
                        </div>
                      </div>
                    </div>

                    {/* Clean Unboxed Metadata */}
                    <div className="flex flex-wrap items-center gap-x-1.5 sm:gap-x-2 gap-y-0.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                      <span>{job.location}</span>
                      {userCoords && typeof job.lat === 'number' && typeof job.lng === 'number' && job.workMode !== 'remote' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                            ~{calcDistanceKm(userCoords.lat, userCoords.lng, job.lat, job.lng).toFixed(1)} km
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span>{WORK_MODE_LABELS[job.workMode]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.level}</span>
                      {(() => {
                        const dl = getJobDeadlineInfo(job.deadline);
                        return (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`inline-flex items-center gap-1 font-medium ${
                                dl.status === 'expired'
                                  ? 'text-red-600 dark:text-red-400'
                                  : dl.status === 'urgent'
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              <Calendar className="w-3 h-3 shrink-0" />
                              {dl.shortLabel}
                            </span>
                          </>
                        );
                      })()}
                      {REAL_JOB_SOURCES[job.id] && (
                        <>
                          <span aria-hidden="true">·</span>
                          <a
                            href={REAL_JOB_SOURCES[job.id].url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-0.5 font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            Careers
                            <ArrowUpRight className="w-2.5 h-2.5" />
                          </a>
                        </>
                      )}
                    </div>

                    {/* Transparency & Anti-Ghosting Footer */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 pt-2 sm:pt-2.5 border-t border-slate-100 dark:border-slate-800/90 text-[11px]">
                      <div className="flex flex-wrap items-center gap-x-1.5 sm:gap-x-2 text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                        <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                          <Clock className="w-3 h-3" />
                          {meta.responseRate === null ? "HR: chưa có số liệu" : `HR ${meta.responseRate}% (mẫu)`}
                        </span>
                        <span aria-hidden="true" className="hidden sm:inline">·</span>
                        <span className="hidden sm:inline">{meta.marketDelta === null ? "Chưa có so sánh thị trường" : `${meta.marketDelta}% (mẫu)`}</span>
                        {rec && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-bold text-blue-700 dark:text-blue-400">AI {rec.matchScore}%</span>
                          </>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => toggleSaveJob(job.id, e)}
                          title={savedJobIds.includes(job.id) ? 'Bỏ lưu tin' : 'Lưu tin việc làm'}
                          aria-label={savedJobIds.includes(job.id) ? 'Bỏ lưu tin' : 'Lưu tin việc làm'}
                          className={`inline-flex items-center justify-center p-1.5 rounded-lg border transition-colors cursor-pointer ${
                            savedJobIds.includes(job.id)
                              ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 border-amber-300 dark:border-amber-700'
                              : 'bg-white dark:bg-[#090E1A] text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700 hover:border-amber-500 hover:text-amber-600'
                          }`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${savedJobIds.includes(job.id) ? 'fill-amber-500 text-amber-500' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => toggleCompareJob(job.id, e)}
                          className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                            isCompared
                              ? 'bg-[#090E1A] dark:bg-blue-600 text-white border-[#090E1A] dark:border-blue-600'
                              : 'bg-white dark:bg-[#090E1A] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-600'
                          }`}
                        >
                          <Scale className="w-3 h-3" />
                          {isCompared ? 'Đã chọn' : 'So sánh'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
              {filteredJobs.length > visibleCount && (
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 24)}
                    className="flex-1 py-2.5 px-3 bg-white dark:bg-[#0D1424] border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                  >
                    Xem thêm {Math.min(24, filteredJobs.length - visibleCount)} việc ({visibleJobs.length}/{filteredJobs.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleCount(filteredJobs.length)}
                    className="py-2.5 px-3 bg-[#090E1A] dark:bg-blue-600 text-white rounded-xl text-xs font-semibold cursor-pointer hover:opacity-90 whitespace-nowrap"
                  >
                    Tất cả
                  </button>
                </div>
              )}
              {hasMoreServerJobs && onLoadMoreServerJobs && (
                <button
                  type="button"
                  onClick={onLoadMoreServerJobs}
                  disabled={loadingMoreServerJobs}
                  className="w-full py-2.5 px-4 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-xl text-xs font-bold hover:bg-emerald-100 cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {loadingMoreServerJobs && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Tải thêm tin mới từ máy chủ
                </button>
              )}
            </div>

            {/* Right Sticky Full JD Reader (Desktop) */}
            <div className="viecai-card hidden lg:block lg:col-span-7 bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-slate-800 rounded-3xl p-7 sticky top-20 max-h-[820px] overflow-y-auto">
              {selectedJob ? (
                renderJobReaderPanel(selectedJob, false)
              ) : (
                <div className="py-16 text-center text-sm text-slate-500">
                  Chọn một công việc ở cột trái để đọc chi tiết JD và tối ưu CV bằng AI.
                </div>
              )}
            </div>
          </div>
        ) : (
          /* GRID MODE (2-Column Cards) */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {visibleJobs.map((job) => {
              const rec = aiRecs[job.id];
              const isApplied = appliedJobIds.has(job.id);
              const isCompared = compareIds.includes(job.id);
              const meta = getJobTransparency(job, demoCatalog);
              return (
                <article
                  key={job.id}
                  className="viecai-card bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-slate-800 hover:border-blue-600/60 hover:-translate-y-0.5 rounded-2xl p-6 flex flex-col justify-between gap-4 transition-all duration-150"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1">
                          <button
                            type="button"
                            onClick={() => onInspectCompany(job.companyId)}
                            className="font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 truncate cursor-pointer"
                          >
                            {job.companyName}
                          </button>
                          {job.isUrgent && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-amber-600 dark:text-amber-400">Tuyển gấp</span>
                            </>
                          )}
                        </div>
                        <h3 className="text-lg font-bold text-slate-950 dark:text-white leading-snug">
                          <button
                            type="button"
                            onClick={() => selectJobForReading(job, true)}
                            className="text-left hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
                          >
                            {job.title}
                          </button>
                        </h3>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-extrabold font-mono tabular-nums text-blue-700 dark:text-blue-400 whitespace-nowrap">
                          {job.salaryMin}–{job.salaryMax} Tr
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          ≈ {meta.estNetLabel}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                      <span>{job.location}</span>
                      <span aria-hidden="true">·</span>
                      <span>{WORK_MODE_LABELS[job.workMode]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                        {meta.responseRate === null ? "HR: chưa có số liệu" : `HR ${meta.responseRate}% (mẫu)`}
                      </span>
                      {(() => {
                        const dl = getJobDeadlineInfo(job.deadline);
                        return (
                          <>
                            <span aria-hidden="true">·</span>
                            <span
                              className={`inline-flex items-center gap-1 font-medium ${
                                dl.status === 'expired'
                                  ? 'text-red-600 dark:text-red-400'
                                  : dl.status === 'urgent'
                                    ? 'text-amber-600 dark:text-amber-400'
                                    : 'text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              <Calendar className="w-3 h-3 shrink-0" />
                              {dl.shortLabel}
                            </span>
                          </>
                        );
                      })()}
                      {REAL_JOB_SOURCES[job.id] && (
                        <>
                          <span aria-hidden="true">·</span>
                          <a
                            href={REAL_JOB_SOURCES[job.id].url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-0.5 font-semibold text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            Trang tuyển dụng
                            <ArrowUpRight className="w-3 h-3" />
                          </a>
                        </>
                      )}
                      {rec && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-blue-700 dark:text-blue-400">AI {rec.matchScore}%</span>
                        </>
                      )}
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed">
                      {job.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => toggleSaveJob(job.id, e)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                          savedJobIds.includes(job.id)
                            ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                            : 'text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-500'
                        }`}
                      >
                        <Bookmark className={`w-3.5 h-3.5 ${savedJobIds.includes(job.id) ? 'fill-amber-500 text-amber-500' : ''}`} />
                        {savedJobIds.includes(job.id) ? 'Đã lưu' : 'Lưu'}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => toggleCompareJob(job.id, e)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                          isCompared
                            ? 'bg-[#090E1A] dark:bg-blue-600 text-white border-[#090E1A] dark:border-blue-600'
                            : 'text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-600'
                        }`}
                      >
                        <Scale className="w-3.5 h-3.5" />
                        {isCompared ? 'Đang so sánh' : 'So sánh'}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectJobForReading(job, true)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-xl cursor-pointer ${
                        isApplied
                          ? 'bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                          : 'bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white'
                      }`}
                    >
                      {isApplied ? 'Đã ứng tuyển' : 'Xem & May đo CV'}
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
            {filteredJobs.length > visibleCount && (
              <div className="md:col-span-2 flex items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 24)}
                  className="px-6 py-2.5 bg-white dark:bg-[#0D1424] border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                >
                  Xem thêm {Math.min(24, filteredJobs.length - visibleCount)} việc làm ({visibleJobs.length}/{filteredJobs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setVisibleCount(filteredJobs.length)}
                  className="px-5 py-2.5 bg-[#090E1A] dark:bg-blue-600 text-white rounded-xl text-xs font-semibold cursor-pointer hover:opacity-90"
                >
                  Hiển thị tất cả {filteredJobs.length} tin
                </button>
              </div>
            )}
            {hasMoreServerJobs && onLoadMoreServerJobs && (
              <div className="md:col-span-2 flex justify-center pt-1">
                <button
                  type="button"
                  onClick={onLoadMoreServerJobs}
                  disabled={loadingMoreServerJobs}
                  className="px-6 py-2.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 rounded-xl text-xs font-bold hover:bg-emerald-100 cursor-pointer disabled:opacity-60 inline-flex items-center gap-2"
                >
                  {loadingMoreServerJobs && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Tải thêm tin mới từ máy chủ
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* ViecAi.asia Verified Pro Employers Teaser */}
      <section className="space-y-3 sm:space-y-5 pt-3 sm:pt-6 border-t border-slate-200/80 dark:border-slate-800">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 sm:gap-3">
          <div>
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Doanh nghiệp trong danh mục
            </p>
            <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight text-slate-950 dark:text-white mt-0.5">
              Khám phá nhà tuyển dụng
            </h2>
            <p className="hidden sm:block text-sm text-slate-600 dark:text-slate-400 mt-0.5">
              Xem hồ sơ và tin đăng của doanh nghiệp; trạng thái xác minh được hiển thị riêng.
            </p>
          </div>
          {companies[0] && (
            <button
              type="button"
              onClick={() => onInspectCompany(companies[0].id)}
              className="inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 hover:border-blue-600 text-xs font-bold text-slate-900 dark:text-white rounded-xl transition-colors w-fit cursor-pointer"
            >
              Xem tất cả {companies.length} doanh nghiệp
              <ArrowUpRight className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            </button>
          )}
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
          {companies.slice(0, 8).map((comp) => (
            <button
              key={comp.id}
              type="button"
              onClick={() => onInspectCompany(comp.id)}
              className="viecai-card group text-left bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-slate-800 hover:border-blue-600/60 hover:-translate-y-0.5 rounded-xl sm:rounded-2xl overflow-hidden transition-all duration-200 cursor-pointer"
            >
              <CompanyVisualCover
                company={comp}
                className="aspect-[16/10]"
                showBrandOverlay
              >
                {comp.taxVerified === true && (
                  <span className="absolute top-2 left-2 px-1.5 py-0.5 rounded bg-[#090E1A]/85 text-amber-400 text-[9px] sm:text-[10px] font-bold tracking-wider border border-amber-400/30">
                    PRO
                  </span>
                )}
                <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold font-mono tabular-nums text-white drop-shadow-sm">
                  <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-amber-400 text-amber-400" />
                  {comp.rating > 0 ? comp.rating.toFixed(1) : "Chưa có đánh giá"}
                </span>
              </CompanyVisualCover>
              <div className="p-2.5 sm:p-4 space-y-1 sm:space-y-1.5">
                <div className="text-sm font-bold text-slate-950 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors truncate">
                  {comp.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{comp.industry}</div>
                <div className="flex items-center justify-between pt-2 text-xs text-slate-600 dark:text-slate-300 font-mono tabular-nums border-t border-slate-100 dark:border-slate-800/80">
                  <span className="font-bold text-blue-700 dark:text-blue-400">{activeJobs.filter(j => j.companyId === comp.id).length} tin trong danh mục</span>
                  <span className="text-emerald-700 dark:text-emerald-400 font-semibold">{comp.taxVerified === true ? "MST đã xác thực" : "Chưa xác thực MST"}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Floating Side-by-Side Comparison Bar */}
      {comparedJobs.length > 0 && (
        <div className="fixed bottom-16 md:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-2xl bg-[#090E1A] text-white border border-blue-500/40 rounded-2xl shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs space-y-0.5">
            <div className="font-bold text-amber-400 inline-flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5" />
              Đang chọn so sánh {comparedJobs.length}/3 công việc
            </div>
            <div className="text-slate-300 truncate max-w-md">
              {comparedJobs.map((j) => j.title).join(' · ')}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="px-2.5 py-1.5 text-xs text-slate-300 hover:text-white cursor-pointer"
            >
              Xóa chọn
            </button>
            <button
              type="button"
              disabled={comparedJobs.length < 2}
              onClick={() => setCompareOpen(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-xs font-semibold rounded-xl whitespace-nowrap cursor-pointer"
            >
              So sánh chi tiết ({comparedJobs.length})
            </button>
          </div>
        </div>
      )}

      {/* Side-by-Side Job Comparator Modal */}
      {compareOpen && comparedJobs.length >= 2 && (
        <div
          className="fixed inset-0 z-50 bg-[#050811]/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setCompareOpen(false)}
        >
          <div
            className="w-full max-w-5xl bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-950 dark:text-white">
                  So sánh Trực quan {comparedJobs.length} Công việc Cạnh nhau
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Đối chiếu lương thực nhận (Net), tốc độ phản hồi HR, phúc lợi và độ khớp kỹ năng trước khi chọn nộp
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-auto p-6">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 pr-4 font-semibold text-slate-500 dark:text-slate-400 w-40">Tiêu chí</th>
                    {comparedJobs.map((job) => (
                      <th key={job.id} className="py-3 px-4 align-top">
                        <div className="text-sm font-bold text-slate-950 dark:text-white">{job.title}</div>
                        <div className="text-xs font-semibold text-blue-700 dark:text-blue-400 mt-0.5">
                          {job.companyName}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-700 dark:text-slate-300">Lương Gross</td>
                    {comparedJobs.map((job) => (
                      <td key={job.id} className="py-3 px-4 font-mono tabular-nums font-bold text-blue-700 dark:text-blue-400">
                        {job.salaryLabel}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-700 dark:text-slate-300">Ước tính thực nhận (Net)</td>
                    {comparedJobs.map((job) => (
                      <td key={job.id} className="py-3 px-4 font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                        {getJobTransparency(job, demoCatalog).estNetLabel}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-700 dark:text-slate-300">So với mặt bằng thị trường</td>
                    {comparedJobs.map((job) => {
                      const d = getJobTransparency(job, demoCatalog).marketDelta;
                      return (
                        <td key={job.id} className="py-3 px-4 font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {d === null ? "Chưa có số liệu" : `${d}% (mẫu)`}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-700 dark:text-slate-300">HR phản hồi (Anti-Ghosting)</td>
                    {comparedJobs.map((job) => {
                      const m = getJobTransparency(job, demoCatalog);
                      return (
                        <td key={job.id} className="py-3 px-4 font-mono tabular-nums text-slate-800 dark:text-slate-200">
                          {m.responseRate === null ? "Chưa có số liệu" : `${m.responseRate}% (mẫu)`}
                        </td>
                      );
                    })}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-700 dark:text-slate-300">Hình thức & Địa điểm</td>
                    {comparedJobs.map((job) => (
                      <td key={job.id} className="py-3 px-4 text-slate-700 dark:text-slate-300">
                        {WORK_MODE_LABELS[job.workMode]} · {job.district || job.location}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-700 dark:text-slate-300">Kỹ năng yêu cầu</td>
                    {comparedJobs.map((job) => (
                      <td key={job.id} className="py-3 px-4 text-slate-600 dark:text-slate-300 leading-relaxed">
                        {job.skills.join(' · ')}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-700 dark:text-slate-300">Phúc lợi nổi bật</td>
                    {comparedJobs.map((job) => (
                      <td key={job.id} className="py-3 px-4 text-slate-600 dark:text-slate-300 align-top">
                        <ul className="list-disc pl-4 space-y-1">
                          {job.benefits.slice(0, 3).map((b, idx) => (
                            <li key={idx}>{b}</li>
                          ))}
                        </ul>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 font-semibold text-slate-700 dark:text-slate-300">Hành động</td>
                    {comparedJobs.map((job) => (
                      <td key={job.id} className="py-3 px-4">
                        <button
                          type="button"
                          onClick={() => {
                            setCompareOpen(false);
                            selectJobForReading(job, window.innerWidth < 1024);
                          }}
                          className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-xl cursor-pointer"
                        >
                          Chọn & Ứng tuyển
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Mobile / Grid Mode Detail Modal */}
      {mobileDetailOpen && selectedJob && (
        <div
          className="fixed inset-0 z-50 bg-[#050811]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setMobileDetailOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-4 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            {renderJobReaderPanel(selectedJob, true)}
          </div>
        </div>
      )}

      {/* Swipe-to-Apply Mobile Deck Modal */}
      <JobSwipeDeckModal
        demoCatalog={demoCatalog}
        open={swipeOpen}
        jobs={filteredJobs.length > 0 ? filteredJobs : jobs}
        userProfile={userProfile}
        userCVs={userCVs}
        appliedJobIds={appliedJobIds}
        savedJobIds={savedJobIds}
        onClose={() => setSwipeOpen(false)}
        onRequireAuth={onRequireAuth}
        onToggleSave={toggleSaveJob}
        onQuickApply={async ({ job, ...rest }) => {
          await onApplyJob(job, rest);
        }}
        onOpenJobDetail={(job) => {
          setSwipeOpen(false);
          selectJobForReading(job, window.innerWidth < 1024);
        }}
      />

      {/* AI Skill-Gap 14-Day Roadmap & Mini-Quiz Modal */}
      <SkillGapRoadmapModal
        open={Boolean(roadmapJob)}
        job={roadmapJob}
        userProfile={userProfile}
        userCVs={userCVs}
        onClose={() => setRoadmapJob(null)}
        onRequireAuth={onRequireAuth}
        onSaveAssessment={onSaveAssessment}
      />
    </div>
  );
};
