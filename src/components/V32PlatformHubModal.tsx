import React, { useEffect, useState } from 'react';
import {
  X,
  ShieldCheck,
  Users,
  CreditCard,
  Layers,
  Activity,
  Download,
  Trash2,
  CheckCircle2,
  Lock,
  Loader2,
  ExternalLink,
  AlertCircle,
} from 'lucide-react';
import { UserProfile } from '../types';
import {
  ALL_V32_ROLES,
  getJourneyLabelVi,
  resolveEffectiveSubRole,
  ROLE_DEFINITIONS,
  V32SubRole,
} from '../utils/rbac';
import { detectRuntimeEnvironment, getEnvironmentMeta } from '../utils/envMode';
import {
  AdminMonitoringResult,
  AuditLogEntryDTO,
  createPayOSOrder,
  getAdminAuditLogs,
  getAdminMonitoring,
  getMyAiUsage,
  MyAiUsageResult,
  PayOSOrderDTO,
} from '../services/aiService';

export type V32HubTab = 'rbac' | 'billing' | 'ecosystem' | 'ops';

interface V32PlatformHubModalProps {
  open: boolean;
  initialTab?: V32HubTab;
  profile: UserProfile | null;
  isAdmin: boolean;
  onClose: () => void;
  onRequireAuth: () => void;
  onUpdateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  onRequestAccountDeletion: (reason: string) => Promise<void>;
}

const ECOSYSTEM_PARTNERS = [
  { id: 'nexo_erp', name: 'NEXO ERP', scope: 'HRM & Quản trị doanh nghiệp', desc: 'Đồng bộ yêu cầu tuyển dụng & hồ sơ nhân sự khi đối tác kích hoạt API.' },
  { id: 'vinaoffice', name: 'VinaOffice', scope: 'Công cụ làm việc & năng suất', desc: 'Lịch phỏng vấn, tài liệu onboarding và trao đổi nội bộ.' },
  { id: 'hochanh', name: 'Học Hành', scope: 'Đào tạo & phát triển kỹ năng', desc: 'Gợi ý khóa học, chứng chỉ số khớp lộ trình Skill-Gap.' },
  { id: 'bizbox', name: 'BizBox', scope: 'Cộng đồng doanh nghiệp', desc: 'Xác thực uy tín doanh nghiệp và mạng lưới đối tác B2B.' },
  { id: 'vista24', name: 'Vista24', scope: 'Thông tin thị trường lao động', desc: 'Dữ liệu vĩ mô lương thưởng & xu hướng tuyển dụng ngành.' },
  { id: 'socivi', name: 'SOCIVI', scope: 'Phân phối nội dung tuyển dụng', desc: 'Lan tỏa tin tuyển dụng chính thống trên mạng xã hội.' },
];

const V32_PACKAGES = [
  { id: 'pkg_starter', name: 'Gói Cơ Bản (Starter)', price: '1.490.000 ₫', spec: '5 tin · 30 ngày · ATS cơ bản' },
  { id: 'pkg_pro', name: 'Gói Chuyên Nghiệp AI (Growth)', price: '3.990.000 ₫', spec: '15 tin · 60 ngày · AI Screening & Matching' },
  { id: 'pkg_enterprise', name: 'Gói Doanh Nghiệp (Enterprise)', price: '8.990.000 ₫', spec: '50 tin · 90 ngày · Đa HR & Báo cáo BI' },
  { id: 'pkg_branding', name: 'Employer Branding Pro', price: '4.500.000 ₫', spec: '10 tin · 60 ngày · Gian hàng & Video thương hiệu' },
  { id: 'pkg_credit_100', name: '100 AI & CV Unlock Credits', price: '990.000 ₫', spec: '90 ngày · Mở khóa ứng viên có sự đồng ý' },
];

