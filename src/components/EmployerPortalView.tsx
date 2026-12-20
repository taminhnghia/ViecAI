import React, { useEffect, useMemo, useState } from 'react';
import {
  PlusCircle,
  Sparkles,
  Loader2,
  CheckCircle2,
  CreditCard,
  QrCode,
  MessageSquare,
  Users,
  Briefcase,
  SlidersHorizontal,
  KanbanSquare,
  List,
  CalendarClock,
  Lock,
  Unlock,
  Video,
  ShieldCheck,
  Search,
  X,
  Clock,
  Copy,
  Check,
  AlertTriangle,
  Download,
  Scale,
  FileCheck2,
  ClipboardCheck,
  Send,
  Star,
  Heart,
  Zap,
  Package,
  UserCheck,
  Ticket,
  ExternalLink,
} from 'lucide-react';
import {
  ApplicationRecord,
  InterviewSchedule,
  Job,
  PaymentRecord,
  TalentProfile,
  TalentUnlockRecord,
  UserProfile,
  VideoScreeningSet,
} from '../types';
import {
  JOB_CATEGORIES,
  JOB_LEVELS,
  RECRUITMENT_PACKAGES,
  TALENT_POOL_PROFILES,
  VIETNAM_LOCATIONS,
} from '../data/seedData';
import {
  generateJobDescriptionWithAI,
  headhuntTalentSearch,
  HeadhuntSearchResult,
  HRCopilotScreenResult,
  runHRCopilotScreen,
} from '../services/aiService';
import { SafeImage } from './SafeImage';
import {
  addDaysFormatted,
  fromIsoDateInput,
  getJobDeadlineInfo,
  toIsoDateInput,
} from '../utils/jobDeadline';
import {
  buildGoogleCalendarUrl,
  downloadInterviewIcs,
  generateSmartInterviewSlots,
} from '../utils/calendarIcs';
import {
  CandidateCompareModal,
  CandidateScorecard,
  getAverageScorecard,
  InterviewScorecardModal,
  OfferLetterModal,
  QuickTemplatesModal,
} from './EmployerATSToolsModals';
import {
  computeAutoMatchedCandidates,
  evaluateEmployerPackage,
  MAX_GRACE_EXTENSIONS,
} from '../utils/employerPackages';
import {
  evaluateVoucherCode,
  incrementVoucherUsage,
} from '../utils/promoVouchers';
import { VatInvoiceModal } from './VatInvoiceModal';

