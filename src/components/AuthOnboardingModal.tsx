import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  CheckCircle2,
  Briefcase,
  UserCheck,
  Info,
  User,
  BellRing,
} from 'lucide-react';
import { UserProfile } from '../types';
import { JOB_CATEGORIES, VIETNAM_LOCATIONS } from '../data/seedData';
import { BotAlertsPanel } from './BotAlertsPanel';

interface AuthOnboardingModalProps {
  mode: 'auth' | 'onboarding' | 'alerts';
  profile: UserProfile | null;
  onClose: () => void;
  onGoogleSignIn: (desiredRole: 'candidate' | 'employer') => Promise<void>;
  onSaveProfile: (updates: Partial<UserProfile>) => Promise<void>;
  signingIn: boolean;
  authError: string | null;
}

export const AuthOnboardingModal: React.FC<AuthOnboardingModalProps> = ({
  mode,
  profile,
  onClose,
  onGoogleSignIn,
  onSaveProfile,
  signingIn,
  authError,
}) => {
  const [selectedRole, setSelectedRole] = useState<'candidate' | 'employer'>(
    profile?.role === 'employer' ? 'employer' : 'candidate'
  );
  const [activeTab, setActiveTab] = useState<'profile' | 'alerts'>(
    mode === 'alerts' ? 'alerts' : 'profile'
  );
  const [providerNotice, setProviderNotice] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [headline, setHeadline] = useState(profile?.headline || '');
  const [location, setLocation] = useState(profile?.location || 'TP. Hồ Chí Minh');
  const [experienceYears, setExperienceYears] = useState(String(profile?.experienceYears ?? 2));
  const [skillsInput, setSkillsInput] = useState((profile?.skills || []).join(', '));
  const [desiredSalary, setDesiredSalary] = useState(profile?.desiredSalary || '25 - 40 triệu VNĐ');
  const [companyName, setCompanyName] = useState(profile?.companyName || '');

  const [emailAlertsEnabled, setEmailAlertsEnabled] = useState(profile?.emailAlertsEnabled ?? true);
  const [pushAlertsEnabled, setPushAlertsEnabled] = useState(profile?.pushAlertsEnabled ?? true);
  const [alertCategories, setAlertCategories] = useState<string[]>(
    profile?.alertCategories?.length
      ? profile.alertCategories
      : ['Công nghệ thông tin', 'Trí tuệ nhân tạo & Dữ liệu']
  );

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const toggleAlertCategory = (cat: string) => {
    setAlertCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : prev.length < 10 ? [...prev, cat] : prev
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (mode === 'onboarding' && displayName.trim().length < 2) {
      setActiveTab('profile');
      setFormError('Vui lòng nhập họ tên đầy đủ (tối thiểu 2 ký tự).');
      return;
    }
    setSaving(true);
    try {
      if (mode === 'onboarding') {
        const skills = skillsInput
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 20);
        await onSaveProfile({
          displayName: displayName.trim().slice(0, 120),
          phone: phone.trim().slice(0, 30),
          headline: headline.trim().slice(0, 180),
          location: location.slice(0, 100),
          experienceYears: Math.max(0, Math.min(60, Number(experienceYears) || 0)),
          skills,
          desiredSalary: desiredSalary.trim().slice(0, 60),
          companyName: companyName.trim().slice(0, 150),
          onboardingCompleted: true,
          emailAlertsEnabled,
          pushAlertsEnabled,
          alertCategories,
        });
      } else {
        await onSaveProfile({
          emailAlertsEnabled,
          pushAlertsEnabled,
          alertCategories,
        });
      }
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Không thể lưu thông tin.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050811]/75 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[92dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed Compact Header */}
        <div className="flex-none flex items-center justify-between px-4 py-2.5 sm:px-5 sm:py-3 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white truncate pr-2">
            {mode === 'auth'
              ? 'Đăng nhập / Đăng ký 1 chạm'
              : mode === 'onboarding'
                ? 'Hồ sơ cá nhân & Bot thông báo'
                : 'Thông báo việc làm & Bot Zalo/Telegram'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-1.5 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {mode === 'auth' ? (
          <div className="p-4 sm:p-5 space-y-4 overflow-y-auto">
            <div className="space-y-2">
              <p className="text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-200">
                Bạn sử dụng ViecAi.asia với vai trò nào?
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setSelectedRole('candidate')}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    selectedRole === 'candidate'
                      ? 'border-blue-700 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/40 text-blue-950 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <UserCheck className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold">Ứng viên</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Tìm việc & CV AI</div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedRole('employer')}
                  className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                    selectedRole === 'employer'
                      ? 'border-blue-700 dark:border-blue-500 bg-blue-50/70 dark:bg-blue-950/40 text-blue-950 dark:text-blue-200'
                      : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <Briefcase className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-semibold">Nhà tuyển dụng</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Đăng tin & ATS AI</div>
                  </div>
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                disabled={signingIn}
                onClick={() => onGoogleSignIn(selectedRole)}
                className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold rounded-xl disabled:opacity-60 transition-colors cursor-pointer shadow-sm"
              >
                <svg className="w-4 h-4 bg-white rounded-full p-0.5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                  />
                  <path
                    fill="#34A853"
                    d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                  />
                </svg>
                {signingIn ? 'Đang xác thực Google...' : 'Tiếp tục 1 chạm với Google ID'}
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setProviderNotice(
                      'Đăng nhập Facebook ID cần bật Facebook Provider trong Firebase Console. Hiện tại bạn có thể đăng nhập 1 chạm ngay bằng Google ID ở trên.'
                    )
                  }
                  className="flex items-center justify-center gap-2 px-3 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Facebook ID
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setProviderNotice(
                      'Đăng nhập Apple ID cần kích hoạt Apple Provider trong Firebase Console. Hiện tại bạn có thể đăng nhập 1 chạm ngay bằng Google ID.'
                    )
                  }
                  className="flex items-center justify-center gap-2 px-3 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Apple ID
                </button>
              </div>
            </div>

            {providerNotice && (
              <div className="flex items-start gap-2 p-2.5 bg-slate-50 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-800 rounded-xl text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                <Info className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
                <span>{providerNotice}</span>
              </div>
            )}

            {authError && (
              <div className="p-2.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300">
                {authError}
              </div>
            )}

            <div className="flex items-start gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Đăng nhập 1 chạm không cần mật khẩu, dữ liệu bảo vệ theo chuẩn Zero-Trust Firestore.
              </span>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave} className="flex-1 min-h-0 flex flex-col">
            {/* Compact 2-Tab Switcher for 1-Screen Ergonomics */}
            {mode === 'onboarding' && (
              <div className="flex-none px-4 pt-2.5 pb-1 bg-slate-50/70 dark:bg-[#090E1A]/60 border-b border-slate-200/70 dark:border-slate-800">
                <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      activeTab === 'profile'
                        ? 'bg-white dark:bg-[#0D1424] text-blue-700 dark:text-blue-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <User className="w-3.5 h-3.5" />
                    Thông tin hồ sơ
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('alerts')}
                    className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                      activeTab === 'alerts'
                        ? 'bg-white dark:bg-[#0D1424] text-blue-700 dark:text-blue-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <BellRing className="w-3.5 h-3.5" />
                    Thông báo & Bot
                  </button>
                </div>
              </div>
            )}

            {/* Compact Single-Screen Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-2.5">
              {mode === 'onboarding' && activeTab === 'profile' && (
                <>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Họ và tên *
                      </label>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        required
                        maxLength={120}
                        className="w-full px-3 py-1.5 text-xs sm:text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Số điện thoại
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="0901 234 567"
                        maxLength={30}
                        className="w-full px-3 py-1.5 text-xs sm:text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  </div>

                  {profile?.role === 'employer' ? (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Tên doanh nghiệp tuyển dụng
                      </label>
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="VD: Công ty Cổ phần Công nghệ ABC"
                        maxLength={150}
                        className="w-full px-3 py-1.5 text-xs sm:text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                      />
                    </div>
                  ) : (
                    <>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Vị trí mong muốn
                        </label>
                        <input
                          type="text"
                          value={headline}
                          onChange={(e) => setHeadline(e.target.value)}
                          placeholder="VD: Senior Frontend Engineer / Product Manager"
                          maxLength={180}
                          className="w-full px-3 py-1.5 text-xs sm:text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Khu vực
                          </label>
                          <select
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                            className="w-full px-2 py-1.5 text-xs bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                          >
                            {VIETNAM_LOCATIONS.filter((l) => l !== 'Tất cả địa điểm').map((loc) => (
                              <option key={loc} value={loc}>
                                {loc}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Năm KN
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={40}
                            value={experienceYears}
                            onChange={(e) => setExperienceYears(e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none focus:border-blue-600"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                            Lương kỳ vọng
                          </label>
                          <input
                            type="text"
                            value={desiredSalary}
                            onChange={(e) => setDesiredSalary(e.target.value)}
                            placeholder="30 - 45 triệu"
                            maxLength={60}
                            className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                          Kỹ năng chính (ngăn cách dấu phẩy để AI lọc việc)
                        </label>
                        <input
                          type="text"
                          value={skillsInput}
                          onChange={(e) => setSkillsInput(e.target.value)}
                          placeholder="React, TypeScript, SQL, Product Strategy..."
                          className="w-full px-3 py-1.5 text-xs sm:text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
                        />
                      </div>
                    </>
                  )}
                </>
              )}

              {(mode === 'alerts' || activeTab === 'alerts') && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090E1A] text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <span className="truncate font-medium">Đẩy trình duyệt</span>
                      <input
                        type="checkbox"
                        checked={pushAlertsEnabled}
                        onChange={(e) => setPushAlertsEnabled(e.target.checked)}
                        className="w-3.5 h-3.5 accent-blue-700 shrink-0"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090E1A] text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                      <span className="truncate font-medium">Tổng hợp Email AI</span>
                      <input
                        type="checkbox"
                        checked={emailAlertsEnabled}
                        onChange={(e) => setEmailAlertsEnabled(e.target.checked)}
                        className="w-3.5 h-3.5 accent-blue-700 shrink-0"
                      />
                    </label>
                  </div>

                  <div>
                    <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1.5">
                      Ngành nghề ưu tiên ({alertCategories.length})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {JOB_CATEGORIES.filter((c) => c !== 'Tất cả ngành nghề').map((cat) => {
                        const active = alertCategories.includes(cat);
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => toggleAlertCategory(cat)}
                            className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer ${
                              active
                                ? 'bg-blue-700 border-blue-700 text-white'
                                : 'bg-white dark:bg-[#090E1A] border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-blue-600'
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <BotAlertsPanel
                    mode="candidate"
                    compact
                    recipientLabel={profile?.displayName || displayName || 'Ứng viên ViecAi.asia'}
                  />
                </div>
              )}

              {formError && (
                <div className="p-2.5 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300">
                  {formError}
                </div>
              )}
            </div>

            {/* Always-Visible Sticky Footer */}
            <div className="flex-none flex items-center justify-end gap-2.5 px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090E1A]">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Để sau
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-xl disabled:opacity-60 transition-colors cursor-pointer shadow-xs"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                {saving ? 'Đang lưu...' : 'Lưu thiết lập'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
