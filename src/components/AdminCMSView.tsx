import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import {
  ShieldAlert,
  ShieldCheck,
  Database,
  CheckCircle2,
  UserPlus,
  Trash2,
  Building2,
  Clock,
  AlertTriangle,
  BellRing,
  Sparkles,
  CalendarPlus,
  Ban,
  Package,
  Zap,
  Ticket,
  FileCheck2,
} from 'lucide-react';
import {
  AdminRecord,
  AnalyticsDay,
  ApplicationRecord,
  Company,
  EmployerApprovalStatus,
  Job,
  PaymentRecord,
  UserProfile,
} from '../types';
import { RECRUITMENT_PACKAGES } from '../data/seedData';
import {
  DAY_MS,
  evaluateEmployerPackage,
  GRACE_EXTENSION_DAYS,
  MAX_GRACE_EXTENSIONS,
} from '../utils/employerPackages';
import { BotAlertsPanel } from './BotAlertsPanel';
import {
  loadPromoVouchers,
  PromoVoucher,
  savePromoVouchers,
} from '../utils/promoVouchers';
import { VatInvoiceModal } from './VatInvoiceModal';

interface AdminCMSViewProps {
  demoCatalog: boolean;
  isFixtureJob: (job: Job) => boolean;
  isFixtureCompany: (company: Company) => boolean;
  isAdmin: boolean;
  analytics: AnalyticsDay[];
  allUsers: UserProfile[];
  adminRecords: AdminRecord[];
  allJobs: Job[];
  allCompanies: Company[];
  allApplications: ApplicationRecord[];
  allPayments: PaymentRecord[];
  onResetDemoCatalog: () => Promise<void>;
  onUpdateJobStatus: (job: Job, status: Job['status']) => Promise<void>;
  onToggleCompanyVerified: (company: Company) => Promise<void>;
  onGrantAdmin: (payload: {
    uid: string;
    email: string;
    displayName: string;
    adminLevel: AdminRecord['adminLevel'];
  }) => Promise<void>;
  onRevokeAdmin: (uid: string) => Promise<void>;
  onRefundPayment: (payment: PaymentRecord) => Promise<void>;
  onApproveEmployer: (user: UserProfile, status: EmployerApprovalStatus) => Promise<void>;
  onAssignEmployerPackage: (user: UserProfile, packageId: string) => Promise<void>;
  onExtendEmployerGrace: (user: UserProfile) => Promise<void>;
  onNotifyEmployerExpired: (user: UserProfile) => Promise<void>;
  onPushExpirySummaryToAdmin: (summaryText: string) => Promise<void>;
}

function buildDemoEmployers(): UserProfile[] {
  const now = Date.now();
  return [
    {
      uid: 'demo_emp_pending',
      email: 'hr@finpay.vn',
      displayName: 'Nguyễn Minh Quân',
      role: 'employer',
      companyName: 'FinPay Vietnam JSC',
      location: 'TP. Hồ Chí Minh',
      onboardingCompleted: true,
      plan: 'free',
      employerApprovalStatus: 'pending',
      approvalRequestedAtMs: now - 2 * 3600 * 1000,
      packageId: 'pkg_trial',
      packageName: 'Gói Khởi Động (Dùng thử)',
      maxJobSlots: 2,
      packageStartsAtMs: now,
      packageExpiresAtMs: now + 14 * DAY_MS,
      graceExtensionsUsed: 0,
      expiryNotified: false,
    },
    {
      uid: 'demo_emp_expiring',
      email: 'talent@saigoncloud.vn',
      displayName: 'Nguyễn Phương Thảo',
      role: 'employer',
      companyName: 'SaigonCloud Technologies',
      location: 'TP. Hồ Chí Minh',
      onboardingCompleted: true,
      plan: 'pro',
      employerApprovalStatus: 'approved',
      packageId: 'pkg_pro',
      packageName: 'Gói Chuyên Nghiệp AI (Growth)',
      maxJobSlots: 15,
      packageStartsAtMs: now - 58 * DAY_MS,
      packageExpiresAtMs: now + 2 * DAY_MS,
      graceExtensionsUsed: 0,
      expiryNotified: false,
    },
    {
      uid: 'demo_emp_expired_grace',
      email: 'tuyendung@novacraft.studio',
      displayName: 'Lê Ngọc Linh',
      role: 'employer',
      companyName: 'NovaCraft Product Studio',
      location: 'Đà Nẵng',
      onboardingCompleted: true,
      plan: 'pro',
      employerApprovalStatus: 'approved',
      packageId: 'pkg_starter',
      packageName: 'Gói Tăng Tốc (Starter)',
      maxJobSlots: 5,
      packageStartsAtMs: now - 35 * DAY_MS,
      packageExpiresAtMs: now - 1 * DAY_MS,
      graceExtensionsUsed: 1,
      expiryNotified: false,
    },
  ];
}