interface EmployerPortalViewProps {
  userProfile: UserProfile | null;
  isAdmin?: boolean;
  allPublicJobs?: Job[];
  employerJobs: Job[];
  employerApplications: ApplicationRecord[];
  payments: PaymentRecord[];
  talentUnlocks: TalentUnlockRecord[];
  interviewSchedules: InterviewSchedule[];
  videoScreenings: VideoScreeningSet[];
  initialSection?: 'applicants' | 'headhunt' | 'video-screen' | 'post' | 'billing';
  onSectionChange?: (section: 'applicants' | 'headhunt' | 'video-screen' | 'post' | 'billing') => void;
  onRequireAuth: () => void;
  onRequestEmployerApproval?: () => Promise<void>;
  onPostJob: (jobData: Omit<Job, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onUpdateApplicationStatus: (
    app: ApplicationRecord,
    status: ApplicationRecord['status']
  ) => Promise<void>;
  onStartChatFromApplication: (app: ApplicationRecord) => Promise<void>;
  onCheckoutPackage: (payload: {
    packageId: string;
    packageName: string;
    amountVnd: number;
    method: PaymentRecord['method'];
  }) => Promise<PaymentRecord>;
  onUnlockTalent: (talent: TalentProfile) => Promise<void>;
  onScheduleInterview: (payload: {
    app: ApplicationRecord;
    scheduledAt: string;
    mode: 'online_meet' | 'onsite';
    meetingLinkOrAddress: string;
    notes: string;
  }) => Promise<void>;
  onCreateVideoScreening: (payload: {
    jobId: string;
    jobTitle: string;
    companyName: string;
    questions: string[];
    timeLimitSeconds: number;
  }) => Promise<void>;
  onSubmitTaxVerification: (payload: {
    companyName: string;
    taxCode: string;
    businessLicense: string;
    industry: string;
    location: string;
  }) => Promise<void>;
  onExtendJobDeadline?: (job: Job, nextDeadline: string) => Promise<void>;
}

const APP_STATUS_LABELS: Record<ApplicationRecord['status'], string> = {
  pending: 'Mới nộp',
  reviewing: 'Đang xem xét',
  interview: 'Mời phỏng vấn',
  offered: 'Đã gửi Offer',
  rejected: 'Từ chối',
};

export const EmployerPortalView: React.FC<EmployerPortalViewProps> = ({
  userProfile,
  isAdmin = false,
  allPublicJobs = [],
  employerJobs,
  employerApplications,
  payments,
  talentUnlocks,
  interviewSchedules,
  videoScreenings,
  initialSection,
  onSectionChange,
  onRequireAuth,
  onRequestEmployerApproval,
  onPostJob,
  onUpdateApplicationStatus,
  onStartChatFromApplication,
  onCheckoutPackage,
  onUnlockTalent,
  onScheduleInterview,
  onCreateVideoScreening,
  onSubmitTaxVerification,
  onExtendJobDeadline,
}) => {
  const [section, setSectionState] = useState<
    'applicants' | 'headhunt' | 'video-screen' | 'post' | 'billing'
  >(initialSection || 'applicants');

  useEffect(() => {
    if (initialSection) {
      setSectionState(initialSection);
    }
  }, [initialSection]);

  const setSection = (next: 'applicants' | 'headhunt' | 'video-screen' | 'post' | 'billing') => {
    setSectionState(next);
    onSectionChange?.(next);
  };
  const [atsMode, setAtsMode] = useState<'list' | 'kanban'>('list');

  // AI Candidate Screening Filters + Favorites/Shortlist
  const [minAiScore, setMinAiScore] = useState(0);
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationRecord['status']>('all');
  const [candidateSearch, setCandidateSearch] = useState('');
  const [onlyFavoriteApps, setOnlyFavoriteApps] = useState(false);
  const [onlyFavoriteTalents, setOnlyFavoriteTalents] = useState(false);
  const [requestingApproval, setRequestingApproval] = useState(false);
  const [approvalRequestedMsg, setApprovalRequestedMsg] = useState<string | null>(null);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('viecai-employer-favorites');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  const toggleFavoriteId = (id: string) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev];
      try {
        localStorage.setItem('viecai-employer-favorites', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  // Interview Scheduler Modal State
  const [schedulingApp, setSchedulingApp] = useState<ApplicationRecord | null>(null);
  const [schDateTime, setSchDateTime] = useState('14:00 Thứ Năm, 24/12/2026');
  const [schMode, setSchMode] = useState<'online_meet' | 'onsite'>('online_meet');
  const [schLocation, setSchLocation] = useState('https://meet.google.com/viecai-interview');
  const [schNotes, setSchNotes] = useState('Chuẩn bị chia sẻ dự án tâm đắc nhất trong 15 phút đầu.');
  const [savingSch, setSavingSch] = useState(false);

  // HR Copilot Explainable AI Screening Modal State
  const [copilotApp, setCopilotApp] = useState<ApplicationRecord | null>(null);
  const [copilotLoading, setCopilotLoading] = useState(false);
  const [copilotResult, setCopilotResult] = useState<HRCopilotScreenResult | null>(null);
  const [copilotError, setCopilotError] = useState<string | null>(null);
  const [copiedRejection, setCopiedRejection] = useState(false);

  // Offer Letter AI, Candidate Comparison Matrix, Interview Scorecard & Quick Templates
  const [offerModal, setOfferModal] = useState<{ open: boolean; app: ApplicationRecord | null }>({
    open: false,
    app: null,
  });
  const [compareAppIds, setCompareAppIds] = useState<string[]>([]);
  const [compareModalOpen, setCompareModalOpen] = useState(false);
  const [scorecardApp, setScorecardApp] = useState<ApplicationRecord | null>(null);
  const [templateApp, setTemplateApp] = useState<ApplicationRecord | null>(null);
  const [scorecards, setScorecards] = useState<Record<string, CandidateScorecard>>(() => {
    try {
      const raw = localStorage.getItem('viecai-ats-scorecards');
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  });

  const handleSaveScorecard = (appId: string, data: CandidateScorecard) => {
    setScorecards((prev) => {
      const next = { ...prev, [appId]: data };
      try {
        localStorage.setItem('viecai-ats-scorecards', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const toggleCompareCandidate = (appId: string) => {
    setCompareAppIds((prev) => {
      if (prev.includes(appId)) return prev.filter((id) => id !== appId);
      if (prev.length >= 3) return [...prev.slice(1), appId];
      return [...prev, appId];
    });
  };

  // Headhunt AI State
  const [headhuntQuery, setHeadhuntQuery] = useState('');
  const [headhunting, setHeadhunting] = useState(false);
  const [headhuntResult, setHeadhuntResult] = useState<HeadhuntSearchResult | null>(null);
  const [headhuntError, setHeadhuntError] = useState<string | null>(null);
  const [unlockingId, setUnlockingId] = useState<string | null>(null);

  // Async Video Screening State
  const [vsJobTitle, setVsJobTitle] = useState(employerJobs[0]?.title || 'Senior Frontend Engineer');
  const [vsQ1, setVsQ1] = useState('Hãy giới thiệu ngắn gọn dự án có tác động lớn nhất bạn từng trực tiếp thực hiện?');
  const [vsQ2, setVsQ2] = useState('Khi gặp yêu cầu gấp nhưng nguồn lực giới hạn, bạn ưu tiên và thương lượng như thế nào?');
  const [vsQ3, setVsQ3] = useState('Điều gì khiến bạn quan tâm đến vị trí và văn hóa doanh nghiệp của chúng tôi?');
  const [vsTimeLimit, setVsTimeLimit] = useState(120);
  const [savingVs, setSavingVs] = useState(false);

  // Post Job Form
  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState(userProfile?.companyName || 'Công ty Công nghệ Việt Nam');
  const [category, setCategory] = useState('Công nghệ thông tin');
  const [location, setLocation] = useState('TP. Hồ Chí Minh');
  const [workMode, setWorkMode] = useState<Job['workMode']>('hybrid');
  const [level, setLevel] = useState('Senior');
  const [salaryMin, setSalaryMin] = useState(30);
  const [salaryMax, setSalaryMax] = useState(50);
  const [isUrgent, setIsUrgent] = useState(true);
  const [deadline, setDeadline] = useState('30/03/2027');
  const [description, setDescription] = useState('');
  const [requirementsText, setRequirementsText] = useState('');
  const [benefitsText, setBenefitsText] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [generatingJD, setGeneratingJD] = useState(false);
  const [posting, setPosting] = useState(false);
  const [postMessage, setPostMessage] = useState<string | null>(null);
  const [postError, setPostError] = useState<string | null>(null);

  // Enterprise Tax Code (MST) Verification State
  const [taxCode, setTaxCode] = useState('');
  const [businessLicense, setBusinessLicense] = useState('');
  const [submittingTax, setSubmittingTax] = useState(false);
  const [taxMsg, setTaxMsg] = useState<string | null>(null);

  // Payment Checkout State
  const [selectedPkgId, setSelectedPkgId] = useState(RECRUITMENT_PACKAGES[1].id);
  const [paymentMethod, setPaymentMethod] = useState<PaymentRecord['method']>('vietqr');
  const [processingPay, setProcessingPay] = useState(false);
  const [latestReceipt, setLatestReceipt] = useState<PaymentRecord | null>(null);

  const unlockedSet = useMemo(
    () => new Set(talentUnlocks.map((u) => u.talentId)),
    [talentUnlocks]
  );

  const filteredApps = useMemo(() => {
    const q = candidateSearch.trim().toLowerCase();
    return employerApplications
      .filter((a) => {
        if (a.aiMatchScore < minAiScore) return false;
        if (statusFilter !== 'all' && a.status !== statusFilter) return false;
        if (onlyFavoriteApps && !favoriteIds.includes(a.id)) return false;
        if (q) {
          const hay = `${a.candidateName} ${a.jobTitle} ${(a.candidateSkills || []).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.aiMatchScore - a.aiMatchScore);
  }, [employerApplications, minAiScore, statusFilter, onlyFavoriteApps, favoriteIds, candidateSearch]);

  const activeJobsCount = useMemo(
    () => employerJobs.filter((j) => j.status === 'active').length,
    [employerJobs]
  );
  const pkgSnapshot = useMemo(
    () => evaluateEmployerPackage(userProfile, activeJobsCount, isAdmin),
    [userProfile, activeJobsCount, isAdmin]
  );
  const autoMatchedCandidates = useMemo(() => {
    const basisJobs = employerJobs.length > 0 ? employerJobs : allPublicJobs.slice(0, 4);
    return computeAutoMatchedCandidates(basisJobs, TALENT_POOL_PROFILES);
  }, [employerJobs, allPublicJobs]);

  const favoriteAppsCount = useMemo(
    () => employerApplications.filter((a) => favoriteIds.includes(a.id)).length,
    [employerApplications, favoriteIds]
  );
  const favoriteTalentsCount = useMemo(
    () => TALENT_POOL_PROFILES.filter((t) => favoriteIds.includes(t.id)).length,
    [favoriteIds]
  );
  const pendingAppsCount = useMemo(
    () => employerApplications.filter((a) => a.status === 'pending').length,
    [employerApplications]
  );
  const slaResponseRatePct = useMemo(() => {
    if (employerApplications.length === 0) return 100;
    const responded = employerApplications.length - pendingAppsCount;
    return Math.round((responded / employerApplications.length) * 100);
  }, [employerApplications.length, pendingAppsCount]);

  const handleExportCsv = () => {
    if (filteredApps.length === 0) return;
    const headers = ['Ung vien', 'Email', 'Vi tri', 'Tieu de CV', 'Diem AI (%)', 'Trang thai', 'Ky nang'];
    const escapeCell = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const rows = filteredApps.map((app) =>
      [
        app.candidateName,
        app.candidateEmail,
        app.jobTitle,
        app.cvTitle,
        app.aiMatchScore,
        APP_STATUS_LABELS[app.status] || app.status,
        (app.candidateSkills || []).join('; '),
      ]
        .map(escapeCell)
        .join(',')
    );
    const csvContent = `\uFEFF${[headers.map(escapeCell).join(','), ...rows].join('\n')}`;
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `viecai-ung-vien-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const rankedTalents = useMemo(() => {
    if (!headhuntResult?.matches?.length) {
      return TALENT_POOL_PROFILES.map((t) => ({
        talent: t,
        matchScore: t.verifiedScore,
        reason: 'Hồ sơ ứng viên chất lượng cao đã xác thực năng lực trên ViecAi.asia.',
      }));
    }
    const map = new Map(headhuntResult.matches.map((m) => [m.talentId, m]));
    return TALENT_POOL_PROFILES.map((t) => {
      const m = map.get(t.id);
      return {
        talent: t,
        matchScore: m?.matchScore ?? 55,
        reason: m?.reason || 'Ứng viên mở trong hệ thống.',
      };
    }).sort((a, b) => b.matchScore - a.matchScore);
  }, [headhuntResult]);

  const handleHeadhuntSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!headhuntQuery.trim()) return;
    setHeadhuntError(null);
    setHeadhunting(true);
    try {
      const res = await headhuntTalentSearch(headhuntQuery.trim(), TALENT_POOL_PROFILES);
      setHeadhuntResult(res);
    } catch (err) {
      setHeadhuntError(err instanceof Error ? err.message : 'Không thể tìm kiếm ứng viên bằng AI.');
    } finally {
      setHeadhunting(false);
    }
  };

  const handleUnlock = async (talent: TalentProfile) => {
    setUnlockingId(talent.id);
    try {
      await onUnlockTalent(talent);
    } finally {
      setUnlockingId(null);
    }
  };

  const handleSaveSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulingApp) return;
    setSavingSch(true);
    try {
      await onScheduleInterview({
        app: schedulingApp,
        scheduledAt: schDateTime,
        mode: schMode,
        meetingLinkOrAddress: schLocation,
        notes: schNotes,
      });
      setSchedulingApp(null);
    } finally {
      setSavingSch(false);
    }
  };

  const handleOpenHRCopilot = async (app: ApplicationRecord) => {
    setCopilotApp(app);
    setCopilotResult(null);
    setCopilotError(null);
    setCopilotLoading(true);
    try {
      const matchedJob = employerJobs.find((j) => j.id === app.jobId);
      const res = await runHRCopilotScreen({
        application: {
          candidateName: app.candidateName,
          jobTitle: app.jobTitle,
          companyName: app.companyName,
          cvSummary: app.cvSummary || app.cvTitle,
          candidateSkills: app.candidateSkills || [],
          coverLetter: app.coverLetter,
          aiMatchScore: app.aiMatchScore,
        },
        job: matchedJob
          ? {
              title: matchedJob.title,
              requirements: matchedJob.requirements,
              skills: matchedJob.skills,
            }
          : {
              title: app.jobTitle,
              requirements: ['Kỹ năng chuyên môn vững', 'Tư duy sản phẩm tốt', 'Chủ động giải quyết vấn đề'],
              skills: app.candidateSkills || [],
            },
      });
      setCopilotResult(res);
    } catch (err) {
      setCopilotError(err instanceof Error ? err.message : 'Không thể phân tích hồ sơ với HR Copilot AI.');
    } finally {
      setCopilotLoading(false);
    }
  };

  const handleCreateScreening = async (e: React.FormEvent) => {
    e.preventDefault();
    const qs = [vsQ1, vsQ2, vsQ3].map((q) => q.trim()).filter(Boolean);
    if (!vsJobTitle.trim() || qs.length === 0) return;
    setSavingVs(true);
    try {
      await onCreateVideoScreening({
        jobId: employerJobs[0]?.id || `job_screen_${Date.now()}`,
        jobTitle: vsJobTitle.trim(),
        companyName: companyName.trim() || userProfile?.companyName || 'Doanh nghiệp',
        questions: qs,
        timeLimitSeconds: vsTimeLimit,
      });
    } finally {
      setSavingVs(false);
    }
  };

  const handleSubmitTax = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taxCode.trim()) return;
    setSubmittingTax(true);
    setTaxMsg(null);
    try {
      await onSubmitTaxVerification({
        companyName: companyName.trim() || userProfile?.displayName || 'Doanh nghiệp',
        taxCode: taxCode.trim(),
        businessLicense: businessLicense.trim() || `GPKD-${taxCode.trim()}`,
        industry: category,
        location,
      });
      setTaxMsg('Đã gửi hồ sơ xác thực Mã số thuế & GPKD. Quản trị viên Admin CMS sẽ duyệt để gắn huy hiệu Doanh nghiệp minh bạch.');
      setTaxCode('');
      setBusinessLicense('');
    } finally {
      setSubmittingTax(false);
    }
  };

  const handleGenerateJD = async () => {
    if (!title.trim()) {
      setPostError('Nhập chức danh tuyển dụng trước để AI tự động soạn JD chuẩn.');
      return;
    }
    setPostError(null);
    setGeneratingJD(true);
    try {
      const generated = await generateJobDescriptionWithAI({
        title: title.trim(),
        companyName: companyName.trim() || 'Doanh nghiệp',
        level,
        salaryLabel: `${salaryMin} - ${salaryMax} triệu VNĐ`,
        location,
      });
      setDescription(generated.description);
      setRequirementsText(generated.requirements.join('\n'));
      setBenefitsText(generated.benefits.join('\n'));
      setSkillsText(generated.skills.join(', '));
    } catch (err) {
      setPostError(err instanceof Error ? err.message : 'Không thể sinh nội dung JD bằng AI.');
    } finally {
      setGeneratingJD(false);
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) {
      onRequireAuth();
      return;
    }
    setPostError(null);
    setPostMessage(null);
    if (!pkgSnapshot.canPostJob) {
      setPostError(
        pkgSnapshot.blockReason ||
          'Tài khoản chưa đủ điều kiện đăng tin (chờ duyệt 1 chạm hoặc hết hạn mức gói).'
      );
      return;
    }
    if (title.trim().length < 3 || description.trim().length < 10) {
      setPostError('Vui lòng nhập đầy đủ tiêu đề và mô tả công việc (tối thiểu 10 ký tự).');
      return;
    }
    setPosting(true);
    try {
      const coords: Record<string, { lat: number; lng: number; district: string }> = {
        'TP. Hồ Chí Minh': { lat: 10.7769, lng: 106.7009, district: 'Quận 1 · Trung tâm' },
        'Hà Nội': { lat: 21.0285, lng: 105.8142, district: 'Ba Đình · Trung tâm' },
        'Đà Nẵng': { lat: 16.0678, lng: 108.2208, district: 'Hải Châu · Trung tâm' },
      };
      const geo = coords[location];

      await onPostJob({
        employerId: userProfile.uid,
        companyId: `comp_${userProfile.uid.slice(0, 12)}`,
        companyName: companyName.trim().slice(0, 150) || userProfile.displayName,
        title: title.trim().slice(0, 180),
        category,
        location,
        ...(geo ? { lat: geo.lat, lng: geo.lng, district: geo.district } : {}),
        referralBonusVnd: salaryMax >= 45 ? 10_000_000 : 5_000_000,
        workMode,
        level,
        salaryMin: Number(salaryMin),
        salaryMax: Math.max(Number(salaryMin), Number(salaryMax)),
        salaryLabel: `${salaryMin} - ${Math.max(salaryMin, salaryMax)} triệu VNĐ`,
        description: description.trim().slice(0, 5000),
        requirements: requirementsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 15),
        benefits: benefitsText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 15),
        skills: skillsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 15),
        status: 'active',
        isUrgent,
        isFeatured: true,
        applicantsCount: 0,
        viewsCount: 1,
        deadline,
      });
      setPostMessage('Đăng tin tuyển dụng thành công! Tin đã hiển thị ngay trên trang tìm việc & bản đồ việc làm.');
      setTitle('');
      setDescription('');
      setRequirementsText('');
      setBenefitsText('');
      setSkillsText('');
    } catch (err) {
      setPostError(err instanceof Error ? err.message : 'Không thể đăng tin tuyển dụng.');
    } finally {
      setPosting(false);
    }
  };

  const selectedPackage =
    RECRUITMENT_PACKAGES.find((p) => p.id === selectedPkgId) || RECRUITMENT_PACKAGES[1];

  const [voucherInput, setVoucherInput] = useState('');
  const [appliedVoucherCode, setAppliedVoucherCode] = useState('');
  const [voucherFeedback, setVoucherFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [vatInvoicePayment, setVatInvoicePayment] = useState<PaymentRecord | null>(null);
  const smartSlots = useMemo(() => generateSmartInterviewSlots(), []);

  const voucherCheck = useMemo(() => {
    if (!appliedVoucherCode) {
      return {
        valid: false,
        discountVnd: 0,
        finalAmountVnd: selectedPackage.priceVnd,
        message: '',
      };
    }
    return evaluateVoucherCode(appliedVoucherCode, selectedPackage.priceVnd);
  }, [appliedVoucherCode, selectedPackage.priceVnd]);

  const handleApplyVoucher = (codeOverride?: string) => {
    const code = (codeOverride ?? voucherInput).trim().toUpperCase();
    setVoucherInput(code);
    const res = evaluateVoucherCode(code, selectedPackage.priceVnd);
    if (res.valid) {
      setAppliedVoucherCode(code);
      setVoucherFeedback({ ok: true, text: res.message });
    } else {
      setAppliedVoucherCode('');
      setVoucherFeedback({ ok: false, text: res.message });
    }
  };

  const handleCheckout = async () => {
    if (!userProfile) {
      onRequireAuth();
      return;
    }
    setProcessingPay(true);
    try {
      const finalAmount = voucherCheck.valid ? voucherCheck.finalAmountVnd : selectedPackage.priceVnd;
      const pkgLabel =
        voucherCheck.valid && voucherCheck.voucher
          ? `${selectedPackage.name} (Voucher ${voucherCheck.voucher.code})`
          : selectedPackage.name;

      const receipt = await onCheckoutPackage({
        packageId: selectedPackage.id,
        packageName: pkgLabel,
        amountVnd: finalAmount,
        method: paymentMethod,
      });
      if (voucherCheck.valid && voucherCheck.voucher) {
        incrementVoucherUsage(voucherCheck.voucher.code);
      }
      setLatestReceipt(receipt);
    } finally {
      setProcessingPay(false);
    }
  };

  if (!userProfile) {
    return (
      <div className="space-y-6">
        <section className="viecai-hero-surface relative rounded-3xl overflow-hidden border border-slate-800/90 p-7 sm:p-10 shadow-xl shadow-slate-950/15">
          <div className="viecai-hero-grid absolute inset-0 pointer-events-none" />
          <div className="relative max-w-3xl space-y-4">
            <p className="inline-flex items-center gap-2 text-xs font-semibold tracking-wide text-amber-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Không gian Tuyển dụng Pro · ViecAi.asia</span>
            </p>
            <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
              Tuyển đúng người nhanh gấp 3 lần với ATS Kanban, HR Copilot AI & Headhunt chủ động
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Đăng tin bằng AI trong 30 giây, tự động chấm điểm CV & gợi ý câu hỏi phỏng vấn theo điểm yếu ứng viên, xác thực MST doanh nghiệp Pro và xuất danh sách rút gọn ra Excel/CSV chỉ 1 chạm.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onRequireAuth}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors cursor-pointer"
              >
                Đăng nhập Nhà tuyển dụng 1 chạm
              </button>
              <span className="text-xs text-slate-400">
                Miễn phí đăng tin thử nghiệm · Xác thực MST Pro tăng 2,4x lượt ứng tuyển
              </span>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
          {[
            {
              icon: KanbanSquare,
              title: 'ATS Kanban & Lọc CV AI',
              desc: 'Kéo thả trạng thái hồ sơ, lọc theo điểm khớp AI, xuất CSV và nhắc SLA Anti-Ghosting 48h.',
            },
            {
              icon: Search,
              title: 'Headhunt AI Tự nhiên',
              desc: 'Gõ yêu cầu như "Senior Backend Golang biết K8s ở TP.HCM" để AI xếp hạng ứng viên mở.',
            },
            {
              icon: Video,
              title: 'Video Screening Bất đồng bộ',
              desc: 'Gửi bộ 3 câu hỏi quay video 2 phút để sàng lọc kỹ năng giao tiếp trước khi gặp trực tiếp.',
            },
            {
              icon: ShieldCheck,
              title: 'Soạn JD AI & Xác thực MST',
              desc: 'Tự sinh mô tả công việc chuẩn SEO, gắn huy hiệu Doanh nghiệp Pro xác thực mã số thuế.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="viecai-card bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-slate-800 rounded-xl sm:rounded-2xl p-3 sm:p-5 space-y-1.5 sm:space-y-2"
            >
              <item.icon className="w-4 h-4 sm:w-5 sm:h-5 text-blue-700 dark:text-blue-400" />
              <h2 className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white leading-snug">{item.title}</h2>
              <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3 sm:line-clamp-none">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3.5 sm:space-y-6">
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-2.5 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Cổng Nhà tuyển dụng Pro (ATS & Headhunt AI)
          </h1>
          <p className="hidden sm:block text-sm text-slate-600 dark:text-slate-400 mt-1">
            Lọc hồ sơ AI theo Kanban, hẹn lịch phỏng vấn tự động, săn nhân tài chủ động, sàng lọc video bất đồng bộ và thanh toán trực tuyến.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg overflow-x-auto no-scrollbar sm:flex-wrap max-w-full self-start">
          {(
            [
              ['applicants', `ATS & CV (${employerApplications.length})`],
              ['headhunt', `AI Phân bổ (${autoMatchedCandidates.length})`],
              ['video-screen', `Video (${videoScreenings.length})`],
              ['post', `Đăng tin (${employerJobs.length}/${pkgSnapshot.maxJobSlots})`],
              ['billing', 'Gói & TT'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className={`px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                section === id
                  ? 'bg-white dark:bg-[#0D1424] text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick 3-Step Employer Matching Flow Interlinks */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
        {(
          [
            {
              step: '1',
              title: 'Đăng tin & Định vị JD',
              desc: `${employerJobs.length}/${pkgSnapshot.maxJobSlots} vị trí đang quản lý`,
              action: () => setSection('post'),
              active: section === 'post',
            },
            {
              step: '2',
              title: 'AI Tìm ứng viên phù hợp',
              desc: `${autoMatchedCandidates.length} hồ sơ khớp kỹ năng sẵn sàng`,
              action: () => setSection('headhunt'),
              active: section === 'headhunt',
            },
            {
              step: '3',
              title: 'Lọc ATS & Hẹn phỏng vấn',
              desc: `${employerApplications.length} đơn đang xử lý`,
              action: () => setSection('applicants'),
              active: section === 'applicants',
            },
          ] as const
        ).map((item) => (
          <button
            key={item.step}
            type="button"
            onClick={item.action}
            className={`text-left px-3.5 py-2.5 rounded-xl border transition-colors cursor-pointer flex items-center gap-3 ${
              item.active
                ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-500/70'
                : 'bg-white dark:bg-[#0D1424] border-slate-200/90 dark:border-slate-800 hover:border-blue-500/50'
            }`}
          >
            <span className="w-6 h-6 rounded-lg bg-blue-700 dark:bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
              {item.step}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{item.title}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{item.desc}</div>
            </div>
          </button>
        ))}
      </div>

      {/* Employer Account Approval Gate & Package Quota Status Banner */}
      <div
        className={`rounded-xl sm:rounded-2xl border p-3 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 sm:gap-4 ${
          !pkgSnapshot.canPostJob
            ? 'bg-amber-50/90 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/70'
            : pkgSnapshot.lifecycleStatus === 'expiring_soon' ||
                pkgSnapshot.lifecycleStatus === 'grace_active'
              ? 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/50'
              : 'bg-white dark:bg-[#0D1424] border-slate-200/90 dark:border-slate-800'
        }`}
      >
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1 font-bold px-2.5 py-0.5 rounded ${
                pkgSnapshot.approvalStatus === 'approved'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                  : pkgSnapshot.approvalStatus === 'rejected'
                    ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                    : 'bg-amber-200/80 text-amber-950 dark:bg-amber-900/60 dark:text-amber-200'
              }`}
            >
              {pkgSnapshot.approvalStatus === 'approved' ? (
                <>
                  <ShieldCheck className="w-3.5 h-3.5" /> Tài khoản đã duyệt đăng tin
                </>
              ) : pkgSnapshot.approvalStatus === 'rejected' ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5" /> Cần bổ sung hồ sơ duyệt lại
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5" /> Chờ Admin duyệt nhanh 1 chạm
                </>
              )}
            </span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1">
              <Package className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
              {pkgSnapshot.packageName}
            </span>
            <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              · Vị trí: <strong className="text-slate-900 dark:text-white">{pkgSnapshot.usedJobSlots}/{pkgSnapshot.maxJobSlots}</strong>
            </span>
            <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              · Hạn: <strong className="text-slate-900 dark:text-white">{pkgSnapshot.expiresDateFormatted}</strong> ({pkgSnapshot.statusLabel})
            </span>
            <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              · Gia hạn 3N: <strong>{pkgSnapshot.graceExtensionsUsed}/{MAX_GRACE_EXTENSIONS}</strong>
            </span>
          </div>
          {pkgSnapshot.blockReason && (
            <p className="text-xs text-amber-950 dark:text-amber-200 font-medium">
              {pkgSnapshot.blockReason}
            </p>
          )}
          {approvalRequestedMsg && (
            <p className="text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
              {approvalRequestedMsg}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {pkgSnapshot.approvalStatus !== 'approved' && onRequestEmployerApproval && (
            <button
              type="button"
              disabled={requestingApproval}
              onClick={async () => {
                setRequestingApproval(true);
                setApprovalRequestedMsg(null);
                try {
                  await onRequestEmployerApproval();
                  setApprovalRequestedMsg(
                    'Đã gửi yêu cầu duyệt nhanh 1 chạm về Admin CMS. Hệ thống sẽ mở quyền đăng tin ngay khi Admin nhấn Duyệt!'
                  );
                } finally {
                  setRequestingApproval(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Zap className="w-3.5 h-3.5" />
              {requestingApproval ? 'Đang gửi yêu cầu...' : 'Gửi yêu cầu duyệt nhanh 1 chạm'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setSection('billing')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            <CreditCard className="w-3.5 h-3.5" />
            Nâng cấp / Gia hạn gói
          </button>
        </div>
      </div>

      {/* Executive Live Recruiting KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setSection('post')}
          className="text-left viecai-card bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-slate-800 hover:border-blue-600/60 rounded-2xl p-4 space-y-1 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400">Tin đang mở tuyển</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-950 dark:text-white">
            {activeJobsCount}{' '}
            <span className="text-xs font-sans font-medium text-slate-500 dark:text-slate-400">
              / {employerJobs.length} tổng tin
            </span>
          </div>
          <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">
            + Đăng tin mới bằng AI →
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setSection('applicants');
            setStatusFilter('pending');
          }}
          className="text-left viecai-card bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-slate-800 hover:border-amber-500/70 rounded-2xl p-4 space-y-1 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400">Hồ sơ chờ duyệt (&lt;48h)</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {pendingAppsCount}{' '}
            <span className="text-xs font-sans font-medium text-slate-500 dark:text-slate-400">
              / {employerApplications.length} hồ sơ
            </span>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {pendingAppsCount > 0 ? 'Bấm để lọc danh sách chờ duyệt' : 'Đã xử lý hết hồ sơ mới'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSection('applicants')}
          className="text-left viecai-card bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-slate-800 hover:border-blue-600/60 rounded-2xl p-4 space-y-1 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-500 dark:text-slate-400">Lịch phỏng vấn đã đặt</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-blue-700 dark:text-blue-400">
            {interviewSchedules.length}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Đồng bộ thông báo trực tiếp ứng viên
          </div>
        </button>

        <div className="viecai-card bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-slate-800 rounded-2xl p-4 space-y-1">
          <div className="text-xs text-slate-500 dark:text-slate-400">Tỷ lệ phản hồi Anti-Ghosting</div>
          <div
            className={`text-2xl font-extrabold font-mono tabular-nums ${
              slaResponseRatePct >= 90
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-amber-600 dark:text-amber-400'
            }`}
          >
            {slaResponseRatePct}%
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            {slaResponseRatePct >= 90
              ? 'Đạt chuẩn huy hiệu HR Phản hồi siêu tốc'
              : 'Phản hồi thêm hồ sơ để đạt chuẩn ≥90%'}
          </div>
        </div>
      </div>

      {/* SECTION 1: ATS Pipeline (List / Kanban) + HR Copilot + Anti-Ghosting SLA */}
      {section === 'applicants' && (
        <div className="space-y-5">
          {pendingAppsCount > 0 && (
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-amber-950 dark:text-amber-200">
                <Clock className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                <span>
                  <strong>Cam kết Anti-Ghosting SLA 48h:</strong> Bạn có{' '}
                  <strong className="font-mono tabular-nums">{pendingAppsCount}</strong> hồ sơ mới nộp đang chờ phản hồi. Duy trì tỷ lệ phản hồi &ge;90% để giữ huy hiệu <em>HR Phản hồi siêu tốc</em>.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setStatusFilter('pending')}
                className="font-semibold text-amber-900 dark:text-amber-300 hover:underline cursor-pointer"
              >
                Lọc hồ sơ chờ duyệt →
              </button>
            </div>
          )}

          <div className="viecai-card bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Tìm ứng viên / kỹ năng
              </label>
              <input
                type="text"
                value={candidateSearch}
                onChange={(e) => setCandidateSearch(e.target.value)}
                placeholder="Tên ứng viên, React, Golang..."
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Trạng thái tuyển dụng
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg focus:outline-none focus:border-blue-600"
              >
                <option value="all">Tất cả trạng thái</option>
                {Object.entries(APP_STATUS_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Ngưỡng lọc AI:{' '}
                <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                  {minAiScore}%
                </span>
              </label>
              <input
                type="range"
                min={0}
                max={95}
                step={5}
                value={minAiScore}
                onChange={(e) => setMinAiScore(Number(e.target.value))}
                className="w-full accent-blue-700 mt-1.5"
              />
            </div>
            <div className="md:col-span-3 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setOnlyFavoriteApps((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  onlyFavoriteApps
                    ? 'bg-rose-600 border-rose-600 text-white'
                    : 'bg-white dark:bg-[#090E1A] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-rose-500'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${onlyFavoriteApps ? 'fill-white' : 'text-rose-500'}`} />
                Yêu thích ({favoriteAppsCount})
              </button>
              <button
                type="button"
                onClick={() => setOfferModal({ open: true, app: null })}
                title="Soạn Thư mời nhận việc (Offer Letter) bằng AI"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-300 hover:border-amber-500 rounded-lg transition-colors cursor-pointer"
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                Tạo Offer AI
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredApps.length === 0}
                title="Xuất danh sách ứng viên đang lọc ra file Excel/CSV"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-600 rounded-lg disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                Xuất CSV
              </button>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setAtsMode('list')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    atsMode === 'list'
                      ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  Danh sách
                </button>
                <button
                  type="button"
                  onClick={() => setAtsMode('kanban')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    atsMode === 'kanban'
                      ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <KanbanSquare className="w-3.5 h-3.5" />
                  Kanban
                </button>
              </div>
            </div>
          </div>

          {compareAppIds.length > 0 && (
            <div className="bg-blue-50/80 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-blue-950 dark:text-blue-200">
                <Scale className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                <span>
                  Đang chọn <strong className="font-mono tabular-nums">{compareAppIds.length}/3</strong> ứng viên vào bảng so sánh cạnh nhau.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCompareAppIds([])}
                  className="px-2.5 py-1.5 text-slate-600 dark:text-slate-300 hover:underline font-semibold cursor-pointer"
                >
                  Bỏ chọn
                </button>
                <button
                  type="button"
                  disabled={compareAppIds.length < 2}
                  onClick={() => setCompareModalOpen(true)}
                  className="px-3.5 py-1.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  So sánh {compareAppIds.length} ứng viên →
                </button>
              </div>
            </div>
          )}

          {interviewSchedules.length > 0 && (
            <div className="viecai-card bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 space-y-2.5">
              <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                Lịch phỏng vấn đã đặt ({interviewSchedules.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {interviewSchedules.slice(0, 6).map((s) => (
                  <div
                    key={s.id}
                    className="p-3 bg-slate-50 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-800 rounded-xl text-xs space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white truncate">{s.candidateName}</div>
                        <div className="text-slate-600 dark:text-slate-400 truncate">{s.jobTitle}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          downloadInterviewIcs({
                            title: s.jobTitle,
                            companyName: s.companyName || companyName,
                            candidateName: s.candidateName,
                            scheduledAtText: s.scheduledAt,
                            locationOrLink: s.meetingLinkOrAddress,
                            notes: s.notes,
                          })
                        }
                        title="Tải file lịch .ics thêm vào Google Calendar / Outlook"
                        className="inline-flex items-center gap-1 px-2 py-1 bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 text-blue-700 dark:text-blue-400 font-semibold rounded-lg hover:border-blue-600 shrink-0 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        .ics
                      </button>
                    </div>
                    <div className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-semibold">
                      {s.scheduledAt}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {filteredApps.length === 0 ? (
            <div className="viecai-card bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-3">
              <Users className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Chưa có hồ sơ ứng tuyển nào khớp bộ lọc
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                Hãy đăng tin tuyển dụng mới hoặc sử dụng tab Headhunt AI để chủ động tìm kiếm ứng viên đã xác thực kỹ năng.
              </p>
              <div className="flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSection('post')}
                  className="px-4 py-2 bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Đăng tin tuyển dụng
                </button>
                <button
                  type="button"
                  onClick={() => setSection('headhunt')}
                  className="px-4 py-2 bg-[#090E1A] dark:bg-slate-800 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                >
                  Săn nhân tài Headhunt AI
                </button>
              </div>
            </div>
          ) : atsMode === 'list' ? (
            <div className="space-y-4">
              {filteredApps.map((app) => {
                const isTerminal = app.status === 'offered' || app.status === 'rejected';
                const isCompared = compareAppIds.includes(app.id);
                const avgScore = getAverageScorecard(scorecards[app.id]);
                const notesCount = scorecards[app.id]?.notes?.length || 0;
                return (
                  <div
                    key={app.id}
                    className={`viecai-card bg-white dark:bg-[#0D1424] border rounded-2xl p-5 space-y-4 ${
                      isCompared
                        ? 'border-blue-600 dark:border-blue-500 ring-1 ring-blue-600/20'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                          <h3 className="text-base font-bold text-slate-900 dark:text-white">
                            {app.candidateName}
                          </h3>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {app.candidateEmail}
                          </span>
                          <span className="text-xs font-bold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                            Điểm tương thích AI: {app.aiMatchScore}%
                          </span>
                          {avgScore !== null && (
                            <span className="inline-flex items-center gap-1 text-xs font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                              Scorecard {avgScore}/5
                              {notesCount > 0 ? ` (${notesCount} ghi chú)` : ''}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-300">
                          Ứng tuyển vị trí:{' '}
                          <strong className="text-slate-900 dark:text-white">{app.jobTitle}</strong> · CV:{' '}
                          {app.cvTitle}
                        </div>
                        {app.candidateSkills && app.candidateSkills.length > 0 && (
                          <div className="text-xs text-slate-500 dark:text-slate-400">
                            Kỹ năng: {app.candidateSkills.join(' · ')}
                          </div>
                        )}
                        {app.aiMatchReasons && app.aiMatchReasons.length > 0 && (
                          <div className="text-xs text-emerald-900 dark:text-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/70 dark:border-emerald-800/70 rounded-xl px-3 py-2">
                            <strong>AI đánh giá: </strong>
                            {app.aiMatchReasons.join(' • ')}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <select
                          value={app.status}
                          disabled={isTerminal}
                          onChange={(e) =>
                            onUpdateApplicationStatus(app, e.target.value as ApplicationRecord['status'])
                          }
                          aria-label="Cập nhật trạng thái hồ sơ"
                          className="px-3 py-2 text-xs font-semibold bg-white dark:bg-[#090E1A] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg disabled:bg-slate-100 dark:disabled:bg-slate-900 disabled:text-slate-500"
                        >
                          {Object.entries(APP_STATUS_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => handleOpenHRCopilot(app)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 rounded-lg cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          HR Copilot AI
                        </button>

                        <button
                          type="button"
                          onClick={() => setSchedulingApp(app)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-900 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer"
                        >
                          <CalendarClock className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                          Đặt lịch PV
                        </button>

                        <button
                          type="button"
                          onClick={() => onStartChatFromApplication(app)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#090E1A] dark:bg-slate-800 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Chat
                        </button>
                      </div>
                    </div>

                    {/* Pro HR Collaboration & Decision Bar */}
                    <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/90 text-xs">
                      <button
                        type="button"
                        onClick={() => toggleFavoriteId(app.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-semibold border transition-colors cursor-pointer ${
                          favoriteIds.includes(app.id)
                            ? 'bg-rose-600 text-white border-rose-600'
                            : 'bg-slate-50 dark:bg-[#090E1A] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-rose-500'
                        }`}
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            favoriteIds.includes(app.id) ? 'fill-white' : 'text-rose-500'
                          }`}
                        />
                        {favoriteIds.includes(app.id) ? 'Trong DS Yêu thích / Xem xét' : 'Yêu thích / Xem xét'}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleCompareCandidate(app.id)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-semibold border transition-colors cursor-pointer ${
                          isCompared
                            ? 'bg-blue-700 text-white border-blue-700'
                            : 'bg-slate-50 dark:bg-[#090E1A] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-600'
                        }`}
                      >
                        <Scale className="w-3.5 h-3.5" />
                        {isCompared ? 'Đã chọn so sánh' : 'So sánh ứng viên'}
                      </button>

                      <button
                        type="button"
                        onClick={() => setScorecardApp(app)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-semibold border bg-slate-50 dark:bg-[#090E1A] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-500 transition-colors cursor-pointer"
                      >
                        <ClipboardCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                        {avgScore !== null ? `Phiếu điểm (${avgScore}/5)` : 'Chấm điểm PV & Ghi chú'}
                      </button>

                      <button
                        type="button"
                        onClick={() => setTemplateApp(app)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-semibold border bg-slate-50 dark:bg-[#090E1A] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-600 transition-colors cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                        Mẫu tin nhắn nhanh
                      </button>

                      <button
                        type="button"
                        onClick={() => setOfferModal({ open: true, app })}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg font-semibold border bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:border-amber-500 transition-colors cursor-pointer"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        Soạn Thư Offer AI
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* ATS Kanban Pipeline Board */
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
              {(
                [
                  ['pending', 'Mới nộp'],
                  ['reviewing', 'Đang xem xét'],
                  ['interview', 'Phỏng vấn'],
                  ['offered', 'Offer / Hoàn tất'],
                ] as const
              ).map(([colStatus, colTitle]) => {
                const items = filteredApps.filter((a) =>
                  colStatus === 'offered'
                    ? a.status === 'offered' || a.status === 'rejected'
                    : a.status === colStatus
                );
                return (
                  <div
                    key={colStatus}
                    className="bg-slate-100/80 border border-slate-200 rounded-xl p-3.5 space-y-3 min-h-[280px]"
                  >
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-bold text-slate-900">{colTitle}</span>
                      <span className="text-xs font-mono text-slate-500">{items.length}</span>
                    </div>
                    <div className="space-y-2.5">
                      {items.map((app) => {
                        const isTerminal = app.status === 'offered' || app.status === 'rejected';
                        return (
                          <div key={app.id} className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-2">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="text-xs font-bold text-slate-900 truncate">{app.candidateName}</span>
                              <span className="text-[11px] font-mono font-bold text-emerald-700">
                                {app.aiMatchScore}%
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">{app.jobTitle}</div>
                            <div className="flex items-center gap-1.5 pt-1.5 border-t border-slate-100">
                              <select
                                value={app.status}
                                disabled={isTerminal}
                                onChange={(e) =>
                                  onUpdateApplicationStatus(
                                    app,
                                    e.target.value as ApplicationRecord['status']
                                  )
                                }
                                className="flex-1 px-2 py-1 text-[11px] bg-slate-50 border border-slate-200 rounded"
                              >
                                {Object.entries(APP_STATUS_LABELS).map(([k, v]) => (
                                  <option key={k} value={k}>
                                    {v}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => handleOpenHRCopilot(app)}
                                aria-label="Phân tích HR Copilot AI"
                                className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                              >
                                <Sparkles className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setSchedulingApp(app)}
                                aria-label="Đặt lịch phỏng vấn"
                                className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded cursor-pointer"
                              >
                                <CalendarClock className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: HEADHUNT AI TALENT POOL */}
      {section === 'headhunt' && (
        <div className="space-y-6">
          <form
            onSubmit={handleHeadhuntSearch}
            className="viecai-hero-surface text-white border border-slate-800 rounded-2xl p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">Tìm kiếm nhân tài chủ động bằng ngôn ngữ tự nhiên (Headhunt AI)</h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Mô tả ứng viên bạn cần như nói chuyện với chuyên gia tuyển dụng — AI tự động xếp hạng ứng viên phù hợp nhất.
                </p>
              </div>
              <div className="text-xs font-mono text-amber-300">
                Đã mở khóa: {talentUnlocks.length} hồ sơ
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={headhuntQuery}
                  onChange={(e) => setHeadhuntQuery(e.target.value)}
                  placeholder="VD: Tìm Senior React hoặc AI Engineer ở TP.HCM trên 4 năm kinh nghiệm, biết TypeScript hoặc LLM..."
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-900/90 border border-slate-700 rounded-lg text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                />
              </div>
              <button
                type="submit"
                disabled={headhunting}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                {headhunting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-300" />}
                {headhunting ? 'AI đang lọc ứng viên...' : 'Tìm nhân tài với AI'}
              </button>
            </div>

            {headhuntResult?.summary && (
              <div className="p-3.5 bg-slate-900/90 border border-slate-700 rounded-lg text-xs text-blue-200 leading-relaxed">
                <strong className="text-amber-300">Nhận định AI Headhunter: </strong>
                {headhuntResult.summary}
              </div>
            )}
            {headhuntError && <div className="text-xs text-red-300">{headhuntError}</div>}
          </form>

          {/* Auto-Matched Candidate Distribution Feed + Favorites Shortlist */}
          <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-400">
                  <UserCheck className="w-4 h-4" />
                  Hồ sơ Ứng viên AI Tự động Matching & Phân bổ ({autoMatchedCandidates.length})
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  Hệ thống tự động đối chiếu kỹ năng, địa điểm & cấp bậc của ứng viên trên ViecAi.asia và phân bổ ngay vào danh sách đề xuất cho các vị trí bạn đang tuyển.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOnlyFavoriteTalents((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors shrink-0 cursor-pointer ${
                  onlyFavoriteTalents
                    ? 'bg-rose-600 border-rose-600 text-white'
                    : 'bg-slate-50 dark:bg-[#090E1A] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-rose-500'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${onlyFavoriteTalents ? 'fill-white' : 'text-rose-500'}`} />
                Danh sách Yêu thích / Xem xét ({favoriteTalentsCount})
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {autoMatchedCandidates
                .filter((item) => !onlyFavoriteTalents || favoriteIds.includes(item.talent.id))
                .map((item) => {
                  const unlocked = unlockedSet.has(item.talent.id);
                  const isFav = favoriteIds.includes(item.talent.id);
                  return (
                    <div
                      key={item.id}
                      className={`p-4 rounded-xl border flex flex-col justify-between gap-3.5 transition-colors ${
                        isFav
                          ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-300 dark:border-rose-800/70'
                          : 'bg-slate-50/70 dark:bg-[#090E1A] border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <SafeImage
                              src={item.talent.avatar}
                              alt={unlocked ? item.talent.fullName : item.talent.maskedName}
                              className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                                {unlocked ? item.talent.fullName : item.talent.maskedName}
                              </div>
                              <div className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                                {item.talent.roleTitle}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {item.talent.location} · {item.talent.experienceYears} năm KN · {item.talent.expectedSalary}
                              </div>
                            </div>
                          </div>
                          <span className="px-2 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-xs font-mono tabular-nums font-bold shrink-0">
                            Khớp {item.matchScore}%
                          </span>
                        </div>

                        <div className="text-xs bg-blue-50/70 dark:bg-blue-950/35 border border-blue-200/70 dark:border-blue-900/60 rounded-lg px-3 py-2 text-blue-950 dark:text-blue-200">
                          <strong>Tự phân bổ cho tin:</strong> {item.matchedJobTitle}
                          <div className="text-[11px] text-blue-800/80 dark:text-blue-300/90 mt-0.5">
                            {item.matchReason} · Kỹ năng khớp: {item.matchedSkills.join(' · ')}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-200/80 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => toggleFavoriteId(item.talent.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                            isFav
                              ? 'bg-rose-600 border-rose-600 text-white'
                              : 'bg-white dark:bg-[#0D1424] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-rose-500'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-white' : 'text-rose-500'}`} />
                          {isFav ? 'Đang xem xét (Yêu thích)' : 'Đưa vào Yêu thích'}
                        </button>

                        {unlocked ? (
                          <span className="text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                            {item.talent.phone} · {item.talent.email}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleUnlock(item.talent)}
                            disabled={unlockingId === item.talent.id}
                            className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg disabled:opacity-60 cursor-pointer"
                          >
                            {unlockingId === item.talent.id ? 'Đang mở khóa...' : 'Mở khóa liên hệ'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {rankedTalents
              .filter(({ talent }) => !onlyFavoriteTalents || favoriteIds.includes(talent.id))
              .map(({ talent, matchScore, reason }) => {
              const unlocked = unlockedSet.has(talent.id);
              const isFav = favoriteIds.includes(talent.id);
              return (
                <div
                  key={talent.id}
                  className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start gap-3.5">
                      <SafeImage
                        src={talent.avatar}
                        alt={unlocked ? talent.fullName : talent.maskedName}
                        className="w-14 h-14 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="text-base font-bold text-slate-900 dark:text-white truncate">
                            {unlocked ? talent.fullName : talent.maskedName}
                          </h3>
                          <span className="text-xs font-mono font-bold text-emerald-700 dark:text-emerald-400 shrink-0">
                            AI {matchScore}%
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-slate-700 dark:text-slate-300 mt-0.5">{talent.roleTitle}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {talent.location} · {talent.experienceYears} năm KN · Kỳ vọng {talent.expectedSalary}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{talent.summary}</p>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Kỹ năng: {talent.skills.join(' · ')}</div>
                    <div className="text-xs text-emerald-900 dark:text-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/70 dark:border-emerald-800/70 rounded-lg px-3 py-2">
                      {reason}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => toggleFavoriteId(talent.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                        isFav
                          ? 'bg-rose-600 border-rose-600 text-white'
                          : 'bg-slate-50 dark:bg-[#090E1A] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-rose-500'
                      }`}
                    >
                      <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-white' : 'text-rose-500'}`} />
                      {isFav ? 'Đã yêu thích' : 'Yêu thích'}
                    </button>

                    <div className="flex items-center gap-2">
                      {unlocked ? (
                        <div className="text-xs space-y-0.5 text-right">
                          <div className="font-semibold text-emerald-800 dark:text-emerald-400 inline-flex items-center gap-1">
                            <Unlock className="w-3.5 h-3.5" /> Đã mở khóa
                          </div>
                          <div className="font-mono text-slate-800 dark:text-slate-200">
                            {talent.phone} · {talent.email}
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleUnlock(talent)}
                          disabled={unlockingId === talent.id}
                          className="px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg disabled:opacity-60 cursor-pointer"
                        >
                          {unlockingId === talent.id ? 'Đang mở khóa...' : 'Mở khóa liên hệ (1 Credit)'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SECTION 3: ASYNC VIDEO SCREENING */}
      {section === 'video-screen' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateScreening}
            className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <Video className="w-5 h-5 text-emerald-700" />
              <h2 className="text-base font-bold text-slate-900">
                Tạo bộ câu hỏi Phỏng vấn Video Bất đồng bộ (Async Screening)
              </h2>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Ứng viên tự quay câu trả lời ngắn theo khung giờ giới hạn — hệ thống AI tự động tóm tắt và chấm điểm độ tự tin, giúp HR tiết kiệm 70% thời gian sàng lọc vòng đầu.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vị trí áp dụng *</label>
                <input
                  type="text"
                  required
                  value={vsJobTitle}
                  onChange={(e) => setVsJobTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Thời lượng/câu (giây)</label>
                <input
                  type="number"
                  min={30}
                  max={300}
                  value={vsTimeLimit}
                  onChange={(e) => setVsTimeLimit(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
              </div>
            </div>
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-slate-700">Bộ 3 câu hỏi sàng lọc</label>
              <input
                type="text"
                required
                value={vsQ1}
                onChange={(e) => setVsQ1(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <input
                type="text"
                value={vsQ2}
                onChange={(e) => setVsQ2(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
              <input
                type="text"
                value={vsQ3}
                onChange={(e) => setVsQ3(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <button
              type="submit"
              disabled={savingVs}
              className="w-full py-2.5 bg-blue-700 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              {savingVs ? 'Đang lưu bộ câu hỏi...' : 'Xuất bản bộ Video Screening'}
            </button>
          </form>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Bộ sàng lọc Video đang kích hoạt ({videoScreenings.length})
            </h3>
            {videoScreenings.length === 0 ? (
              <p className="text-xs text-slate-500 leading-relaxed">
                Chưa có bộ Video Screening nào. Hãy tạo bộ 3 câu hỏi bên trái để mời ứng viên trả lời video tự động.
              </p>
            ) : (
              <div className="space-y-3">
                {videoScreenings.map((vs) => (
                  <div key={vs.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900">{vs.jobTitle}</span>
                      <span className="text-xs font-mono text-emerald-700 font-semibold">
                        {vs.timeLimitSeconds}s / câu
                      </span>
                    </div>
                    <ol className="text-xs text-slate-600 list-decimal pl-4 space-y-1">
                      {vs.questions.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ol>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION 4: POST NEW JOB + ENTERPRISE MST VERIFICATION */}
      {section === 'post' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateJob}
            className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-slate-900">Đăng tin tuyển dụng mới</h2>
              <button
                type="button"
                onClick={handleGenerateJD}
                disabled={generatingJD}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {generatingJD ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                )}
                {generatingJD ? 'AI đang soạn JD...' : 'Tự động viết JD chuẩn bằng AI'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Chức danh tuyển dụng *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Senior Backend Engineer (Node.js / Go)"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tên doanh nghiệp *</label>
                <input
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ngành nghề</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                >
                  {JOB_CATEGORIES.filter((c) => c !== 'Tất cả ngành nghề').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Địa điểm làm việc</label>
                <select
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                >
                  {VIETNAM_LOCATIONS.filter((l) => l !== 'Tất cả địa điểm').map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Hình thức & Cấp bậc</label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={workMode}
                    onChange={(e) => setWorkMode(e.target.value as Job['workMode'])}
                    className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                  >
                    <option value="hybrid">Hybrid</option>
                    <option value="onsite">Tại văn phòng</option>
                    <option value="remote">Remote</option>
                  </select>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                  >
                    {JOB_LEVELS.filter((l) => l !== 'Tất cả cấp bậc').map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Khung lương (Triệu VNĐ / tháng)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={5}
                    max={500}
                    value={salaryMin}
                    onChange={(e) => setSalaryMin(Number(e.target.value))}
                    className="px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                  />
                  <input
                    type="number"
                    min={5}
                    max={800}
                    value={salaryMax}
                    onChange={(e) => setSalaryMax(Number(e.target.value))}
                    className="px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mô tả công việc *</label>
              <textarea
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Trách nhiệm chính, sản phẩm phụ trách và mục tiêu vị trí..."
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Yêu cầu (mỗi ý 1 dòng)</label>
                <textarea
                  rows={3}
                  value={requirementsText}
                  onChange={(e) => setRequirementsText(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phúc lợi (mỗi ý 1 dòng)</label>
                <textarea
                  rows={3}
                  value={benefitsText}
                  onChange={(e) => setBenefitsText(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kỹ năng yêu cầu (cách nhau dấu phẩy)</label>
                <input
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="React, TypeScript, Node.js, AWS"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ngày hết hiệu lực tuyển dụng</label>
                <input
                  type="date"
                  value={toIsoDateInput(deadline)}
                  onChange={(e) => {
                    if (e.target.value) setDeadline(fromIsoDateInput(e.target.value));
                  }}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {[15, 30, 45, 60].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDeadline(addDaysFormatted(d))}
                      className="px-1.5 py-0.5 text-[10px] font-semibold bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-600 rounded border border-slate-200 cursor-pointer"
                    >
                      +{d}d
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={isUrgent}
                onChange={(e) => setIsUrgent(e.target.checked)}
                className="accent-blue-700"
              />
              Đánh dấu vị trí Tuyển gấp để tăng tỷ lệ tiếp cận ứng viên
            </label>

            {postMessage && (
              <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                {postMessage}
              </div>
            )}
            {postError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
                {postError}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Hạn mức tin: <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-200">{pkgSnapshot.usedJobSlots}/{pkgSnapshot.maxJobSlots}</strong> vị trí · Hạn gói: <strong className="font-mono tabular-nums">{pkgSnapshot.expiresDateFormatted}</strong>
              </div>
              <button
                type="submit"
                disabled={posting || !pkgSnapshot.canPostJob}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                {posting
                  ? 'Đang xuất bản tin...'
                  : !pkgSnapshot.canPostJob
                    ? 'Cần duyệt 1 chạm / Gia hạn gói'
                    : 'Xuất bản tin tuyển dụng'}
              </button>
            </div>
          </form>

          {/* Right Rail: Enterprise MST Verification & Posted Jobs */}
          <div className="lg:col-span-4 space-y-5">
            <form
              onSubmit={handleSubmitTax}
              className="bg-white border border-slate-200 rounded-xl p-5 space-y-3.5"
            >
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ShieldCheck className="w-4 h-4 text-emerald-700" />
                Xác thực Doanh nghiệp (MST & GPKD)
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Gửi Mã số thuế để nhận huy hiệu <strong>Doanh nghiệp minh bạch</strong> giúp tăng 3,2× tỷ lệ ứng viên gửi CV.
              </p>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mã số thuế (MST) *</label>
                <input
                  type="text"
                  required
                  value={taxCode}
                  onChange={(e) => setTaxCode(e.target.value)}
                  placeholder="VD: 0314892015"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Số GPKD / Pháp nhân</label>
                <input
                  type="text"
                  value={businessLicense}
                  onChange={(e) => setBusinessLicense(e.target.value)}
                  placeholder="VD: GPKD-HCM-2024-8821"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                />
              </div>
              {taxMsg && (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">
                  {taxMsg}
                </div>
              )}
              <button
                type="submit"
                disabled={submittingTax}
                className="w-full py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                {submittingTax ? 'Đang gửi xác thực...' : 'Gửi duyệt Mã số thuế'}
              </button>
            </form>

            <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Tin tuyển dụng của bạn ({employerJobs.length})</h3>
              {employerJobs.length === 0 ? (
                <p className="text-xs text-slate-500">Bạn chưa đăng tin tuyển dụng nào.</p>
              ) : (
                <div className="space-y-2.5">
                  {employerJobs.map((j) => {
                    const dl = getJobDeadlineInfo(j.deadline);
                    return (
                      <div key={j.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                        <div className="text-xs font-bold text-slate-900">{j.title}</div>
                        <div className="text-[11px] text-slate-500">
                          {j.location} · <span className="font-mono text-emerald-700">{j.salaryLabel}</span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <div
                            className={`text-[11px] font-medium ${
                              dl.status === 'expired'
                                ? 'text-red-600'
                                : dl.status === 'urgent'
                                  ? 'text-amber-600'
                                  : 'text-slate-600'
                            }`}
                          >
                            {dl.detailLabel}
                          </div>
                          {onExtendJobDeadline && (dl.status === 'expired' || dl.status === 'urgent') && (
                            <button
                              type="button"
                              onClick={() => onExtendJobDeadline(j, addDaysFormatted(30))}
                              className="px-2 py-0.5 text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 rounded hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                            >
                              Gia hạn +30 ngày
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 5: ONLINE PAYMENT SYSTEM */}
      {section === 'billing' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {RECRUITMENT_PACKAGES.map((pkg) => {
              const selected = pkg.id === selectedPkgId;
              return (
                <div
                  key={pkg.id}
                  className={`viecai-card rounded-2xl p-6 border flex flex-col justify-between gap-6 ${
                    selected ? 'border-blue-600 ring-1 ring-blue-600' : 'border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">{pkg.audience}</div>
                    <h3 className="text-xl font-extrabold text-slate-900 dark:text-white">{pkg.name}</h3>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                        {pkg.priceVnd.toLocaleString('vi-VN')} ₫
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">/ {pkg.period}</span>
                    </div>
                    <ul className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                      {pkg.features.map((f, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedPkgId(pkg.id)}
                    className={`w-full py-2.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      selected
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {selected ? 'Đang chọn gói này' : 'Chọn gói dịch vụ'}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="viecai-card rounded-2xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7 space-y-4">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Cổng thanh toán trực tuyến bảo mật</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Chọn phương thức thanh toán tiện lợi tại Việt Nam — kích hoạt gói tuyển dụng ngay lập tức và tự động lưu biên lai điện tử.
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {(
                  [
                    ['vietqr', 'VietQR 24/7'],
                    ['vnpay', 'VNPay QR'],
                    ['momo', 'Ví MoMo'],
                    ['card', 'Thẻ Visa / JCB'],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setPaymentMethod(m)}
                    className={`px-3 py-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      paymentMethod === m
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-950 dark:text-blue-200'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-400">Gói dịch vụ</span>
                <span className="font-bold text-slate-900 dark:text-white">{selectedPackage.name}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-400">Phương thức</span>
                <span className="font-semibold text-slate-900 dark:text-white uppercase">{paymentMethod}</span>
              </div>

              {/* Promo Voucher Input */}
              <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-slate-300 inline-flex items-center gap-1">
                    <Ticket className="w-3.5 h-3.5 text-amber-600" />
                    Mã Voucher ưu đãi
                  </span>
                  <div className="flex items-center gap-1">
                    {['VIECAI20', 'PRO500K'].map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleApplyVoucher(code)}
                        className="px-1.5 py-0.5 text-[10px] font-mono font-bold rounded bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 hover:bg-amber-200 cursor-pointer"
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={voucherInput}
                    onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                    placeholder="Nhập mã (VD: VIECAI20)"
                    className="flex-1 px-3 py-1.5 text-xs font-mono uppercase bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyVoucher()}
                    className="px-3 py-1.5 bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 cursor-pointer shrink-0"
                  >
                    Áp dụng
                  </button>
                </div>
                {voucherFeedback && (
                  <div
                    className={`text-[11px] font-medium ${
                      voucherFeedback.ok
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-red-600 dark:text-red-400'
                    }`}
                  >
                    {voucherFeedback.text}
                  </div>
                )}
              </div>

              {voucherCheck.valid && (
                <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 font-mono">
                  <span>Giảm giá Voucher ({voucherCheck.voucher?.code})</span>
                  <span className="font-bold">-{voucherCheck.discountVnd.toLocaleString('vi-VN')} ₫</span>
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">Tổng thanh toán (gồm VAT 8%)</span>
                <span className="text-lg font-extrabold font-mono tabular-nums text-blue-700 dark:text-blue-400">
                  {(voucherCheck.valid ? voucherCheck.finalAmountVnd : selectedPackage.priceVnd).toLocaleString('vi-VN')} ₫
                </span>
              </div>

              <button
                type="button"
                onClick={handleCheckout}
                disabled={processingPay}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
              >
                {paymentMethod === 'card' ? (
                  <CreditCard className="w-4 h-4" />
                ) : (
                  <QrCode className="w-4 h-4" />
                )}
                {processingPay ? 'Đang xác nhận giao dịch...' : 'Xác nhận thanh toán trực tuyến'}
              </button>

              {latestReceipt && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-950 space-y-1.5">
                  <div className="font-bold flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      Thanh toán thành công!
                    </span>
                    <button
                      type="button"
                      onClick={() => setVatInvoicePayment(latestReceipt)}
                      className="px-2 py-1 rounded bg-emerald-700 text-white text-[11px] font-bold hover:bg-emerald-800 cursor-pointer"
                    >
                      Xuất VAT PDF
                    </button>
                  </div>
                  <div className="font-mono">Mã GD: {latestReceipt.transactionRef}</div>
                </div>
              )}
            </div>
          </div>

          {payments.length > 0 && (
            <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Lịch sử giao dịch & Hóa đơn VAT ({payments.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                      <th className="py-2 pr-4 font-semibold">Mã giao dịch</th>
                      <th className="py-2 pr-4 font-semibold">Gói dịch vụ</th>
                      <th className="py-2 pr-4 font-semibold">Cổng TT</th>
                      <th className="py-2 pr-4 font-semibold">Trạng thái</th>
                      <th className="py-2 pr-4 text-right font-semibold">Số tiền</th>
                      <th className="py-2 text-right font-semibold">Hóa đơn</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-700 dark:text-slate-300">{p.transactionRef}</td>
                        <td className="py-2.5 pr-4 font-medium text-xs text-slate-900 dark:text-white">{p.packageName}</td>
                        <td className="py-2.5 pr-4 text-xs uppercase text-slate-600 dark:text-slate-400">{p.method}</td>
                        <td className="py-2.5 pr-4 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                          {p.status === 'paid' ? 'Đã thanh toán' : p.status}
                        </td>
                        <td className="py-2.5 pr-4 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                          {p.amountVnd.toLocaleString('vi-VN')} ₫
                        </td>
                        <td className="py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => setVatInvoicePayment(p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                          >
                            <FileCheck2 className="w-3.5 h-3.5" />
                            VAT PDF
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Interview Scheduler Modal */}
      {schedulingApp && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveSchedule}
            className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Đặt lịch phỏng vấn tự động</h3>
                <p className="text-xs text-slate-500">
                  {schedulingApp.candidateName} · {schedulingApp.jobTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSchedulingApp(null)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">
                Chọn nhanh 3 khung giờ rảnh gợi ý (1 chạm)
              </label>
              <div className="grid grid-cols-1 gap-1.5">
                {smartSlots.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setSchDateTime(slot)}
                    className={`text-left px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                      schDateTime === slot
                        ? 'bg-blue-50 border-blue-600 text-blue-800 font-bold'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-blue-400'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Thời gian phỏng vấn *</label>
              <input
                type="text"
                required
                value={schDateTime}
                onChange={(e) => setSchDateTime(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hình thức</label>
              <select
                value={schMode}
                onChange={(e) => setSchMode(e.target.value as 'online_meet' | 'onsite')}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
              >
                <option value="online_meet">Phỏng vấn Online (Google Meet / Zoom)</option>
                <option value="onsite">Phỏng vấn trực tiếp tại văn phòng</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {schMode === 'online_meet' ? 'Đường dẫn phòng họp' : 'Địa chỉ văn phòng'} *
              </label>
              <input
                type="text"
                required
                value={schLocation}
                onChange={(e) => setSchLocation(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Lời nhắn gửi ứng viên</label>
              <textarea
                rows={2}
                value={schNotes}
                onChange={(e) => setSchNotes(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={savingSch}
                className="flex-1 py-2.5 bg-blue-700 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
              >
                {savingSch ? 'Đang gửi thư mời...' : 'Đặt lịch & Nhắc trước 30p'}
              </button>
              <a
                href={buildGoogleCalendarUrl({
                  title: schedulingApp.jobTitle,
                  companyName: schedulingApp.companyName || companyName,
                  candidateName: schedulingApp.candidateName,
                  scheduledAtText: schDateTime,
                  locationOrLink: schLocation,
                  notes: schNotes,
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1 px-3 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Google Cal
              </a>
              <button
                type="button"
                onClick={() =>
                  downloadInterviewIcs({
                    title: schedulingApp.jobTitle,
                    companyName: schedulingApp.companyName || companyName,
                    candidateName: schedulingApp.candidateName,
                    scheduledAtText: schDateTime,
                    locationOrLink: schLocation,
                    notes: schNotes,
                  })
                }
                className="inline-flex items-center justify-center gap-1 px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                .ics
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Printable VAT 8% Invoice Modal */}
      <VatInvoiceModal
        payment={vatInvoicePayment}
        defaultTaxCode={taxCode || '0316892451'}
        defaultEmail={userProfile?.email || 'ketoan@doanhnghiep.vn'}
        onClose={() => setVatInvoicePayment(null)}
      />

      {/* HR Copilot Explainable AI Screening Modal */}
      {copilotApp && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <Sparkles className="w-3.5 h-3.5" />
                  HR Copilot · Sàng lọc AI Giải thích được (Explainable Screening)
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {copilotApp.candidateName} — {copilotApp.jobTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCopilotApp(null)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {copilotLoading ? (
              <div className="py-14 text-center space-y-3">
                <Loader2 className="w-8 h-8 animate-spin text-emerald-700 mx-auto" />
                <div className="text-sm font-semibold text-slate-900 dark:text-white">
                  HR Copilot AI đang đọc sâu CV & đối chiếu JD...
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tạo 3 điểm mạnh, 2 điểm rủi ro cần hỏi kỹ, 5 câu hỏi phỏng vấn riêng và thư phản hồi lịch sự.
                </p>
              </div>
            ) : copilotError ? (
              <div className="p-4 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300">
                {copilotError}
              </div>
            ) : copilotResult ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Khuyến nghị từ HR Copilot</div>
                    <div className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                      {copilotResult.recommendation === 'invite_interview'
                        ? 'Khuyến nghị: Mời phỏng vấn ngay'
                        : copilotResult.recommendation === 'consider'
                          ? 'Khuyến nghị: Cân nhắc & kiểm chứng thêm'
                          : 'Khuyến nghị: Chưa phù hợp ở thời điểm này'}
                    </div>
                  </div>
                  <div className="text-2xl font-extrabold font-mono text-emerald-700 dark:text-emerald-400">
                    {copilotResult.score}/100
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-xl space-y-2">
                    <div className="font-bold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                      3 Điểm mạnh nổi bật
                    </div>
                    <ul className="space-y-1.5 text-slate-700 dark:text-slate-200 list-disc pl-4">
                      {copilotResult.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-4 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 rounded-xl space-y-2">
                    <div className="font-bold text-amber-900 dark:text-amber-300 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                      Điểm rủi ro cần hỏi kỹ
                    </div>
                    <ul className="space-y-1.5 text-slate-700 dark:text-slate-200 list-disc pl-4">
                      {copilotResult.risks.map((r, i) => (
                        <li key={i}>{r}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="font-bold text-slate-900 dark:text-white">
                    Bộ câu hỏi phỏng vấn thiết kế riêng cho {copilotApp.candidateName}
                  </div>
                  <ol className="list-decimal pl-4 space-y-1.5 text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
                    {copilotResult.customInterviewQuestions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ol>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">
                      Thư phản hồi từ chối lịch sự (Anti-Ghosting 1 chạm)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(copilotResult.politeRejectionDraft).catch(() => {});
                        setCopiedRejection(true);
                        window.setTimeout(() => setCopiedRejection(false), 2000);
                      }}
                      className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold hover:underline cursor-pointer"
                    >
                      {copiedRejection ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedRejection ? 'Đã sao chép' : 'Sao chép thư'}
                    </button>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {copilotResult.politeRejectionDraft}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      const app = copilotApp;
                      setCopilotApp(null);
                      setSchedulingApp(app);
                    }}
                    className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Đặt lịch phỏng vấn ngay
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const app = copilotApp;
                      setCopilotApp(null);
                      void onStartChatFromApplication(app);
                    }}
                    className="px-4 py-2 bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Mở Chat gửi phản hồi
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}

      {/* AI Formal Offer Letter Generator Modal */}
      {offerModal.open && (
        <OfferLetterModal
          application={offerModal.app}
          defaultCompanyName={companyName}
          onClose={() => setOfferModal({ open: false, app: null })}
          onMarkOffered={async (app) => {
            await onUpdateApplicationStatus(app, 'offered');
          }}
        />
      )}

      {/* Side-by-Side Candidate Comparison Matrix Modal */}
      {compareModalOpen && (
        <CandidateCompareModal
          applications={employerApplications.filter((a) => compareAppIds.includes(a.id))}
          scorecards={scorecards}
          statusLabels={APP_STATUS_LABELS}
          onClose={() => setCompareModalOpen(false)}
          onSchedule={(app) => setSchedulingApp(app)}
          onOffer={(app) => setOfferModal({ open: true, app })}
          onChat={(app) => {
            void onStartChatFromApplication(app);
          }}
        />
      )}

      {/* Interview Scorecard & Internal Team Notes Modal */}
      {scorecardApp && (
        <InterviewScorecardModal
          application={scorecardApp}
          initialData={scorecards[scorecardApp.id]}
          defaultAuthor={userProfile?.displayName || 'HR / Tech Lead'}
          onSave={handleSaveScorecard}
          onClose={() => setScorecardApp(null)}
        />
      )}

      {/* HR Quick Message Templates Modal */}
      {templateApp && (
        <QuickTemplatesModal
          application={templateApp}
          onClose={() => setTemplateApp(null)}
          onOpenChat={(app) => {
            void onStartChatFromApplication(app);
          }}
        />
      )}
    </div>
  );
};