export const V32PlatformHubModal: React.FC<V32PlatformHubModalProps> = ({
  open,
  initialTab = 'rbac',
  profile,
  isAdmin,
  onClose,
  onRequireAuth,
  onUpdateProfile,
  onRequestAccountDeletion,
}) => {
  const [tab, setTab] = useState<V32HubTab>(initialTab);
  const [usage, setUsage] = useState<MyAiUsageResult | null>(null);
  const [monitoring, setMonitoring] = useState<AdminMonitoringResult | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntryDTO[]>([]);
  const [loadingOps, setLoadingOps] = useState(false);
  const [opsError, setOpsError] = useState<string | null>(null);

  const [voucherCode, setVoucherCode] = useState('');
  const [creatingOrderPkg, setCreatingOrderPkg] = useState<string | null>(null);
  const [latestOrder, setLatestOrder] = useState<{ order: PayOSOrderDTO; notice?: string } | null>(null);
  const [billingError, setBillingError] = useState<string | null>(null);

  const [deleteReason, setDeleteReason] = useState('');
  const [privacyNotice, setPrivacyNotice] = useState<string | null>(null);
  const [savingPref, setSavingPref] = useState(false);

  const runtimeEnv = detectRuntimeEnvironment();
  const envMeta = getEnvironmentMeta(runtimeEnv);

  const effectiveSubRole = resolveEffectiveSubRole(profile?.role, profile?.subRole, isAdmin);
  const effectiveDef = ROLE_DEFINITIONS[effectiveSubRole];

  const compatibleRoles = ALL_V32_ROLES.filter((r) => {
    if (!profile) return r.id === 'guest';
    if (isAdmin) return true;
    return r.baseRole === profile.role;
  });

  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);

  useEffect(() => {
    if (!open || !profile) return;
    getMyAiUsage().then(setUsage).catch(() => {});
  }, [open, profile]);

  useEffect(() => {
    if (!open || tab !== 'ops' || !isAdmin) return;
    setLoadingOps(true);
    setOpsError(null);
    Promise.all([getAdminMonitoring(), getAdminAuditLogs(40)])
      .then(([mon, aud]) => {
        setMonitoring(mon);
        setAuditLogs(aud.logs);
      })
      .catch((err) => setOpsError(err instanceof Error ? err.message : 'Không thể tải dữ liệu giám sát.'))
      .finally(() => setLoadingOps(false));
  }, [open, tab, isAdmin]);

  if (!open) return null;

  const handleSelectSubRole = async (subRole: V32SubRole) => {
    if (!profile) {
      onRequireAuth();
      return;
    }
    setSavingPref(true);
    setPrivacyNotice(null);
    try {
      await onUpdateProfile({ subRole });
      setPrivacyNotice(`Đã cập nhật vai trò hiển thị: ${ROLE_DEFINITIONS[subRole].labelVi}.`);
    } catch (err) {
      setPrivacyNotice(err instanceof Error ? err.message : 'Không thể cập nhật vai trò.');
    } finally {
      setSavingPref(false);
    }
  };

  const handleToggleVisibility = async (vis: 'public' | 'employers_only' | 'private') => {
    if (!profile) {
      onRequireAuth();
      return;
    }
    setSavingPref(true);
    try {
      await onUpdateProfile({ profileVisibility: vis });
      setPrivacyNotice('Đã lưu quyền hiển thị hồ sơ cá nhân.');
    } finally {
      setSavingPref(false);
    }
  };

  const handleToggleConsent = async (partnerId: string) => {
    if (!profile) {
      onRequireAuth();
      return;
    }
    const nextConsents = {
      ...(profile.ecosystemConsents || {}),
      [partnerId]: !(profile.ecosystemConsents?.[partnerId] ?? false),
    };
    setSavingPref(true);
    try {
      await onUpdateProfile({ ecosystemConsents: nextConsents });
    } finally {
      setSavingPref(false);
    }
  };

  const handleExportPersonalData = () => {
    if (!profile) return;
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `viecai-profile-${profile.uid.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCreateOrder = async (packageId: string) => {
    if (!profile) {
      onRequireAuth();
      return;
    }
    setCreatingOrderPkg(packageId);
    setBillingError(null);
    try {
      const res = await createPayOSOrder({ packageId, voucherCode: voucherCode.trim() || undefined });
      setLatestOrder(res);
    } catch (err) {
      setBillingError(err instanceof Error ? err.message : 'Không thể tạo đơn PayOS.');
    } finally {
      setCreatingOrderPkg(null);
    }
  };

  const handleDeletionSubmit = async () => {
    if (!profile) {
      onRequireAuth();
      return;
    }
    setSavingPref(true);
    try {
      await onRequestAccountDeletion(deleteReason.trim() || 'Yêu cầu xóa dữ liệu cá nhân từ người dùng');
      setDeleteReason('');
      setPrivacyNotice('Đã ghi nhận yêu cầu xóa tài khoản. Quản trị viên sẽ xử lý theo quy trình bảo vệ dữ liệu.');
    } catch (err) {
      setPrivacyNotice(err instanceof Error ? err.message : 'Không thể gửi yêu cầu xóa.');
    } finally {
      setSavingPref(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                Trung tâm ViecAI V3.2 — Bảo mật · RBAC · PayOS · Hệ sinh thái
              </h2>
              <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border ${envMeta.badgeClass}`}>
                {envMeta.label}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{envMeta.description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            aria-label="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-1 px-4 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800 overflow-x-auto no-scrollbar">
          {[
            { id: 'rbac' as const, label: 'Tài khoản & RBAC (14 vai trò)', icon: Users },
            { id: 'billing' as const, label: 'Bảng giá & PayOS', icon: CreditCard },
            { id: 'ecosystem' as const, label: 'Hệ sinh thái đối tác', icon: Layers },
            ...(isAdmin ? [{ id: 'ops' as const, label: 'Giám sát & Audit Log', icon: Activity }] : []),
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  tab === item.id
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {tab === 'rbac' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                  <div className="text-xs font-semibold text-blue-700 dark:text-blue-400">Vai trò hiệu lực hiện tại</div>
                  <div className="text-base font-bold text-slate-900 dark:text-white">{effectiveDef.labelVi}</div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">{effectiveDef.description}</div>
                  <div className="text-[11px] font-medium text-slate-500">
                    Hành trình chính: <strong>{getJourneyLabelVi(effectiveDef.journey)}</strong>
                  </div>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                  <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">Hạn mức AI hôm nay (Server Verified)</div>
                  <div className="text-xl font-extrabold font-mono text-slate-900 dark:text-white">
                    {usage ? `${usage.usedToday} / ${usage.dailyLimit}` : `${effectiveDef.aiDailyQuota} lượt / ngày`}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {usage
                      ? `Đã dùng tháng này: ${usage.usedMonth} lượt · Rate-limit bảo vệ theo IP & User ID.`
                      : 'Đăng nhập để đồng bộ bộ đếm AI chính xác từ máy chủ.'}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-900 dark:text-white">Chọn vai trò phù hợp trong hệ thống 14 nhóm tài khoản</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {compatibleRoles.map((role) => {
                    const active = role.id === effectiveSubRole;
                    return (
                      <button
                        key={role.id}
                        type="button"
                        disabled={savingPref || !profile}
                        onClick={() => handleSelectSubRole(role.id)}
                        className={`text-left p-3 rounded-xl border transition-colors cursor-pointer disabled:opacity-60 ${
                          active
                            ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/35'
                            : 'border-slate-200 dark:border-slate-800 hover:border-blue-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900 dark:text-white">{role.labelVi}</span>
                          {active && <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">{role.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                  <Lock className="w-4 h-4 text-slate-500" />
                  Quyền riêng tư & kiểm soát dữ liệu cá nhân
                </div>
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: 'public' as const, label: 'Công khai' },
                    { id: 'employers_only' as const, label: 'Chỉ nhà tuyển dụng xác thực' },
                    { id: 'private' as const, label: 'Riêng tư' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={savingPref || !profile}
                      onClick={() => handleToggleVisibility(opt.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer disabled:opacity-50 ${
                        (profile?.profileVisibility || 'employers_only') === opt.id
                          ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                          : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  {profile && (
                    <button
                      type="button"
                      onClick={handleExportPersonalData}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Xuất dữ liệu (JSON)
                    </button>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <input
                    type="text"
                    value={deleteReason}
                    onChange={(e) => setDeleteReason(e.target.value)}
                    placeholder="Lý do yêu cầu xóa tài khoản & dữ liệu cá nhân..."
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    disabled={savingPref || !profile}
                    onClick={handleDeletionSubmit}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-700 text-white cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Gửi yêu cầu xóa tài khoản
                  </button>
                </div>
                {privacyNotice && (
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">{privacyNotice}</p>
                )}
              </div>
            </div>
          )}

          {tab === 'billing' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/70 p-3.5 text-xs text-blue-900 dark:text-blue-200">
                Ứng viên tìm việc và ứng tuyển cơ bản luôn <strong>miễn phí</strong>. Thanh toán gói doanh nghiệp được tạo đơn và xác minh chữ ký HMAC-SHA256 hoàn toàn ở backend qua <strong>PayOS</strong> — frontend không tự kích hoạt trạng thái đã thanh toán.
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                  placeholder="Mã ưu đãi (VD: VIECAI20 hoặc PRO500K)"
                  className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent text-slate-900 dark:text-white w-full max-w-xs"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {V32_PACKAGES.map((pkg) => (
                  <div key={pkg.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3">
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">{pkg.name}</div>
                      <div className="text-lg font-extrabold font-mono text-blue-700 dark:text-blue-400 mt-1">{pkg.price}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{pkg.spec}</div>
                    </div>
                    <button
                      type="button"
                      disabled={creatingOrderPkg !== null}
                      onClick={() => handleCreateOrder(pkg.id)}
                      className="w-full py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
                    >
                      {creatingOrderPkg === pkg.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Tạo đơn PayOS (Chờ xác minh)
                    </button>
                  </div>
                ))}
              </div>
              {billingError && (
                <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg p-3">
                  {billingError}
                </p>
              )}
              {latestOrder && (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-4 space-y-2 text-xs">
                  <div className="font-bold text-emerald-900 dark:text-emerald-200">
                    Đơn hàng #{latestOrder.order.orderCode} · {latestOrder.order.packageName}
                  </div>
                  <div className="text-slate-700 dark:text-slate-300">
                    Số tiền xác thực từ server: <strong>{latestOrder.order.amountVnd.toLocaleString('vi-VN')} ₫</strong> · Trạng thái: <strong>{latestOrder.order.status.toUpperCase()}</strong> ({latestOrder.order.mode})
                  </div>
                  {latestOrder.notice && <p className="text-slate-600 dark:text-slate-400">{latestOrder.notice}</p>}
                  {latestOrder.order.checkoutUrl && (
                    <a
                      href={latestOrder.order.checkoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-bold text-blue-700 dark:text-blue-400 underline"
                    >
                      Mở trang thanh toán PayOS <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          {tab === 'ecosystem' && (
            <div className="space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Lớp tích hợp hệ sinh thái sẵn sàng kết nối API khi đối tác hoàn tất mở cổng. Hệ thống tuyệt đối không tự động chia sẻ dữ liệu cá nhân khi chưa có sự đồng ý rõ ràng từ người dùng.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {ECOSYSTEM_PARTNERS.map((partner) => {
                  const consented = Boolean(profile?.ecosystemConsents?.[partner.id]);
                  return (
                    <div key={partner.id} className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-slate-900 dark:text-white">{partner.name}</div>
                          <div className="text-[11px] text-blue-700 dark:text-blue-400 font-semibold">{partner.scope}</div>
                        </div>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          Chờ API đối tác
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{partner.desc}</p>
                      <button
                        type="button"
                        disabled={!profile || savingPref}
                        onClick={() => handleToggleConsent(partner.id)}
                        className={`text-xs font-semibold px-3 py-1.5 rounded-lg border cursor-pointer disabled:opacity-50 ${
                          consented
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {consented ? 'Đã đồng ý chờ kết nối' : 'Cho phép đồng bộ khi sẵn sàng'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'ops' && isAdmin && (
            <div className="space-y-4">
              {loadingOps ? (
                <div className="flex items-center gap-2 text-xs text-slate-500 py-8 justify-center">
                  <Loader2 className="w-4 h-4 animate-spin" /> Đang tải dữ liệu giám sát server...
                </div>
              ) : opsError ? (
                <div className="flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  <AlertCircle className="w-4 h-4 shrink-0" /> {opsError}
                </div>
              ) : monitoring ? (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: 'Lượt gọi AI', value: monitoring.counters.aiRequestsTotal },
                      { label: 'Chi phí AI ước tính', value: `$${monitoring.counters.estimatedAiCostUsd.toFixed(4)}` },
                      { label: 'Chặn Rate Limit / Quota', value: `${monitoring.counters.rateLimitedTotal}/${monitoring.counters.quotaBlockedTotal}` },
                      { label: 'Webhook PayOS hợp lệ', value: monitoring.counters.payosWebhooksVerified },
                    ].map((kpi) => (
                      <div key={kpi.label} className="rounded-xl border border-slate-200 dark:border-slate-800 p-3">
                        <div className="text-[11px] text-slate-500">{kpi.label}</div>
                        <div className="text-lg font-extrabold font-mono text-slate-900 dark:text-white mt-0.5">{kpi.value}</div>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      Audit Logs gần nhất ({auditLogs.length})
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                      {auditLogs.length === 0 ? (
                        <p className="p-4 text-slate-500">Chưa có sự kiện bảo mật nào trong phiên chạy này.</p>
                      ) : (
                        auditLogs.map((log) => (
                          <div key={log.id} className="px-4 py-2 flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <span className="font-mono font-semibold text-slate-900 dark:text-white">{log.action}</span>
                              <span className="text-slate-500 ml-2">{log.target}</span>
                            </div>
                            <div className="flex items-center gap-2 text-[11px] font-mono">
                              <span className={log.status === 'ok' ? 'text-emerald-600' : log.status === 'denied' ? 'text-amber-600' : 'text-red-600'}>
                                {log.status.toUpperCase()}
                              </span>
                              <span className="text-slate-400">{log.ts.slice(11, 19)}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