export const AdminCMSView: React.FC<AdminCMSViewProps> = ({
  demoCatalog,
  isFixtureJob,
  isFixtureCompany,
  isAdmin,
  analytics,
  allUsers,
  adminRecords,
  allJobs,
  allCompanies,
  allApplications,
  allPayments,
  onResetDemoCatalog,
  onUpdateJobStatus,
  onToggleCompanyVerified,
  onGrantAdmin,
  onRevokeAdmin,
  onRefundPayment,
  onApproveEmployer,
  onAssignEmployerPackage,
  onExtendEmployerGrace,
  onNotifyEmployerExpired,
  onPushExpirySummaryToAdmin,
}) => {
  const [cmsTab, setCmsTab] = useState<'employers' | 'analytics' | 'jobs' | 'users' | 'payments'>(
    'employers'
  );
  const [empFilter, setEmpFilter] = useState<'all' | 'pending' | 'alerts' | 'active'>('all');
  const [seeding, setSeeding] = useState(false);
  const [seedDone, setSeedDone] = useState(false);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [employerBannerMsg, setEmployerBannerMsg] = useState<string | null>(null);
  const [pushingAlerts, setPushingAlerts] = useState(false);

  // Local interactive state for demo sandbox employers when Firestore has < 2 employers
  const [demoEmployers, setDemoEmployers] = useState<UserProfile[]>(() => buildDemoEmployers());

  // Add Admin Form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminLevel, setNewAdminLevel] = useState<AdminRecord['adminLevel']>('moderator');
  const [adminActionMsg, setAdminActionMsg] = useState<string | null>(null);

  const realEmployers = useMemo(
    () =>
      allUsers.filter(
        (u) =>
          u.role === 'employer' ||
          Boolean(u.companyName?.trim()) ||
          Boolean(u.employerApprovalStatus)
      ),
    [allUsers]
  );

  const employerAccounts = useMemo(() => {
    const taggedReal = realEmployers.map((u) => ({ user: u, isDemo: false }));
    if (!demoCatalog) return taggedReal;
    return [
      ...demoEmployers.map((u) => ({ user: u, isDemo: true })),
    ];
  }, [realEmployers, demoEmployers, demoCatalog]);

  const evaluatedEmployers = useMemo(() => {
    return employerAccounts.map(({ user, isDemo }) => {
      const jobCount = allJobs.filter(
        (j) => j.employerId === user.uid && j.status === 'active'
      ).length;
      const demoSlotFallback = isDemo
        ? user.uid === 'demo_emp_expiring'
          ? 11
          : user.uid === 'demo_emp_expired_grace'
            ? 5
            : 0
        : jobCount;
      const snap = evaluateEmployerPackage(user, demoSlotFallback, false);
      return { user, isDemo, snap };
    });
  }, [employerAccounts, allJobs]);

  const alertEmployers = useMemo(
    () =>
      evaluatedEmployers.filter(
        ({ snap }) =>
          snap.approvalStatus === 'pending' ||
          snap.lifecycleStatus === 'expiring_soon' ||
          snap.lifecycleStatus === 'grace_active' ||
          snap.lifecycleStatus === 'expired_can_extend' ||
          snap.lifecycleStatus === 'expired_final'
      ),
    [evaluatedEmployers]
  );

  const expiringOrExpiredList = useMemo(
    () =>
      evaluatedEmployers.filter(
        ({ snap }) =>
          snap.lifecycleStatus === 'expiring_soon' ||
          snap.lifecycleStatus === 'grace_active' ||
          snap.lifecycleStatus === 'expired_can_extend' ||
          snap.lifecycleStatus === 'expired_final'
      ),
    [evaluatedEmployers]
  );

  const filteredEmployers = useMemo(() => {
    return evaluatedEmployers.filter(({ snap }) => {
      if (empFilter === 'pending') return snap.approvalStatus === 'pending';
      if (empFilter === 'alerts') {
        return (
          snap.lifecycleStatus === 'expiring_soon' ||
          snap.lifecycleStatus === 'grace_active' ||
          snap.lifecycleStatus === 'expired_can_extend' ||
          snap.lifecycleStatus === 'expired_final'
        );
      }
      if (empFilter === 'active') {
        return snap.approvalStatus === 'approved' && snap.lifecycleStatus === 'active';
      }
      return true;
    });
  }, [evaluatedEmployers, empFilter]);

  const totals = useMemo(() => {
    const visits = analytics.reduce((acc, d) => acc + d.visits, 0);
    const unique = analytics.reduce((acc, d) => acc + d.uniqueVisitors, 0);
    const baseRevenue = analytics.reduce((acc, d) => acc + d.revenueVnd, 0);
    const liveRevenue = allPayments
      .filter((p) => p.status === 'paid')
      .reduce((acc, p) => acc + p.amountVnd, 0);
    const avgConversion =
      analytics.length > 0
        ? analytics.reduce((acc, d) => acc + d.conversionRate, 0) / analytics.length
        : 0;
    return {
      visits,
      unique,
      revenue: baseRevenue + liveRevenue,
      avgConversion,
      liveApps: allApplications.length + analytics.reduce((a, d) => a + d.applications, 0),
    };
  }, [analytics, allPayments, allApplications]);

  const chartData = useMemo(
    () =>
      analytics.map((d) => ({
        ...d,
        revenueMillions: Number((d.revenueVnd / 1_000_000).toFixed(1)),
      })),
    [analytics]
  );

  if (!isAdmin) {
    return (
      <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-red-600 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          Khu vực giới hạn — Chỉ Quản trị viên (Admin CMS)
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
          Tài khoản hiện tại không có quyền quản trị. Hệ thống phân quyền RBAC trên Firestore chặn toàn bộ truy cập đọc/ghi dữ liệu thống kê và duyệt tài khoản doanh nghiệp từ người dùng không được cấp quyền.
        </p>
      </div>
    );
  }

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onResetDemoCatalog();
      setSeedDone(true);
    } finally {
      setSeeding(false);
    }
  };

  const handleOneClickApprove = async (
    user: UserProfile,
    status: EmployerApprovalStatus,
    isDemo: boolean
  ) => {
    setEmployerBannerMsg(null);
    if (isDemo) {
      const now = Date.now();
      setDemoEmployers((prev) =>
        prev.map((d) =>
          d.uid === user.uid
            ? {
                ...d,
                employerApprovalStatus: status,
                packageExpiresAtMs:
                  status === 'approved' && !d.packageExpiresAtMs
                    ? now + 14 * DAY_MS
                    : d.packageExpiresAtMs,
              }
            : d
        )
      );
      setEmployerBannerMsg(
        status === 'approved'
          ? `Đã duyệt nhanh 1 chạm tài khoản "${user.companyName || user.displayName}" (Sandbox).`
          : `Đã chuyển trạng thái từ chối cho "${user.companyName || user.displayName}".`
      );
      return;
    }
    setBusyUid(user.uid);
    try {
      await onApproveEmployer(user, status);
      setEmployerBannerMsg(
        status === 'approved'
          ? `Đã duyệt nhanh 1 chạm tài khoản "${user.companyName || user.displayName}" trên Firestore và gửi thông báo mở quyền đăng tin.`
          : `Đã cập nhật trạng thái từ chối cho "${user.companyName || user.displayName}".`
      );
    } finally {
      setBusyUid(null);
    }
  };

  const handlePackageAssign = async (
    user: UserProfile,
    packageId: string,
    isDemo: boolean
  ) => {
    const pkg = RECRUITMENT_PACKAGES.find((p) => p.id === packageId);
    if (!pkg) return;
    setEmployerBannerMsg(null);
    if (isDemo) {
      const now = Date.now();
      setDemoEmployers((prev) =>
        prev.map((d) =>
          d.uid === user.uid
            ? {
                ...d,
                plan: pkg.planTier,
                packageId: pkg.id,
                packageName: pkg.name,
                maxJobSlots: pkg.maxJobSlots,
                packageStartsAtMs: now,
                packageExpiresAtMs: now + pkg.durationDays * DAY_MS,
                graceExtensionsUsed: 0,
                expiryNotified: false,
              }
            : d
        )
      );
      setEmployerBannerMsg(
        `Đã cấp ${pkg.name} (${pkg.maxJobSlots} vị trí · ${pkg.durationDays} ngày) cho "${user.companyName || user.displayName}".`
      );
      return;
    }
    setBusyUid(user.uid);
    try {
      await onAssignEmployerPackage(user, packageId);
      setEmployerBannerMsg(
        `Đã kích hoạt ${pkg.name} (${pkg.maxJobSlots} vị trí · ${pkg.durationDays} ngày) cho "${user.companyName || user.displayName}".`
      );
    } finally {
      setBusyUid(null);
    }
  };

  const handleGraceExtend = async (user: UserProfile, isDemo: boolean) => {
    const currentUsed = user.graceExtensionsUsed ?? 0;
    setEmployerBannerMsg(null);

    if (currentUsed >= MAX_GRACE_EXTENSIONS) {
      if (isDemo) {
        setDemoEmployers((prev) =>
          prev.map((d) => (d.uid === user.uid ? { ...d, expiryNotified: true } : d))
        );
        setEmployerBannerMsg(
          `Tài khoản "${user.companyName || user.displayName}" đã dùng hết 2/2 lần gia hạn × 3 ngày. Hệ thống đã gửi thông báo HẾT HẠN GÓI chính thức.`
        );
        return;
      }
      setBusyUid(user.uid);
      try {
        await onNotifyEmployerExpired(user);
        setEmployerBannerMsg(
          `Đã gửi thông báo HẾT HẠN GÓI chính thức tới "${user.companyName || user.displayName}" và lưu vào lịch sử Admin.`
        );
      } finally {
        setBusyUid(null);
      }
      return;
    }

    if (isDemo) {
      const now = Date.now();
      const baseMs = Math.max(now, user.packageExpiresAtMs || now);
      const nextUsed = currentUsed + 1;
      setDemoEmployers((prev) =>
        prev.map((d) =>
          d.uid === user.uid
            ? {
                ...d,
                packageExpiresAtMs: baseMs + GRACE_EXTENSION_DAYS * DAY_MS,
                graceExtensionsUsed: nextUsed,
                expiryNotified: false,
              }
            : d
        )
      );
      setEmployerBannerMsg(
        `Đã gia hạn +${GRACE_EXTENSION_DAYS} ngày (Lần ${nextUsed}/${MAX_GRACE_EXTENSIONS}) cho "${user.companyName || user.displayName}".`
      );
      return;
    }

    setBusyUid(user.uid);
    try {
      await onExtendEmployerGrace(user);
      setEmployerBannerMsg(
        `Đã gia hạn +${GRACE_EXTENSION_DAYS} ngày (Lần ${currentUsed + 1}/${MAX_GRACE_EXTENSIONS}) cho "${user.companyName || user.displayName}" trên Firestore.`
      );
    } finally {
      setBusyUid(null);
    }
  };

  const handlePushAdminAlertNow = async () => {
    setPushingAlerts(true);
    try {
      const lines = expiringOrExpiredList.map(
        ({ user, snap }) =>
          `${user.companyName || user.displayName}: ${snap.statusLabel} (${snap.usedJobSlots}/${snap.maxJobSlots} vị trí)`
      );
      const summary =
        lines.length > 0
          ? lines.slice(0, 3).join(' · ')
          : 'Tất cả gói tuyển dụng hiện đang còn hạn hoạt động ổn định.';
      await onPushExpirySummaryToAdmin(summary);
      setEmployerBannerMsg('Đã đẩy thông báo cảnh báo hết hạn gói tuyển dụng vào hộp thư Admin.');
    } finally {
      setPushingAlerts(false);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdminUid.trim() || !newAdminEmail.trim()) return;
    setAdminActionMsg(null);
    await onGrantAdmin({
      uid: newAdminUid.trim(),
      email: newAdminEmail.trim(),
      displayName: newAdminName.trim() || newAdminEmail.trim(),
      adminLevel: newAdminLevel,
    });
    setNewAdminUid('');
    setNewAdminEmail('');
    setNewAdminName('');
    setAdminActionMsg('Đã cấp quyền quản trị viên thành công trên Firestore RBAC.');
  };

  return (
    <div className="space-y-3.5 sm:space-y-8">
      {/* Admin Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-2.5 sm:gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-blue-700 dark:text-blue-400 mb-0.5 sm:mb-1">
            <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            Super Admin RBAC · ViecAi.asia
          </div>
          <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Admin CMS · Duyệt NTD & Gói Vị Trí
          </h1>
          <p className="hidden sm:block text-sm text-slate-600 dark:text-slate-400 mt-1">
            Duyệt nhanh tài khoản nhà tuyển dụng 1 chạm, quản lý gói vị trí, cảnh báo sắp hết hạn và gia hạn tối đa 2 lần × 3 ngày.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center gap-2 sm:gap-2.5">
          {demoCatalog && <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold text-slate-800 dark:text-slate-200 bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Database className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            {seeding ? 'Đang đặt lại...' : seedDone ? 'Đã đặt lại dữ liệu mẫu trong bộ nhớ' : 'Đặt lại danh mục minh hoạ'}
          </button>}

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg overflow-x-auto no-scrollbar sm:flex-wrap max-w-full">
            {(
              [
                ['employers', 'Duyệt NTD & Gói', alertEmployers.length],
                ['analytics', 'Thống kê', 0],
                ['jobs', 'Duyệt tin & MST', 0],
                ['users', 'Admin RBAC', 0],
                ['payments', 'Giao dịch', 0],
              ] as const
            ).map(([key, label, badgeCount]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCmsTab(key)}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  cmsTab === key
                    ? 'bg-white dark:bg-[#0D1424] text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <span>{label}</span>
                {badgeCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-mono tabular-nums font-bold rounded bg-amber-500 text-slate-950">
                    {badgeCount}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 sm:gap-4">
        <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 sm:p-4 space-y-0.5 sm:space-y-1">
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">NTD chờ duyệt / Hạn</div>
          <div className="text-lg sm:text-2xl font-extrabold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {alertEmployers.length}
          </div>
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
            {expiringOrExpiredList.length} gói sắp/đã hết hạn
          </div>
        </div>
        <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 sm:p-4 space-y-0.5 sm:space-y-1">
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">Truy cập (7 ngày)</div>
          <div className="text-lg sm:text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
            {totals.visits.toLocaleString('vi-VN')}
          </div>
          <div className="text-[11px] sm:text-xs text-emerald-700 dark:text-emerald-400 font-mono tabular-nums">{analytics.length ? "Dữ liệu đang có" : "Chưa có thống kê"}</div>
        </div>
        <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 sm:p-4 space-y-0.5 sm:space-y-1">
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">Tổng ứng tuyển</div>
          <div className="text-lg sm:text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
            {totals.liveApps.toLocaleString('vi-VN')}
          </div>
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">Tin đang mở: {allJobs.filter(j => j.status === "active" && (demoCatalog || !isFixtureJob(j))).length}</div>
        </div>
        <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 sm:p-4 space-y-0.5 sm:space-y-1">
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">Chuyển đổi nộp CV</div>
          <div className="text-lg sm:text-2xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {totals.avgConversion.toFixed(1)}%
          </div>
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">Phễu tìm việc → Nộp CV</div>
        </div>
        <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 sm:p-4 space-y-0.5 sm:space-y-1 col-span-2 lg:col-span-1">
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Tổng doanh thu gói</div>
          <div className="text-lg sm:text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
            {(totals.revenue / 1_000_000).toFixed(1)} Tr ₫
          </div>
          <div className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">{allPayments.length} đơn trực tuyến</div>
        </div>
      </div>

      {/* TAB 0: 1-Click Employer Approval, Packages & 2x3-Day Grace Extensions */}
      {cmsTab === 'employers' && (
        <div className="space-y-3.5 sm:space-y-6">
          {/* Live Expiry & Approval Push Alert Center */}
          <div className="bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 rounded-xl sm:rounded-2xl p-3 sm:p-5 space-y-3 sm:space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
              <div className="flex items-start gap-2.5 sm:gap-3">
                <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                  <BellRing className="w-4 h-4 sm:w-5 sm:h-5 text-amber-700 dark:text-amber-400" />
                </div>
                <div>
                  <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
                    Cảnh báo Đẩy về Admin — Gói sắp hết hạn & Duyệt 1 chạm
                  </h2>
                  <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                    Quét hạn gói trước 5 ngày, hỗ trợ gia hạn tối đa 2 lần × 3 ngày trước khi khóa và gửi thông báo hết hạn.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handlePushAdminAlertNow}
                  disabled={pushingAlerts}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors shrink-0 cursor-pointer"
                >
                  <BellRing className="w-3.5 h-3.5" />
                  {pushingAlerts ? 'Đang đẩy...' : 'Đẩy cảnh báo về Admin'}
                </button>
              </div>
            </div>

            <BotAlertsPanel
              mode="admin"
              recipientLabel="Super Admin ViecAi.asia"
              defaultTitle={`Admin Alert: ${alertEmployers.length} NTD chờ duyệt / ${expiringOrExpiredList.length} gói sắp & đã hết hạn`}
              defaultMessage={`Hiện có ${expiringOrExpiredList.length} tài khoản NTD cần gia hạn (tối đa 2 lần × 3 ngày) hoặc vừa hết hạn gói trên ViecAi.asia. Vào Admin CMS để xử lý 1 chạm.`}
            />

            {expiringOrExpiredList.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {expiringOrExpiredList.map(({ user, isDemo, snap }) => (
                  <div
                    key={`alert_${user.uid}`}
                    className="p-3.5 rounded-xl bg-white dark:bg-[#0D1424] border border-amber-200/90 dark:border-amber-800/50 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {user.companyName || user.displayName}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                            snap.lifecycleStatus === 'expired_final'
                              ? 'bg-red-100 text-red-800 dark:bg-red-950/70 dark:text-red-300'
                              : snap.lifecycleStatus === 'expired_can_extend'
                                ? 'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                          }`}
                        >
                          {snap.lifecycleStatus === 'expired_final'
                            ? 'Hết hạn hoàn toàn'
                            : snap.lifecycleStatus === 'expired_can_extend'
                              ? 'Đã hết hạn'
                              : `Còn ${snap.daysRemaining} ngày`}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400">
                        {snap.packageName} · Vị trí: <strong className="font-mono tabular-nums">{snap.usedJobSlots}/{snap.maxJobSlots}</strong> · Hạn: <span className="font-mono tabular-nums">{snap.expiresDateFormatted}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Lượt gia hạn 3 ngày đã dùng: <strong className="font-mono tabular-nums text-slate-900 dark:text-slate-200">{snap.graceExtensionsUsed}/{MAX_GRACE_EXTENSIONS}</strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleGraceExtend(user, isDemo)}
                        disabled={busyUid === user.uid}
                        className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                          snap.canExtendGrace
                            ? 'bg-blue-700 hover:bg-blue-800 text-white'
                            : 'bg-red-600 hover:bg-red-700 text-white'
                        }`}
                      >
                        {snap.canExtendGrace ? (
                          <>
                            <CalendarPlus className="w-3.5 h-3.5" />
                            Gia hạn +3 ngày (Lần {snap.graceExtensionsUsed + 1}/2)
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-3.5 h-3.5" />
                            Gửi thông báo Hết hạn
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {employerBannerMsg && (
            <div className="flex items-center gap-2.5 p-3.5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-medium text-emerald-900 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{employerBannerMsg}</span>
            </div>
          )}

          {/* Package Tiers Overview */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {RECRUITMENT_PACKAGES.map((pkg) => (
              <div
                key={pkg.id}
                className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                    {pkg.name}
                  </div>
                  <span className="text-xs font-mono tabular-nums font-bold text-blue-700 dark:text-blue-400">
                    {(pkg.priceVnd / 1_000_000).toFixed(2)} Tr ₫
                  </span>
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                  Hạn mức: <strong className="font-mono tabular-nums">{pkg.maxJobSlots} vị trí</strong> · Thời hạn: <strong className="font-mono tabular-nums">{pkg.durationDays} ngày</strong> · Gia hạn Admin: <strong className="font-mono tabular-nums">2 × 3 ngày</strong>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{pkg.audience}</div>
              </div>
            ))}
          </div>

          {/* Main Employer Approval & Package Management Table */}
          <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  Danh sách Nhà tuyển dụng · Duyệt nhanh 1 chạm & Quản lý Gói ({filteredEmployers.length})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Chỉ tài khoản đã được duyệt 1 chạm và còn hạn mức vị trí/thời hạn gói mới được xuất bản tin tuyển dụng mới.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ['all', 'Tất cả'],
                    ['pending', 'Chờ duyệt 1 chạm'],
                    ['alerts', 'Sắp / Đã hết hạn'],
                    ['active', 'Đang hoạt động'],
                  ] as const
                ).map(([k, label]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setEmpFilter(k)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      empFilter === k
                        ? 'bg-blue-700 border-blue-700 text-white'
                        : 'bg-white dark:bg-[#090E1A] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {filteredEmployers.map(({ user, isDemo, snap }) => {
                const slotPct = Math.min(
                  100,
                  Math.round((snap.usedJobSlots / Math.max(1, snap.maxJobSlots)) * 100)
                );
                const isBusy = busyUid === user.uid;

                return (
                  <div
                    key={user.uid}
                    className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-[#090E1A]/60 space-y-4"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      {/* Identity & Approval Status */}
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                            {user.companyName || user.displayName}
                          </h3>
                          {isDemo && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                              Mô phỏng kiểm thử
                            </span>
                          )}
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                              snap.approvalStatus === 'approved'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : snap.approvalStatus === 'rejected'
                                  ? 'bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300'
                                  : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {snap.approvalStatus === 'approved'
                              ? 'Đã duyệt đăng tin'
                              : snap.approvalStatus === 'rejected'
                                ? 'Tạm từ chối'
                                : 'Chờ Admin duyệt 1 chạm'}
                          </span>
                        </div>
                        <div className="text-xs text-slate-600 dark:text-slate-400">
                          Đại diện: <strong className="text-slate-800 dark:text-slate-200">{user.displayName}</strong> · {user.email} · {user.location || 'Việt Nam'}
                        </div>
                      </div>

                      {/* 1-Click Approval Controls */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {snap.approvalStatus !== 'approved' ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleOneClickApprove(user, 'approved', isDemo)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs transition-colors cursor-pointer"
                          >
                            <Zap className="w-3.5 h-3.5" />
                            Duyệt nhanh 1 chạm
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleOneClickApprove(user, 'pending', isDemo)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold rounded-lg hover:border-amber-400 cursor-pointer"
                          >
                            Đưa về chờ duyệt
                          </button>
                        )}
                        {snap.approvalStatus !== 'rejected' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleOneClickApprove(user, 'rejected', isDemo)}
                            className="inline-flex items-center gap-1 px-3 py-2 bg-white dark:bg-[#0D1424] border border-red-200 dark:border-red-900/60 text-red-700 dark:text-red-400 text-xs font-semibold rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Từ chối
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Package Quota, Expiry & 2x3-Day Grace Extension Row */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-3 border-t border-slate-200/80 dark:border-slate-800">
                      {/* Quota Progress */}
                      <div className="lg:col-span-4 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {snap.packageName}
                          </span>
                          <span className="font-mono tabular-nums font-bold text-blue-700 dark:text-blue-400">
                            {snap.usedJobSlots}/{snap.maxJobSlots} vị trí
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              slotPct >= 90 ? 'bg-red-500' : slotPct >= 70 ? 'bg-amber-500' : 'bg-blue-600'
                            }`}
                            style={{ width: `${slotPct}%` }}
                          />
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Còn trống <strong className="font-mono tabular-nums">{snap.remainingSlots}</strong> vị trí đăng tuyển
                        </div>
                      </div>

                      {/* Expiry & Grace Status */}
                      <div className="lg:col-span-4 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                          <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                          <span>{snap.statusLabel}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Ngày hết hạn: <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{snap.expiresDateFormatted}</strong> · Gia hạn khẩn cấp: <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-200">{snap.graceExtensionsUsed}/{MAX_GRACE_EXTENSIONS} lần</strong> (mỗi lần +{GRACE_EXTENSION_DAYS} ngày)
                        </div>
                      </div>

                      {/* Quick Package Assignment & Grace Extension Actions */}
                      <div className="lg:col-span-4 flex flex-wrap items-center lg:justify-end gap-2">
                        <select
                          aria-label={`Chọn gói tuyển dụng cho ${user.companyName || user.displayName}`}
                          value={snap.packageId}
                          disabled={isBusy}
                          onChange={(e) => handlePackageAssign(user, e.target.value, isDemo)}
                          className="px-2.5 py-1.5 text-xs bg-white dark:bg-[#0D1424] text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg"
                        >
                          <option value="pkg_trial">Khởi Động (2 vị trí / 14N)</option>
                          {RECRUITMENT_PACKAGES.map((pkg) => (
                            <option key={pkg.id} value={pkg.id}>
                              {pkg.name} ({pkg.maxJobSlots} vị trí / {pkg.durationDays}N)
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleGraceExtend(user, isDemo)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                            snap.canExtendGrace
                              ? 'bg-blue-700 hover:bg-blue-800 text-white'
                              : 'bg-red-600 hover:bg-red-700 text-white'
                          }`}
                        >
                          {snap.canExtendGrace ? (
                            <>
                              <CalendarPlus className="w-3.5 h-3.5" />
                              +3 ngày ({snap.graceExtensionsUsed + 1}/2)
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="w-3.5 h-3.5" />
                              Thông báo Hết hạn
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {filteredEmployers.length === 0 && (
                <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  Không có tài khoản nhà tuyển dụng nào thuộc bộ lọc này.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: Analytics & Traffic Charts */}
      {cmsTab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="viecai-card rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Phân tích lưu lượng truy cập Web & Di động
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                So sánh tổng lượt truy cập (Visits) và khách truy cập duy nhất theo ngày
              </p>
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="visits"
                    name="Tổng lượt truy cập"
                    stroke="#1D4ED8"
                    fill="#DBEAFE"
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="uniqueVisitors"
                    name="Người dùng duy nhất"
                    stroke="#D97706"
                    fill="#FEF3C7"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="viecai-card rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Doanh thu gói tuyển dụng (Triệu VNĐ) & Ứng tuyển
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Thống kê doanh thu cổng thanh toán trực tuyến và hồ sơ mới theo ngày
              </p>
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar
                    dataKey="revenueMillions"
                    name="Doanh thu (Triệu ₫)"
                    fill="#1D4ED8"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Jobs & Company Moderation */}
      {cmsTab === 'jobs' && (
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Kiểm duyệt tin tuyển dụng ({allJobs.length})
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-4 font-semibold">Vị trí tuyển dụng</th>
                    <th className="py-2.5 pr-4 font-semibold">Doanh nghiệp</th>
                    <th className="py-2.5 pr-4 font-semibold">Mức lương</th>
                    <th className="py-2.5 pr-4 font-semibold">Trạng thái</th>
                    <th className="py-2.5 text-right font-semibold">Điều chỉnh</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {allJobs.map((job) => (
                    <tr key={job.id}>
                      <td className="py-3 pr-4 font-semibold text-slate-900 dark:text-white">{job.title}{!demoCatalog && isFixtureJob(job) && <span className="block text-xs text-amber-700">Dữ liệu mẫu cũ — ẩn công khai, cần xác minh nguồn</span>}</td>
                      <td className="py-3 pr-4 text-xs text-slate-600 dark:text-slate-400">{job.companyName}</td>
                      <td className="py-3 pr-4 font-mono tabular-nums text-xs text-emerald-700 dark:text-emerald-400">
                        {job.salaryLabel}
                      </td>
                      <td className="py-3 pr-4 text-xs font-semibold text-slate-700 dark:text-slate-300">{job.status}</td>
                      <td className="py-3 text-right">
                        <select
                          value={job.status}
                          disabled={!demoCatalog && isFixtureJob(job)}
                          onChange={(e) => onUpdateJobStatus(job, e.target.value as Job['status'])}
                          className="px-2.5 py-1 text-xs border border-slate-200 dark:border-slate-700 rounded-md bg-white dark:bg-[#090E1A] text-slate-800 dark:text-slate-200"
                        >
                          <option value="active">Hiển thị (Active)</option>
                          <option value="pending">Chờ duyệt (Pending)</option>
                          <option value="closed">Đóng tin (Closed)</option>
                          <option value="rejected">Từ chối (Rejected)</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Xác thực gian hàng & Mã số thuế (MST) doanh nghiệp ({allCompanies.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {allCompanies.map((c) => (
                <div
                  key={c.id}
                  className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">{c.name}</div>{!demoCatalog && isFixtureCompany(c) && <div className="text-xs text-amber-700">Dữ liệu mẫu cũ — ẩn công khai, cần xác minh nguồn</div>}
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {c.industry} · {c.location}
                    </div>
                    {c.taxCode && (
                      <div className="text-[11px] font-mono text-emerald-800 dark:text-emerald-400 mt-0.5">
                        MST: {c.taxCode} {c.businessLicense ? `· ${c.businessLicense}` : ''}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleCompanyVerified(c)}
                    disabled={!demoCatalog && isFixtureCompany(c)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border shrink-0 cursor-pointer ${
                      c.verified
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {!demoCatalog && isFixtureCompany(c) ? 'Cần rà soát nguồn' : c.verified && c.taxVerified ? 'Đã duyệt MST & Gian hàng' : 'Duyệt MST & Xác thực'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: RBAC Admin Management & User Directory */}
      {cmsTab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Cấp quyền Admin Account mới (RBAC)
            </h2>
            <form onSubmit={handleCreateAdmin} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Firebase User UID *
                </label>
                <input
                  type="text"
                  required
                  value={newAdminUid}
                  onChange={(e) => setNewAdminUid(e.target.value)}
                  placeholder="Chọn từ danh sách thành viên bên phải hoặc nhập UID"
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-[#090E1A] text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Email tài khoản *
                </label>
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#090E1A] text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Tên hiển thị
                  </label>
                  <input
                    type="text"
                    value={newAdminName}
                    onChange={(e) => setNewAdminName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#090E1A] text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Cấp phân quyền
                  </label>
                  <select
                    value={newAdminLevel}
                    onChange={(e) => setNewAdminLevel(e.target.value as AdminRecord['adminLevel'])}
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#090E1A] text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="super_admin">Super Admin</option>
                    <option value="moderator">Kiểm duyệt viên</option>
                    <option value="analyst">Phân tích dữ liệu</option>
                  </select>
                </div>
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-blue-700 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Cấp quyền quản trị viên
              </button>
            </form>

            {adminActionMsg && (
              <div className="flex items-center gap-2 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs text-emerald-900 dark:text-emerald-200">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
                {adminActionMsg}
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                Danh sách Admin đang hoạt động ({adminRecords.length})
              </h3>
              {adminRecords.map((adm) => (
                <div
                  key={adm.uid}
                  className="p-3 bg-slate-50 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-800 rounded-lg flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{adm.displayName}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {adm.email} · {adm.adminLevel}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRevokeAdmin(adm.uid)}
                    aria-label="Thu hồi quyền admin"
                    className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Thành viên đã đăng ký ({allUsers.length})
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-4 font-semibold">Thành viên</th>
                    <th className="py-2 pr-4 font-semibold">Vai trò</th>
                    <th className="py-2 pr-4 font-semibold">Khu vực</th>
                    <th className="py-2 text-right font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {allUsers.map((u) => (
                    <tr key={u.uid}>
                      <td className="py-2.5 pr-4">
                        <div className="font-semibold text-slate-900 dark:text-white text-xs">{u.displayName}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">{u.email}</div>
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-slate-700 dark:text-slate-300">{u.role}</td>
                      <td className="py-2.5 pr-4 text-xs text-slate-500 dark:text-slate-400">{u.location || '—'}</td>
                      <td className="py-2.5 text-right space-x-3">
                        <button
                          type="button"
                          onClick={() => handleOneClickApprove(u, 'approved', false)}
                          className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          Duyệt NTD
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setNewAdminUid(u.uid);
                            setNewAdminEmail(u.email);
                            setNewAdminName(u.displayName);
                          }}
                          className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          Cấp RBAC
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Payments, Promo Vouchers & VAT Invoices */}
      {cmsTab === 'payments' && (
        <AdminVouchersAndPaymentsPanel
          allPayments={allPayments}
          onRefundPayment={onRefundPayment}
        />
      )}
    </div>
  );
};

const AdminVouchersAndPaymentsPanel: React.FC<{
  allPayments: PaymentRecord[];
  onRefundPayment: (payment: PaymentRecord) => Promise<void>;
}> = ({ allPayments, onRefundPayment }) => {
  const [vouchers, setVouchers] = useState<PromoVoucher[]>(() => loadPromoVouchers());
  const [newCode, setNewCode] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [newType, setNewType] = useState<'percent' | 'fixed'>('percent');
  const [newValue, setNewValue] = useState('15');
  const [newMinOrder, setNewMinOrder] = useState('1000000');
  const [vatPayment, setVatPayment] = useState<PaymentRecord | null>(null);

  const persistVouchers = (next: PromoVoucher[]) => {
    setVouchers(next);
    savePromoVouchers(next);
  };

  const handleAddVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    if (clean.length < 3) return;
    const valNum = Math.max(1, Number(newValue) || 10);
    const created: PromoVoucher = {
      id: `vch_${Date.now()}`,
      code: clean,
      label: newLabel.trim() || `Ưu đãi ${newType === 'percent' ? `${valNum}%` : `${valNum.toLocaleString('vi-VN')}₫`}`,
      discountType: newType,
      value: newType === 'percent' ? Math.min(80, valNum) : valNum,
      minOrderVnd: Math.max(0, Number(newMinOrder) || 0),
      maxUses: 100,
      usedCount: 0,
      expiresAt: '2027-12-31',
      active: true,
    };
    persistVouchers([created, ...vouchers.filter((v) => v.code !== clean)]);
    setNewCode('');
    setNewLabel('');
  };

  return (
    <div className="space-y-5">
      {/* Promo Voucher Manager */}
      <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Ticket className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
            Quản lý Mã Voucher Khuyến mãi NTD ({vouchers.length})
          </h2>
        </div>

        <form onSubmit={handleAddVoucher} className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end">
          <div className="col-span-1 sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Mã Code</label>
            <input
              type="text"
              required
              value={newCode}
              onChange={(e) => setNewCode(e.target.value.toUpperCase())}
              placeholder="TET2027"
              className="w-full px-2.5 py-1.5 text-xs font-mono uppercase bg-slate-50 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>
          <div className="col-span-1 sm:col-span-3">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Mô tả ngắn</label>
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Giảm gói Pro Q1"
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>
          <div className="col-span-1 sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Loại giảm</label>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as 'percent' | 'fixed')}
              className="w-full px-2 py-1.5 text-xs bg-slate-50 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            >
              <option value="percent">Theo %</option>
              <option value="fixed">Số tiền (₫)</option>
            </select>
          </div>
          <div className="col-span-1 sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Giá trị</label>
            <input
              type="number"
              required
              min={1}
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>
          <div className="col-span-1 sm:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Đơn tối thiểu</label>
            <input
              type="number"
              min={0}
              step={100000}
              value={newMinOrder}
              onChange={(e) => setNewMinOrder(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
            />
          </div>
          <div className="col-span-1 sm:col-span-1">
            <button
              type="submit"
              className="w-full py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
            >
              + Tạo
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {vouchers.map((v) => (
            <div
              key={v.id}
              className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                v.active
                  ? 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800/60'
                  : 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-65'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-extrabold text-sm text-amber-800 dark:text-amber-300">{v.code}</span>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                  {v.discountType === 'percent' ? `-${v.value}%` : `-${v.value.toLocaleString('vi-VN')}₫`}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">{v.label}</p>
              <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/70 dark:border-slate-800 text-[11px]">
                <span className="font-mono text-slate-500">
                  Đã dùng: {v.usedCount}/{v.maxUses}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      persistVouchers(
                        vouchers.map((x) => (x.id === v.id ? { ...x, active: !x.active } : x))
                      )
                    }
                    className="font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                  >
                    {v.active ? 'Tạm dừng' : 'Kích hoạt'}
                  </button>
                  <button
                    type="button"
                    onClick={() => persistVouchers(vouchers.filter((x) => x.id !== v.id))}
                    className="text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                  >
                    Xóa
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Payments & VAT Export Table */}
      <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
        <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white">
          Quản trị giao dịch & Xuất Hóa đơn VAT ({allPayments.length})
        </h2>
        {allPayments.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Chưa có giao dịch trực tuyến nào được ghi nhận trong hệ thống.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">Mã GD</th>
                  <th className="py-2.5 pr-4 font-semibold">Doanh nghiệp</th>
                  <th className="py-2.5 pr-4 font-semibold">Gói dịch vụ</th>
                  <th className="py-2.5 pr-4 font-semibold">Cổng TT</th>
                  <th className="py-2.5 pr-4 font-semibold">Trạng thái</th>
                  <th className="py-2.5 pr-4 text-right font-semibold">Số tiền</th>
                  <th className="py-2.5 text-right font-semibold">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {allPayments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-700 dark:text-slate-300">{p.transactionRef}</td>
                    <td className="py-3 pr-4 text-xs font-semibold text-slate-900 dark:text-white">{p.companyName}</td>
                    <td className="py-3 pr-4 text-xs text-slate-700 dark:text-slate-300">{p.packageName}</td>
                    <td className="py-3 pr-4 text-xs uppercase text-slate-600 dark:text-slate-400">{p.method}</td>
                    <td className="py-3 pr-4 text-xs font-semibold text-emerald-700 dark:text-emerald-400">{p.status}</td>
                    <td className="py-3 pr-4 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                      {p.amountVnd.toLocaleString('vi-VN')} ₫
                    </td>
                    <td className="py-3 text-right space-x-2.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setVatPayment(p)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        <FileCheck2 className="w-3.5 h-3.5" />
                        VAT PDF
                      </button>
                      {p.status !== 'refunded' && (
                        <button
                          type="button"
                          onClick={() => onRefundPayment(p)}
                          className="text-xs font-semibold text-red-700 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          Hoàn tiền
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <VatInvoiceModal payment={vatPayment} onClose={() => setVatPayment(null)} />
    </div>
  );
};
