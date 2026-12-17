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
} from 'lucide-react';
import {
  AdminRecord,
  AnalyticsDay,
  ApplicationRecord,
  Company,
  Job,
  PaymentRecord,
  UserProfile,
} from '../types';

interface AdminCMSViewProps {
  isAdmin: boolean;
  analytics: AnalyticsDay[];
  allUsers: UserProfile[];
  adminRecords: AdminRecord[];
  allJobs: Job[];
  allCompanies: Company[];
  allApplications: ApplicationRecord[];
  allPayments: PaymentRecord[];
  onSeedFirestoreData: () => Promise<void>;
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
}

export const AdminCMSView: React.FC<AdminCMSViewProps> = ({
  isAdmin,
  analytics,
  allUsers,
  adminRecords,
  allJobs,
  allCompanies,
  allApplications,
  allPayments,
  onSeedFirestoreData,
  onUpdateJobStatus,
  onToggleCompanyVerified,
  onGrantAdmin,
  onRevokeAdmin,
  onRefundPayment,
}) => {
  const [cmsTab, setCmsTab] = useState<'analytics' | 'jobs' | 'users' | 'payments'>('analytics');
  const [seeding, setSeeding] = useState(false);
  const [seedDone, setSeedDone] = useState(false);

  // Add Admin Form
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminLevel, setNewAdminLevel] = useState<AdminRecord['adminLevel']>('moderator');
  const [adminActionMsg, setAdminActionMsg] = useState<string | null>(null);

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
      <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-red-600 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900">Khu vực giới hạn — Chỉ Quản trị viên (Admin CMS)</h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
          Tài khoản hiện tại không có quyền quản trị. Hệ thống phân quyền RBAC trên Firestore chặn toàn bộ truy cập đọc/ghi dữ liệu thống kê và cấu hình hệ thống từ người dùng không được cấp quyền.
        </p>
      </div>
    );
  }

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedFirestoreData();
      setSeedDone(true);
    } finally {
      setSeeding(false);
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
    <div className="space-y-8">
      {/* Admin Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 mb-1">
            <ShieldCheck className="w-4 h-4" />
            Phân quyền Quản trị viên (Super Admin RBAC)
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Admin CMS & Trung tâm Phân tích Dữ liệu
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Theo dõi lượt truy cập, phễu ứng tuyển, doanh thu thanh toán, duyệt tin tuyển dụng và phân quyền quản trị thành viên.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-200 bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Database className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            {seeding ? 'Đang đồng bộ...' : seedDone ? 'Đã đồng bộ dữ liệu mẫu' : 'Đồng bộ danh mục mẫu lên Firestore'}
          </button>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
            {(
              [
                ['analytics', 'Thống kê & Web'],
                ['jobs', 'Duyệt tin & Gian hàng'],
                ['users', 'Phân quyền Admin'],
                ['payments', 'Giao dịch'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCmsTab(key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  cmsTab === key
                    ? 'bg-white dark:bg-[#0D1424] text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-500">Lượt truy cập (7 ngày)</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900">
            {totals.visits.toLocaleString('vi-VN')}
          </div>
          <div className="text-xs text-emerald-700 font-mono tabular-nums">+18,4% tuần trước</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-500">Người dùng duy nhất</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900">
            {totals.unique.toLocaleString('vi-VN')}
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums">Tài khoản lưu: {allUsers.length}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-500">Tổng lượt ứng tuyển</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900">
            {totals.liveApps.toLocaleString('vi-VN')}
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums">Tin đang mở: {allJobs.length}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <div className="text-xs text-slate-500">Tỷ lệ chuyển đổi nộp CV</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-emerald-700">
            {totals.avgConversion.toFixed(1)}%
          </div>
          <div className="text-xs text-slate-500">Phễu tìm việc → Ứng tuyển</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1 col-span-2 lg:col-span-1">
          <div className="text-xs text-slate-500">Tổng doanh thu gói</div>
          <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900">
            {(totals.revenue / 1_000_000).toFixed(1)} Tr ₫
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums">{allPayments.length} đơn trực tuyến</div>
        </div>
      </div>

      {/* TAB 1: Analytics & Traffic Charts */}
      {cmsTab === 'analytics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="viecai-card rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Phân tích lưu lượng truy cập Web & Di động</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">So sánh tổng lượt truy cập (Visits) và khách truy cập duy nhất theo ngày</p>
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
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Doanh thu gói tuyển dụng (Triệu VNĐ) & Ứng tuyển</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Thống kê doanh thu cổng thanh toán trực tuyến và hồ sơ mới theo ngày</p>
            </div>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="dateLabel" tick={{ fontSize: 12, fill: '#64748B' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="revenueMillions" name="Doanh thu (Triệu ₫)" fill="#1D4ED8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Jobs & Company Moderation */}
      {cmsTab === 'jobs' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Kiểm duyệt tin tuyển dụng ({allJobs.length})</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold">Vị trí tuyển dụng</th>
                    <th className="py-2.5 pr-4 font-semibold">Doanh nghiệp</th>
                    <th className="py-2.5 pr-4 font-semibold">Mức lương</th>
                    <th className="py-2.5 pr-4 font-semibold">Trạng thái</th>
                    <th className="py-2.5 text-right font-semibold">Điều chỉnh</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allJobs.map((job) => (
                    <tr key={job.id}>
                      <td className="py-3 pr-4 font-semibold text-slate-900">{job.title}</td>
                      <td className="py-3 pr-4 text-xs text-slate-600">{job.companyName}</td>
                      <td className="py-3 pr-4 font-mono tabular-nums text-xs text-emerald-700">{job.salaryLabel}</td>
                      <td className="py-3 pr-4 text-xs font-semibold text-slate-700">{job.status}</td>
                      <td className="py-3 text-right">
                        <select
                          value={job.status}
                          onChange={(e) => onUpdateJobStatus(job, e.target.value as Job['status'])}
                          className="px-2.5 py-1 text-xs border border-slate-200 rounded-md bg-white"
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

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Xác thực gian hàng & Mã số thuế (MST) doanh nghiệp ({allCompanies.length})</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {allCompanies.map((c) => (
                <div key={c.id} className="p-4 border border-slate-200 rounded-xl flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{c.name}</div>
                    <div className="text-xs text-slate-500 truncate">{c.industry} · {c.location}</div>
                    {c.taxCode && (
                      <div className="text-[11px] font-mono text-emerald-800 mt-0.5">
                        MST: {c.taxCode} {c.businessLicense ? `· ${c.businessLicense}` : ''}
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleCompanyVerified(c)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border shrink-0 cursor-pointer ${
                      c.verified
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-slate-100 border-slate-200 text-slate-700'
                    }`}
                  >
                    {c.verified ? 'Đã duyệt MST & Gian hàng' : 'Duyệt MST & Xác thực'}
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
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Cấp quyền Admin Account mới (RBAC)</h2>
            <form onSubmit={handleCreateAdmin} className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Firebase User UID *</label>
                <input
                  type="text"
                  required
                  value={newAdminUid}
                  onChange={(e) => setNewAdminUid(e.target.value)}
                  placeholder="Chọn từ danh sách thành viên bên phải hoặc nhập UID"
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email tài khoản *</label>
                <input
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tên hiển thị</label>
                  <input
                    type="text"
                    value={newAdminName}
                    onChange={(e) => setNewAdminName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Cấp phân quyền</label>
                  <select
                    value={newAdminLevel}
                    onChange={(e) => setNewAdminLevel(e.target.value as AdminRecord['adminLevel'])}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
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
              <div className="flex items-center gap-2 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                {adminActionMsg}
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 space-y-2.5">
              <h3 className="text-xs font-bold text-slate-900">Danh sách Admin đang hoạt động ({adminRecords.length})</h3>
              {adminRecords.map((adm) => (
                <div
                  key={adm.uid}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{adm.displayName}</div>
                    <div className="text-[11px] text-slate-500 truncate">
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

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Thành viên đã đăng ký ({allUsers.length})</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-4 font-semibold">Thành viên</th>
                    <th className="py-2 pr-4 font-semibold">Vai trò</th>
                    <th className="py-2 pr-4 font-semibold">Khu vực</th>
                    <th className="py-2 text-right font-semibold">Chọn cấp quyền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allUsers.map((u) => (
                    <tr key={u.uid}>
                      <td className="py-2.5 pr-4">
                        <div className="font-semibold text-slate-900 text-xs">{u.displayName}</div>
                        <div className="text-[11px] text-slate-500">{u.email}</div>
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-slate-700">{u.role}</td>
                      <td className="py-2.5 pr-4 text-xs text-slate-500">{u.location || '—'}</td>
                      <td className="py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setNewAdminUid(u.uid);
                            setNewAdminEmail(u.email);
                            setNewAdminName(u.displayName);
                          }}
                          className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          Điền vào form RBAC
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

      {/* TAB 4: Payments Management */}
      {cmsTab === 'payments' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Quản trị giao dịch thanh toán ({allPayments.length})</h2>
          {allPayments.length === 0 ? (
            <p className="text-sm text-slate-500">Chưa có giao dịch trực tuyến nào được ghi nhận trong hệ thống.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold">Mã GD</th>
                    <th className="py-2.5 pr-4 font-semibold">Doanh nghiệp</th>
                    <th className="py-2.5 pr-4 font-semibold">Gói dịch vụ</th>
                    <th className="py-2.5 pr-4 font-semibold">Cổng TT</th>
                    <th className="py-2.5 pr-4 font-semibold">Trạng thái</th>
                    <th className="py-2.5 pr-4 text-right font-semibold">Số tiền</th>
                    <th className="py-2.5 text-right font-semibold">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allPayments.map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 pr-4 font-mono text-xs text-slate-700">{p.transactionRef}</td>
                      <td className="py-3 pr-4 text-xs font-semibold text-slate-900">{p.companyName}</td>
                      <td className="py-3 pr-4 text-xs text-slate-700">{p.packageName}</td>
                      <td className="py-3 pr-4 text-xs uppercase text-slate-600">{p.method}</td>
                      <td className="py-3 pr-4 text-xs font-semibold text-emerald-700">{p.status}</td>
                      <td className="py-3 pr-4 text-right font-mono tabular-nums font-bold text-slate-900">
                        {p.amountVnd.toLocaleString('vi-VN')} ₫
                      </td>
                      <td className="py-3 text-right">
                        {p.status !== 'refunded' && (
                          <button
                            type="button"
                            onClick={() => onRefundPayment(p)}
                            className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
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
      )}
    </div>
  );
};
