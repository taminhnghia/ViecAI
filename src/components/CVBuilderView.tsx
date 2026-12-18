import React, { useRef, useState } from 'react';
import {
  Sparkles,
  Save,
  Printer,
  Plus,
  Trash2,
  Loader2,
  CheckCircle2,
  FileText,
  Upload,
  QrCode,
  ClipboardPaste,
  UserCheck,
  X,
} from 'lucide-react';
import { CVDocument, UserProfile } from '../types';
import { enhanceCVWithAI, EnhancedCVResult, parseCVFile } from '../services/aiService';

interface CVBuilderViewProps {
  userProfile: UserProfile | null;
  savedCVs: CVDocument[];
  onRequireAuth: () => void;
  onSaveCV: (cv: CVDocument) => Promise<void>;
  onDeleteCV: (cvId: string) => Promise<void>;
  onSyncProfileFromCV?: (updates: Partial<UserProfile>) => Promise<void>;
  onOpenQRPortfolio?: () => void;
}

const createDefaultCV = (profile: UserProfile | null): CVDocument => ({
  userId: profile?.uid || '',
  title: 'CV Chuyên nghiệp 2027',
  template: 'executive',
  fullName: profile?.displayName || 'Nguyễn Minh Anh',
  roleTitle: profile?.headline || 'Senior Frontend Engineer',
  email: profile?.email || 'minhanh.dev@example.vn',
  phone: profile?.phone || '0908 456 789',
  location: profile?.location || 'TP. Hồ Chí Minh',
  summary:
    'Kỹ sư phát triển sản phẩm web với hơn 4 năm kinh nghiệm xây dựng ứng dụng React/TypeScript quy mô lớn, tối ưu tốc độ tải trang giảm 42% và nâng cao tỷ lệ chuyển đổi người dùng trên thiết bị di động.',
  skills:
    profile?.skills && profile.skills.length > 0
      ? profile.skills
      : ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'Node.js', 'SQL', 'System Design'],
  experiences: [
    {
      company: 'Công ty Công nghệ FinTech Việt Nam',
      role: 'Senior Frontend Engineer',
      period: '03/2024 - Hiện tại',
      highlights:
        'Dẫn dắt kiến trúc giao diện cổng thanh toán phục vụ 2,5 triệu người dùng/tháng; xây dựng Design System tái sử dụng giúp rút ngắn 35% thời gian ra mắt tính năng mới.',
    },
    {
      company: 'Digital Studio Sài Gòn',
      role: 'Frontend Developer',
      period: '06/2021 - 02/2024',
      highlights:
        'Phát triển 6 ứng dụng thương mại điện tử đa nền tảng, tối ưu Core Web Vitals đạt 96/100 và phối hợp chặt chẽ cùng đội UI/UX.',
    },
  ],
  education: [
    {
      school: 'Đại học Bách Khoa TP. Hồ Chí Minh',
      degree: 'Cử nhân Khoa học Máy tính — Loại Giỏi',
      period: '2017 - 2021',
    },
  ],
  projects: [
    {
      name: 'Nền tảng phân tích doanh thu thời gian thực',
      role: 'Lead Frontend',
      impact: 'Giúp hơn 180 doanh nghiệp SME theo dõi dòng tiền tức thì với độ trễ dưới 200ms.',
    },
  ],
  atsScore: 82,
  aiFeedback: 'Nhấn "Tối ưu CV bằng AI" để Gemini phân tích từ khóa ATS và nâng cấp câu chữ định lượng thành tựu.',
});

