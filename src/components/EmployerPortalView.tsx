import React, { useMemo, useState } from 'react';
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

interface EmployerPortalViewProps {
  userProfile: UserProfile | null;
  employerJobs: Job[];
  employerApplications: ApplicationRecord[];
  payments: PaymentRecord[];
  talentUnlocks: TalentUnlockRecord[];
  interviewSchedules: InterviewSchedule[];
  videoScreenings: VideoScreeningSet[];
  onRequireAuth: () => void;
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
  employerJobs,
  employerApplications,
  payments,
  talentUnlocks,
  interviewSchedules,
  videoScreenings,
  onRequireAuth,
  onPostJob,
  onUpdateApplicationStatus,
  onStartChatFromApplication,
  onCheckoutPackage,
  onUnlockTalent,
  onScheduleInterview,
  onCreateVideoScreening,
  onSubmitTaxVerification,
}) => {
  const [section, setSection] = useState<
    'applicants' | 'headhunt' | 'video-screen' | 'post' | 'billing'
  >('applicants');
  const [atsMode, setAtsMode] = useState<'list' | 'kanban'>('list');

  // AI Candidate Screening Filters
  const [minAiScore, setMinAiScore] = useState(0);
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationRecord['status']>('all');
  const [candidateSearch, setCandidateSearch] = useState('');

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
        if (q) {
          const hay = `${a.candidateName} ${a.jobTitle} ${(a.candidateSkills || []).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.aiMatchScore - a.aiMatchScore);
  }, [employerApplications, minAiScore, statusFilter, candidateSearch]);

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

  const handleCheckout = async () => {
    if (!userProfile) {
      onRequireAuth();
      return;
    }
    setProcessingPay(true);
    try {
      const receipt = await onCheckoutPackage({
        packageId: selectedPackage.id,
        packageName: selectedPackage.name,
        amountVnd: selectedPackage.priceVnd,
        method: paymentMethod,
      });
      setLatestReceipt(receipt);
    } finally {
      setProcessingPay(false);
    }
  };

  if (!userProfile) {
    return (
      <div className="viecai-card rounded-2xl p-12 text-center space-y-4">
        <Briefcase className="w-10 h-10 text-blue-700 dark:text-blue-400 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Cổng Nhà tuyển dụng · ATS Kanban & Headhunt AI</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Đăng nhập 1 chạm để quản lý quy trình tuyển dụng ATS, tìm kiếm nhân tài chủ động bằng ngôn ngữ tự nhiên AI, phỏng vấn video bất đồng bộ và xác thực MST doanh nghiệp.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="px-5 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 shadow-sm shadow-blue-900/20 cursor-pointer"
        >
          Đăng nhập Nhà tuyển dụng
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Cổng Nhà tuyển dụng Pro (ATS & Headhunt AI)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Lọc hồ sơ AI theo Kanban, hẹn lịch phỏng vấn tự động, săn nhân tài chủ động, sàng lọc video bất đồng bộ và thanh toán trực tuyến.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg self-start">
          {(
            [
              ['applicants', `ATS & Lọc CV (${employerApplications.length})`],
              ['headhunt', 'Headhunt AI'],
              ['video-screen', `Video Screening (${videoScreenings.length})`],
              ['post', `Đăng tin & MST (${employerJobs.length})`],
              ['billing', 'Gói & Thanh toán'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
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

      {/* SECTION 1: ATS Pipeline (List / Kanban) + HR Copilot + Anti-Ghosting SLA */}
      {section === 'applicants' && (
        <div className="space-y-5">
          {employerApplications.filter((a) => a.status === 'pending').length > 0 && (
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-amber-950 dark:text-amber-200">
                <Clock className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                <span>
                  <strong>Cam kết Anti-Ghosting SLA 48h:</strong> Bạn có{' '}
                  <strong className="font-mono">
                    {employerApplications.filter((a) => a.status === 'pending').length}
                  </strong>{' '}
                  hồ sơ mới nộp đang chờ phản hồi. Duy trì tỷ lệ phản hồi &ge;90% để giữ huy hiệu <em>HR Phản hồi siêu tốc</em>.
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

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Tìm ứng viên / kỹ năng
              </label>
              <input
                type="text"
                value={candidateSearch}
                onChange={(e) => setCandidateSearch(e.target.value)}
                placeholder="Tên ứng viên, React, Golang..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Trạng thái tuyển dụng
              </label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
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
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Ngưỡng lọc AI:{' '}
                <span className="font-mono tabular-nums text-emerald-700">{minAiScore}%</span>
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
            <div className="md:col-span-2 flex justify-end">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setAtsMode('list')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    atsMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  Danh sách
                </button>
                <button
                  type="button"
                  onClick={() => setAtsMode('kanban')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                    atsMode === 'kanban' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  <KanbanSquare className="w-3.5 h-3.5" />
                  Kanban
                </button>
              </div>
            </div>
          </div>

          {interviewSchedules.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-emerald-700" />
                Lịch phỏng vấn đã đặt ({interviewSchedules.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {interviewSchedules.slice(0, 6).map((s) => (
                  <div key={s.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                    <div className="font-bold text-slate-900">{s.candidateName}</div>
                    <div className="text-slate-600 truncate">{s.jobTitle}</div>
                    <div className="font-mono text-emerald-700 font-semibold">{s.scheduledAt}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {filteredApps.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="text-sm font-semibold text-slate-900">Chưa có hồ sơ ứng tuyển nào khớp bộ lọc</div>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Hãy đăng tin tuyển dụng mới hoặc sử dụng tab Headhunt AI để chủ động tìm kiếm ứng viên đã xác thực kỹ năng.
              </p>
              <div className="flex justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSection('post')}
                  className="px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 cursor-pointer"
                >
                  Đăng tin tuyển dụng
                </button>
                <button
                  type="button"
                  onClick={() => setSection('headhunt')}
                  className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 cursor-pointer"
                >
                  Săn nhân tài Headhunt AI
                </button>
              </div>
            </div>
          ) : atsMode === 'list' ? (
            <div className="space-y-4">
              {filteredApps.map((app) => {
                const isTerminal = app.status === 'offered' || app.status === 'rejected';
                return (
                  <div
                    key={app.id}
                    className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                  >
                    <div className="space-y-2 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h3 className="text-base font-bold text-slate-900">{app.candidateName}</h3>
                        <span className="text-xs text-slate-500">{app.candidateEmail}</span>
                        <span className="text-xs font-bold font-mono tabular-nums text-emerald-700">
                          Điểm tương thích AI: {app.aiMatchScore}%
                        </span>
                      </div>
                      <div className="text-xs text-slate-600">
                        Ứng tuyển vị trí: <strong className="text-slate-900">{app.jobTitle}</strong> · CV: {app.cvTitle}
                      </div>
                      {app.candidateSkills && app.candidateSkills.length > 0 && (
                        <div className="text-xs text-slate-500">
                          Kỹ năng: {app.candidateSkills.join(' · ')}
                        </div>
                      )}
                      {app.aiMatchReasons && app.aiMatchReasons.length > 0 && (
                        <div className="text-xs text-emerald-900 bg-emerald-50/70 border border-emerald-200/70 rounded-lg px-3 py-2">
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
                        className="px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-lg disabled:bg-slate-100 disabled:text-slate-500"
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
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        HR Copilot AI
                      </button>

                      <button
                        type="button"
                        onClick={() => setSchedulingApp(app)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg hover:bg-emerald-100 cursor-pointer"
                      >
                        <CalendarClock className="w-3.5 h-3.5 text-emerald-700" />
                        Đặt lịch PV
                      </button>

                      <button
                        type="button"
                        onClick={() => onStartChatFromApplication(app)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Chat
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {rankedTalents.map(({ talent, matchScore, reason }) => {
              const unlocked = unlockedSet.has(talent.id);
              return (
                <div
                  key={talent.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start gap-3.5">
                      <SafeImage
                        src={talent.avatar}
                        alt={unlocked ? talent.fullName : talent.maskedName}
                        className="w-14 h-14 rounded-full object-cover border border-slate-200 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="text-base font-bold text-slate-900 truncate">
                            {unlocked ? talent.fullName : talent.maskedName}
                          </h3>
                          <span className="text-xs font-mono font-bold text-emerald-700 shrink-0">
                            AI {matchScore}%
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-slate-700 mt-0.5">{talent.roleTitle}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {talent.location} · {talent.experienceYears} năm KN · Kỳ vọng {talent.expectedSalary}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">{talent.summary}</p>
                    <div className="text-xs text-slate-500">Kỹ năng: {talent.skills.join(' · ')}</div>
                    <div className="text-xs text-emerald-900 bg-emerald-50/70 border border-emerald-200/70 rounded-lg px-3 py-2">
                      {reason}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                    {unlocked ? (
                      <div className="text-xs space-y-0.5">
                        <div className="font-semibold text-emerald-800 inline-flex items-center gap-1">
                          <Unlock className="w-3.5 h-3.5" /> Đã mở khóa liên hệ
                        </div>
                        <div className="font-mono text-slate-800">
                          {talent.phone} · {talent.email}
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-slate-500 inline-flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 text-slate-400" />
                        Thông tin liên hệ đang bảo mật
                      </div>
                    )}

                    {!unlocked && (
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
                <label className="block text-xs font-semibold text-slate-700 mb-1">Hạn nộp hồ sơ</label>
                <input
                  type="text"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-lg"
                />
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

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={posting}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                {posting ? 'Đang xuất bản tin...' : 'Xuất bản tin tuyển dụng'}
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
                  {employerJobs.map((j) => (
                    <div key={j.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-1">
                      <div className="text-xs font-bold text-slate-900">{j.title}</div>
                      <div className="text-[11px] text-slate-500">
                        {j.location} · <span className="font-mono text-emerald-700">{j.salaryLabel}</span>
                      </div>
                    </div>
                  ))}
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

            <div className="lg:col-span-5 bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-400">Gói dịch vụ</span>
                <span className="font-bold text-slate-900 dark:text-white">{selectedPackage.name}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600 dark:text-slate-400">Phương thức</span>
                <span className="font-semibold text-slate-900 dark:text-white uppercase">{paymentMethod}</span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-200 dark:border-slate-800">
                <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">Tổng thanh toán (đã gồm VAT)</span>
                <span className="text-lg font-extrabold font-mono tabular-nums text-blue-700 dark:text-blue-400">
                  {selectedPackage.priceVnd.toLocaleString('vi-VN')} ₫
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
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-950 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                    Thanh toán thành công!
                  </div>
                  <div className="font-mono">Mã GD: {latestReceipt.transactionRef}</div>
                </div>
              )}
            </div>
          </div>

          {payments.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h3 className="text-base font-bold text-slate-900">Lịch sử giao dịch của bạn</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2 pr-4 font-semibold">Mã giao dịch</th>
                      <th className="py-2 pr-4 font-semibold">Gói dịch vụ</th>
                      <th className="py-2 pr-4 font-semibold">Cổng TT</th>
                      <th className="py-2 pr-4 font-semibold">Trạng thái</th>
                      <th className="py-2 text-right font-semibold">Số tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payments.map((p) => (
                      <tr key={p.id}>
                        <td className="py-2.5 pr-4 font-mono text-xs text-slate-700">{p.transactionRef}</td>
                        <td className="py-2.5 pr-4 font-medium text-slate-900">{p.packageName}</td>
                        <td className="py-2.5 pr-4 text-xs uppercase text-slate-600">{p.method}</td>
                        <td className="py-2.5 pr-4 text-xs font-semibold text-emerald-700">
                          {p.status === 'paid' ? 'Đã thanh toán' : p.status}
                        </td>
                        <td className="py-2.5 text-right font-mono tabular-nums font-bold text-slate-900">
                          {p.amountVnd.toLocaleString('vi-VN')} ₫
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

            <button
              type="submit"
              disabled={savingSch}
              className="w-full py-2.5 bg-blue-700 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              {savingSch ? 'Đang gửi thư mời...' : 'Xác nhận đặt lịch & Gửi thông báo ứng viên'}
            </button>
          </form>
        </div>
      )}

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
    </div>
  );
};