export const CVBuilderView: React.FC<CVBuilderViewProps> = ({
  userProfile,
  savedCVs,
  onRequireAuth,
  onSaveCV,
  onDeleteCV,
  onSyncProfileFromCV,
  onOpenQRPortfolio,
}) => {
  const [cv, setCv] = useState<CVDocument>(() => savedCVs[0] || createDefaultCV(userProfile));
  const [skillsText, setSkillsText] = useState((savedCVs[0]?.skills || createDefaultCV(userProfile).skills).join(', '));
  const [targetRole, setTargetRole] = useState(cv.roleTitle);
  const [enhancing, setEnhancing] = useState(false);
  const [parsingFile, setParsingFile] = useState(false);
  const [aiPreview, setAiPreview] = useState<EnhancedCVResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [syncingProfile, setSyncingProfile] = useState(false);
  const [pasteModalOpen, setPasteModalOpen] = useState(false);
  const [pastedCVText, setPastedCVText] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadCV = (docItem: CVDocument) => {
    setCv(docItem);
    setSkillsText((docItem.skills || []).join(', '));
    setTargetRole(docItem.roleTitle);
    setAiPreview(null);
    setStatusMessage(null);
  };

  const handleNewCV = () => {
    const fresh = createDefaultCV(userProfile);
    setCv(fresh);
    setSkillsText(fresh.skills.join(', '));
    setTargetRole(fresh.roleTitle);
    setAiPreview(null);
    setStatusMessage(null);
  };

  const syncSkills = (val: string) => {
    setSkillsText(val);
    const list = val
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 25);
    setCv((prev) => ({ ...prev, skills: list }));
  };

  const handleUploadCVFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      setErrorMessage('Tệp CV vượt quá 6MB. Vui lòng chọn tệp PDF, ảnh (PNG/JPG) hoặc TXT nhẹ hơn.');
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);
    setParsingFile(true);
    try {
      let payload: { fileName: string; mimeType: string; base64Data?: string; rawText?: string };
      if (file.type === 'text/plain' || file.name.toLowerCase().endsWith('.txt')) {
        const rawText = await file.text();
        payload = { fileName: file.name, mimeType: 'text/plain', rawText };
      } else {
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const res = String(reader.result || '');
            const idx = res.indexOf(',');
            resolve(idx >= 0 ? res.slice(idx + 1) : res);
          };
          reader.onerror = () => reject(new Error('Không đọc được tệp CV.'));
          reader.readAsDataURL(file);
        });
        payload = {
          fileName: file.name,
          mimeType: file.type || 'application/pdf',
          base64Data,
        };
      }

      const parsed = await parseCVFile(payload);
      const nextSkills = (parsed.skills || []).slice(0, 25);
      setCv((prev) => ({
        ...prev,
        id: undefined,
        title: `CV trích xuất — ${file.name.replace(/\.[^.]+$/, '')}`.slice(0, 150),
        fullName: parsed.fullName || prev.fullName,
        roleTitle: parsed.roleTitle || prev.roleTitle,
        email: parsed.email || prev.email,
        phone: parsed.phone || prev.phone,
        location: parsed.location || prev.location,
        summary: parsed.summary || prev.summary,
        skills: nextSkills.length > 0 ? nextSkills : prev.skills,
        experiences: parsed.experiences?.length > 0 ? parsed.experiences : prev.experiences,
        education: parsed.education?.length > 0 ? parsed.education : prev.education,
        projects: parsed.projects?.length > 0 ? parsed.projects : prev.projects,
        atsScore: Math.max(0, Math.min(100, Math.round(parsed.atsScore || 80))),
        aiFeedback: parsed.aiFeedback || prev.aiFeedback,
      }));
      if (nextSkills.length > 0) setSkillsText(nextSkills.join(', '));
      if (parsed.roleTitle) setTargetRole(parsed.roleTitle);
      setStatusMessage(
        `AI đã bóc tách tự động CV "${file.name}" (Điểm ATS: ${parsed.atsScore}/100). Bấm "Đồng bộ lên Hồ sơ" hoặc "Lưu CV" để ghép việc ngay.`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Không thể bóc tách tệp CV bằng AI.');
    } finally {
      setParsingFile(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleParseLinkedInText = async () => {
    if (pastedCVText.trim().length < 30) {
      setErrorMessage('Vui lòng dán tối thiểu 30 ký tự từ hồ sơ LinkedIn hoặc CV cũ của bạn.');
      return;
    }
    setErrorMessage(null);
    setStatusMessage(null);
    setParsingFile(true);
    try {
      const parsed = await parseCVFile({
        fileName: 'linkedin-profile.txt',
        mimeType: 'text/plain',
        rawText: pastedCVText.trim(),
      });
      const nextSkills = (parsed.skills || []).slice(0, 25);
      setCv((prev) => ({
        ...prev,
        id: undefined,
        title: `CV LinkedIn AI — ${parsed.roleTitle || 'Chuyên nghiệp'}`.slice(0, 150),
        fullName: parsed.fullName || prev.fullName,
        roleTitle: parsed.roleTitle || prev.roleTitle,
        email: parsed.email || prev.email,
        phone: parsed.phone || prev.phone,
        location: parsed.location || prev.location,
        summary: parsed.summary || prev.summary,
        skills: nextSkills.length > 0 ? nextSkills : prev.skills,
        experiences: parsed.experiences?.length > 0 ? parsed.experiences : prev.experiences,
        education: parsed.education?.length > 0 ? parsed.education : prev.education,
        projects: parsed.projects?.length > 0 ? parsed.projects : prev.projects,
        atsScore: Math.max(0, Math.min(100, Math.round(parsed.atsScore || 84))),
        aiFeedback: parsed.aiFeedback || prev.aiFeedback,
      }));
      if (nextSkills.length > 0) setSkillsText(nextSkills.join(', '));
      if (parsed.roleTitle) setTargetRole(parsed.roleTitle);
      setPasteModalOpen(false);
      setPastedCVText('');
      setStatusMessage(
        `AI đã bóc tách hồ sơ LinkedIn/CV (ATS ${parsed.atsScore}/100). Bấm "Đồng bộ lên Hồ sơ" để AI tự động điền kỹ năng & ghép việc!`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Không thể bóc tách nội dung LinkedIn/CV.');
    } finally {
      setParsingFile(false);
    }
  };

  const handleSyncToProfile = async () => {
    if (!userProfile) {
      onRequireAuth();
      return;
    }
    if (!onSyncProfileFromCV) return;
    setSyncingProfile(true);
    setErrorMessage(null);
    try {
      await onSyncProfileFromCV({
        displayName: cv.fullName.trim().slice(0, 120) || userProfile.displayName,
        headline: cv.roleTitle.trim().slice(0, 180),
        phone: cv.phone.trim().slice(0, 30),
        location: cv.location.trim().slice(0, 100) || userProfile.location,
        skills: cv.skills.slice(0, 20),
        onboardingCompleted: true,
      });
      setStatusMessage('Đã đồng bộ 1 chạm Kỹ năng, Vị trí & Thông tin CV lên Hồ sơ ứng viên để AI tự ghép việc!');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Không thể đồng bộ hồ sơ.');
    } finally {
      setSyncingProfile(false);
    }
  };

  const handleEnhanceAI = async () => {
    setErrorMessage(null);
    setEnhancing(true);
    try {
      const result = await enhanceCVWithAI(cv, targetRole || cv.roleTitle);
      setAiPreview(result);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Lỗi khi tối ưu CV bằng AI.');
    } finally {
      setEnhancing(false);
    }
  };

  const applyAIEnhancement = () => {
    if (!aiPreview) return;
    const mergedSkills = Array.from(new Set([...cv.skills, ...aiPreview.suggestedSkills])).slice(0, 25);
    setCv((prev) => ({
      ...prev,
      summary: aiPreview.improvedSummary || prev.summary,
      skills: mergedSkills,
      experiences:
        aiPreview.improvedExperiences?.length > 0 ? aiPreview.improvedExperiences : prev.experiences,
      atsScore: Math.max(0, Math.min(100, Math.round(aiPreview.atsScore || 90))),
      aiFeedback: aiPreview.feedback || prev.aiFeedback,
    }));
    setSkillsText(mergedSkills.join(', '));
    setStatusMessage('Đã áp dụng bản nâng cấp CV chuẩn ATS từ AI. Nhấn "Lưu CV" để đồng bộ lên tài khoản.');
    setAiPreview(null);
  };

  const handleSave = async () => {
    if (!userProfile) {
      onRequireAuth();
      return;
    }
    setErrorMessage(null);
    setSaving(true);
    try {
      await onSaveCV({
        ...cv,
        userId: userProfile.uid,
        title: cv.title.trim().slice(0, 150) || 'CV của tôi',
        fullName: cv.fullName.trim().slice(0, 120) || userProfile.displayName,
        roleTitle: cv.roleTitle.trim().slice(0, 120) || 'Ứng viên',
      });
      setStatusMessage('Đã lưu CV lên đám mây thành công. Bạn có thể dùng CV này để ứng tuyển ngay.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Không thể lưu CV.');
    } finally {
      setSaving(false);
    }
  };

  const updateExperience = (idx: number, field: keyof CVDocument['experiences'][0], val: string) => {
    setCv((prev) => ({
      ...prev,
      experiences: prev.experiences.map((item, i) => (i === idx ? { ...item, [field]: val } : item)),
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Trình tạo & Nâng cấp CV thông minh bằng AI
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Chỉnh sửa trực tiếp, chấm điểm tương thích ATS, tối ưu hóa mô tả thành tựu bằng Gemini AI và xuất PDF chuẩn in ấn.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,application/pdf,image/png,image/jpeg,text/plain"
            onChange={handleUploadCVFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={parsingFile}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-900 dark:text-blue-200 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 disabled:opacity-60 cursor-pointer"
          >
            {parsingFile ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-700 dark:text-blue-400" />
            ) : (
              <Upload className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            )}
            {parsingFile ? 'AI đang đọc...' : 'Import CV (PDF/Ảnh)'}
          </button>
          <button
            type="button"
            onClick={() => setPasteModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-900 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-lg hover:bg-indigo-100 dark:hover:bg-indigo-900/50 cursor-pointer"
          >
            <ClipboardPaste className="w-3.5 h-3.5 text-indigo-700 dark:text-indigo-400" />
            Dán LinkedIn / CV
          </button>
          {onSyncProfileFromCV && (
            <button
              type="button"
              onClick={handleSyncToProfile}
              disabled={syncingProfile}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-900 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/50 disabled:opacity-60 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
              {syncingProfile ? 'Đang đồng bộ...' : 'Auto-Fill Hồ sơ'}
            </button>
          )}
          {onOpenQRPortfolio && (
            <button
              type="button"
              onClick={onOpenQRPortfolio}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-900 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer"
            >
              <QrCode className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
              Mã QR CV
            </button>
          )}
          <button
            type="button"
            onClick={handleNewCV}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            CV mới
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Xuất PDF
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 shadow-sm shadow-blue-900/20 disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Đang lưu...' : 'Lưu CV'}
          </button>
        </div>
      </div>

      {/* Paste LinkedIn / CV Text AI Auto-Fill Modal */}
      {pasteModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#050811]/75 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setPasteModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-xl p-5 space-y-3.5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                  Import LinkedIn / CV văn bản 1 chạm bằng AI
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Dán toàn bộ nội dung hồ sơ LinkedIn, About & Experience — Gemini AI sẽ tự điền chuẩn ATS trong 5 giây.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              rows={8}
              value={pastedCVText}
              onChange={(e) => setPastedCVText(e.target.value)}
              placeholder="Dán nội dung LinkedIn hoặc CV cũ của bạn vào đây (Họ tên, Kinh nghiệm, Kỹ năng, Học vấn)..."
              className="w-full p-3 text-xs bg-slate-50 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPasteModalOpen(false)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleParseLinkedInText}
                disabled={parsingFile || pastedCVText.trim().length < 30}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                {parsingFile ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                {parsingFile ? 'AI đang bóc tách...' : 'Bóc tách & Điền CV ngay'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Saved CVs Bar */}
      {savedCVs.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 viecai-card rounded-xl p-3">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-2">CV đã lưu ({savedCVs.length}):</span>
          {savedCVs.map((item) => (
            <div key={item.id} className="inline-flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
              <button
                type="button"
                onClick={() => loadCV(item)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                  cv.id === item.id
                    ? 'bg-white dark:bg-[#0D1424] text-blue-700 dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <FileText className="w-3 h-3 text-blue-700 dark:text-blue-400" />
                {item.title} · ATS {item.atsScore}
              </button>
              {item.id && (
                <button
                  type="button"
                  onClick={() => onDeleteCV(item.id!)}
                  aria-label="Xóa CV"
                  className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {statusMessage && (
        <div className="flex items-center gap-2 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-medium text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
          {statusMessage}
        </div>
      )}
      {errorMessage && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
          {errorMessage}
        </div>
      )}

      {/* Split Workspace: Editor Left + Live A4 Preview Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Editor + AI Co-Pilot */}
        <div className="xl:col-span-6 space-y-5">
          {/* AI Upgrade Box */}
          <div className="viecai-hero-surface text-white border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold">Trợ lý Nâng cấp CV chuẩn ATS bằng AI</h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Nhập vị trí mục tiêu để AI viết lại thành tựu sắc nét và bổ sung từ khóa nhà tuyển dụng tìm kiếm
                </p>
              </div>
              <div className="text-right font-mono tabular-nums">
                <div className="text-xs text-slate-400">Điểm ATS hiện tại</div>
                <div className="text-xl font-bold text-amber-300">{cv.atsScore}/100</div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder="Vị trí ứng tuyển mục tiêu (VD: Senior Product Manager)"
                className="flex-1 px-3.5 py-2 text-sm bg-slate-900/90 border border-slate-700 rounded-lg text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={handleEnhanceAI}
                disabled={enhancing}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg disabled:opacity-60 transition-colors whitespace-nowrap cursor-pointer"
              >
                {enhancing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-amber-300" />}
                {enhancing ? 'AI đang nâng cấp...' : 'Nâng cấp CV bằng AI'}
              </button>
            </div>

            {aiPreview && (
              <div className="bg-slate-900/90 border border-slate-700 rounded-lg p-4 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-amber-300">
                    Đề xuất nâng cấp hoàn tất · Điểm ATS mới: {aiPreview.atsScore}/100
                  </span>
                  <button
                    type="button"
                    onClick={applyAIEnhancement}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-md cursor-pointer"
                  >
                    Áp dụng vào CV
                  </button>
                </div>
                <p className="text-slate-200 leading-relaxed">{aiPreview.feedback}</p>
                <div>
                  <span className="text-slate-400">Từ khóa ATS đề xuất: </span>
                  <span className="text-white">{aiPreview.suggestedSkills.join(' · ')}</span>
                </div>
              </div>
            )}
          </div>

          {/* Form Editor */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tên hồ sơ CV</label>
                <input
                  type="text"
                  value={cv.title}
                  onChange={(e) => setCv((p) => ({ ...p, title: e.target.value }))}
                  className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mẫu trình bày</label>
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {(
                    [
                      ['executive', 'Chuyên gia'],
                      ['modern', 'Hiện đại'],
                      ['minimal', 'Tối giản'],
                    ] as const
                  ).map(([tpl, label]) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => setCv((p) => ({ ...p, template: tpl }))}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                        cv.template === tpl ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Họ và tên</label>
                <input
                  type="text"
                  value={cv.fullName}
                  onChange={(e) => setCv((p) => ({ ...p, fullName: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Chức danh chuyên môn</label>
                <input
                  type="text"
                  value={cv.roleTitle}
                  onChange={(e) => setCv((p) => ({ ...p, roleTitle: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={cv.email}
                  onChange={(e) => setCv((p) => ({ ...p, email: e.target.value }))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Điện thoại & Thành phố</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={cv.phone}
                    onChange={(e) => setCv((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                  <input
                    type="text"
                    value={cv.location}
                    onChange={(e) => setCv((p) => ({ ...p, location: e.target.value }))}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tóm tắt nghề nghiệp</label>
              <textarea
                rows={3}
                value={cv.summary}
                onChange={(e) => setCv((p) => ({ ...p, summary: e.target.value }))}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kỹ năng cốt lõi (phân tách bởi dấu phẩy)
              </label>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => syncSkills(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>

            {/* Experiences */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-900">Kinh nghiệm làm việc</h3>
                <button
                  type="button"
                  onClick={() =>
                    setCv((p) => ({
                      ...p,
                      experiences: [
                        ...p.experiences,
                        { company: '', role: '', period: '', highlights: '' },
                      ].slice(0, 10),
                    }))
                  }
                  className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  + Thêm kinh nghiệm
                </button>
              </div>

              {cv.experiences.map((exp, idx) => (
                <div key={idx} className="p-4 bg-slate-50 rounded-lg space-y-2.5 border border-slate-200/80">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={exp.company}
                      onChange={(e) => updateExperience(idx, 'company', e.target.value)}
                      placeholder="Tên công ty"
                      className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                    />
                    <input
                      type="text"
                      value={exp.role}
                      onChange={(e) => updateExperience(idx, 'role', e.target.value)}
                      placeholder="Vị trí đảm nhiệm"
                      className="px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                    />
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={exp.period}
                        onChange={(e) => updateExperience(idx, 'period', e.target.value)}
                        placeholder="01/2023 - Hiện tại"
                        className="flex-1 px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setCv((p) => ({
                            ...p,
                            experiences: p.experiences.filter((_, i) => i !== idx),
                          }))
                        }
                        aria-label="Xóa kinh nghiệm"
                        className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={exp.highlights}
                    onChange={(e) => updateExperience(idx, 'highlights', e.target.value)}
                    placeholder="Thành tựu cụ thể có số liệu..."
                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-md"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Live A4 Printable Preview */}
        <div className="xl:col-span-6">
          <div
            id="cv-print-area"
            className={`bg-white border border-slate-200 rounded-xl p-8 sm:p-10 space-y-6 shadow-sm ${
              cv.template === 'modern'
                ? 'border-t-4 border-t-blue-700'
                : cv.template === 'executive'
                  ? 'border-t-4 border-t-[#090E1A]'
                  : ''
            }`}
          >
            <header className="pb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
                  {cv.fullName || 'Họ và tên'}
                </h2>
                <p className="text-base font-semibold text-blue-800 mt-0.5">
                  {cv.roleTitle || 'Chức danh chuyên môn'}
                </p>
              </div>
              <div className="text-xs text-slate-600 space-y-0.5 sm:text-right">
                <div>{cv.email}</div>
                <div className="font-mono tabular-nums">{cv.phone}</div>
                <div>{cv.location}</div>
              </div>
            </header>

            <section className="space-y-1.5">
              <h3 className="text-xs font-bold tracking-wide text-slate-900 border-b border-slate-100 pb-1">
                Tóm tắt năng lực
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">{cv.summary}</p>
            </section>

            <section className="space-y-1.5">
              <h3 className="text-xs font-bold tracking-wide text-slate-900 border-b border-slate-100 pb-1">
                Kỹ năng chuyên môn
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">
                {cv.skills.join(' · ')}
              </p>
            </section>

            <section className="space-y-3">
              <h3 className="text-xs font-bold tracking-wide text-slate-900 border-b border-slate-100 pb-1">
                Kinh nghiệm làm việc
              </h3>
              <div className="space-y-4">
                {cv.experiences.map((exp, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <div className="text-sm font-bold text-slate-900">
                        {exp.role || 'Chức danh'} — <span className="font-semibold text-slate-700">{exp.company}</span>
                      </div>
                      <span className="text-xs font-mono tabular-nums text-slate-500">{exp.period}</span>
                    </div>
                    <p className="text-sm text-slate-700 leading-relaxed">{exp.highlights}</p>
                  </div>
                ))}
              </div>
            </section>

            {cv.projects.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-xs font-bold tracking-wide text-slate-900 border-b border-slate-100 pb-1">
                  Dự án tiêu biểu
                </h3>
                {cv.projects.map((proj, idx) => (
                  <div key={idx} className="text-sm text-slate-700">
                    <span className="font-bold text-slate-900">{proj.name}</span> ({proj.role}): {proj.impact}
                  </div>
                ))}
              </section>
            )}

            {cv.education.length > 0 && (
              <section className="space-y-2">
                <h3 className="text-xs font-bold tracking-wide text-slate-900 border-b border-slate-100 pb-1">
                  Học vấn
                </h3>
                {cv.education.map((edu, idx) => (
                  <div key={idx} className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <div>
                      <span className="font-bold text-slate-900">{edu.school}</span> — {edu.degree}
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-500">{edu.period}</span>
                  </div>
                ))}
              </section>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
