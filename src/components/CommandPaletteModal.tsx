import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  Briefcase,
  Calculator,
  FileCheck2,
  MapPin,
  Sparkles,
  Award,
  MessageSquare,
  Building2,
  BadgeCheck,
  BookOpen,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { AppView, Job, JobSearchFilterPreset } from '../types';

interface CommandPaletteModalProps {
  open: boolean;
  jobs: Job[];
  onClose: () => void;
  onNavigateView: (view: AppView, subAction?: string) => void;
  onApplySmartJobSearch: (preset: JobSearchFilterPreset) => void;
}

function parseVietnameseJobIntent(raw: string): JobSearchFilterPreset | null {
  const q = raw.trim();
  if (!q) return null;
  const lower = q.toLowerCase();

  let location: string | undefined;
  if (/(hcm|hồ chí minh|sài gòn|saigon|quận 1|quận 7|thủ đức)/i.test(lower)) {
    location = 'TP. Hồ Chí Minh';
  } else if (/(hà nội|ha noi|hn|cầu giấy|ba đình)/i.test(lower)) {
    location = 'Hà Nội';
  } else if (/(đà nẵng|da nang|đn)/i.test(lower)) {
    location = 'Đà Nẵng';
  }

  let workMode: 'all' | Job['workMode'] | undefined;
  if (/remote|từ xa/i.test(lower)) workMode = 'remote';
  else if (/hybrid|linh hoạt/i.test(lower)) workMode = 'hybrid';
  else if (/onsite|văn phòng/i.test(lower)) workMode = 'onsite';

  let minSalary: number | undefined;
  const salMatch = lower.match(/(\d{1,3})\s*(tr|triệu|trieu|m)/i);
  if (salMatch) {
    const val = Number(salMatch[1]);
    if (val >= 5 && val <= 200) minSalary = val;
  }

  const onlyUrgent = /gấp|urgent|ngay/i.test(lower);

  const cleanedKeyword = q
    .replace(/(lương|luong|trên|tren|từ|tu|tại|tai|ở|o|gần|gan|việc|viec|tìm|tim)/gi, ' ')
    .replace(/\d{1,3}\s*(tr|triệu|trieu|m)\b/gi, ' ')
    .replace(/(tp\.?\s*hồ chí minh|hồ chí minh|sài gòn|hcm|hà nội|ha noi|đà nẵng|da nang|remote|hybrid|onsite|văn phòng|từ xa|tuyển gấp|gấp)/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    keyword: cleanedKeyword,
    location,
    workMode,
    minSalary,
    onlyUrgent,
  };
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  jobs,
  onClose,
  onNavigateView,
  onApplySmartJobSearch,
}) => {
  const [queryText, setQueryText] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQueryText('');
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const parsedIntent = useMemo(() => parseVietnameseJobIntent(queryText), [queryText]);

  const quickActions = useMemo(
    () => [
      {
        id: 'top-companies',
        label: 'Top Công ty Pro đang tuyển & Gian hàng Văn phòng',
        hint: 'Xác thực MST, dải lương công khai & tốc độ phản hồi HR',
        icon: Building2,
        keywords: 'cong ty topcv vietnamworks doanh nghiep pro gian hang van phong',
        run: () => onNavigateView('companies'),
      },
      {
        id: 'gross-net',
        label: 'Tính lương Gross ↔ Net & So sánh Offer',
        hint: 'Chuẩn thuế TNCN & BHXH Việt Nam',
        icon: Calculator,
        keywords: 'luong gross net thue bhxh offer',
        run: () => onNavigateView('tools', 'salary'),
      },
      {
        id: 'ot-bhtn',
        label: 'Tính lương OT (150–300%) & Bảo hiểm Thất nghiệp',
        hint: 'Tính lương tăng ca, trợ cấp BHTN & thưởng tháng 13',
        icon: Clock,
        keywords: 'ot tang ca bhtn that nghiep thuong thang 13 quyet toan',
        run: () => onNavigateView('tools', 'labor-finance'),
      },
      {
        id: 'contract-ai',
        label: 'AI Soi Hợp Đồng Lao Động & Offer Letter',
        hint: 'Phát hiện điều khoản bất lợi theo Bộ luật Lao động VN',
        icon: FileCheck2,
        keywords: 'hop dong thu viec phap ly luat lao dong soi offer ai',
        run: () => onNavigateView('tools', 'contract'),
      },
      {
        id: 'skill-passport',
        label: 'Hồ sơ Năng lực Công khai (Skill Passport)',
        hint: 'Trang hồ sơ tương tác gắn chứng nhận năng lực & chia sẻ link',
        icon: BadgeCheck,
        keywords: 'skill passport ho so cong khai portfolio link cv',
        run: () => onNavigateView('tools', 'passport'),
      },
      {
        id: 'interview-vault',
        label: 'Kho Đề Phỏng Vấn Thực Chiến (Interview Vault)',
        hint: 'Câu hỏi phỏng vấn thật theo từng công ty & mẹo vượt vòng',
        icon: BookOpen,
        keywords: 'kho de phong van cau hoi review cong ty fpt vng saigoncloud',
        run: () => onNavigateView('ecosystem', 'vault'),
      },
      {
        id: 'job-map',
        label: 'Bản đồ Việc làm Miễn phí & Ước tính giờ đi làm',
        hint: 'OpenStreetMap tương tác tại TP.HCM, Hà Nội, Đà Nẵng',
        icon: MapPin,
        keywords: 'ban do map gan nha di chuyen openstreetmap',
        run: () => onNavigateView('ecosystem', 'map'),
      },
      {
        id: 'cv-builder',
        label: 'Tạo & Quét CV Chuẩn ATS bằng AI',
        hint: 'Tải lên PDF/ảnh để AI bóc tách & tối ưu điểm ATS',
        icon: Sparkles,
        keywords: 'cv resume ats tao cv quet pdf',
        run: () => onNavigateView('cv-builder'),
      },
      {
        id: 'mock-interview',
        label: 'Phòng Luyện Phỏng Vấn Video AI theo đúng JD',
        hint: 'AI đóng vai Hiring Manager chấm điểm chuẩn STAR',
        icon: Award,
        keywords: 'phong van video star luyen tap test nang luc',
        run: () => onNavigateView('assessments'),
      },
      {
        id: 'employer',
        label: 'Cổng Nhà tuyển dụng (HR Copilot · ATS · Headhunt AI)',
        hint: 'Sàng lọc giải thích AI, chống bơ ứng viên & đăng tin',
        icon: Building2,
        keywords: 'nha tuyen dung hr ats headhunt dang tin',
        run: () => onNavigateView('employer'),
      },
      {
        id: 'messages',
        label: 'Tin nhắn Trực tiếp với Nhà tuyển dụng',
        hint: 'Trao đổi thời gian thực với HR không qua trung gian',
        icon: MessageSquare,
        keywords: 'tin nhan chat hr nhan tin',
        run: () => onNavigateView('messages'),
      },
    ],
    [onNavigateView]
  );

  const filteredActions = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return quickActions.slice(0, 6);
    return quickActions.filter(
      (a) =>
        a.label.toLowerCase().includes(q) ||
        a.hint.toLowerCase().includes(q) ||
        a.keywords.includes(q)
    );
  }, [quickActions, queryText]);

  const matchedJobs = useMemo(() => {
    const active = jobs.filter((j) => j.status === 'active');
    const q = queryText.trim().toLowerCase();
    if (!q) return active.slice(0, 3);
    const terms = (parsedIntent?.keyword || q).toLowerCase().split(/\s+/).filter(Boolean);
    return active
      .filter((job) => {
        if (parsedIntent?.location && job.location !== parsedIntent.location) return false;
        if (parsedIntent?.workMode && parsedIntent.workMode !== 'all' && job.workMode !== parsedIntent.workMode)
          return false;
        if (parsedIntent?.minSalary && job.salaryMax < parsedIntent.minSalary) return false;
        if (terms.length === 0) return true;
        const hay = `${job.title} ${job.companyName} ${job.location} ${job.category} ${job.skills.join(' ')}`.toLowerCase();
        return terms.some((t) => hay.includes(t));
      })
      .slice(0, 4);
  }, [jobs, queryText, parsedIntent]);

  if (!open) return null;

  const hasSmartFilters = Boolean(
    parsedIntent &&
      (parsedIntent.location || parsedIntent.workMode || parsedIntent.minSalary || parsedIntent.keyword)
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050811]/70 backdrop-blur-xs flex items-start justify-center pt-[10vh] px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Row */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <Search className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && hasSmartFilters && parsedIntent) {
                onApplySmartJobSearch(parsedIntent);
                onClose();
              }
            }}
            placeholder='Gõ tự nhiên: "React lương trên 35tr TP.HCM hybrid" hoặc "Công ty Pro"...'
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng lệnh"
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[68vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
          {/* Smart Natural-Language Filter Action */}
          {hasSmartFilters && parsedIntent && (
            <div className="p-3 bg-blue-50/70 dark:bg-blue-950/40">
              <button
                type="button"
                onClick={() => {
                  onApplySmartJobSearch(parsedIntent);
                  onClose();
                }}
                className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#090E1A] border border-blue-200 dark:border-blue-800 hover:border-blue-600 text-left transition-colors cursor-pointer"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-bold text-blue-800 dark:text-blue-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    Áp dụng bộ lọc thông minh ngay
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                    {[
                      parsedIntent.keyword ? `Từ khóa: "${parsedIntent.keyword}"` : null,
                      parsedIntent.location ? `Khu vực: ${parsedIntent.location}` : null,
                      parsedIntent.workMode ? `Hình thức: ${parsedIntent.workMode}` : null,
                      parsedIntent.minSalary ? `Lương ≥ ${parsedIntent.minSalary} Tr` : null,
                      parsedIntent.onlyUrgent ? 'Tuyển gấp' : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
              </button>
            </div>
          )}

          {/* Matched Jobs */}
          {matchedJobs.length > 0 && (
            <div className="p-3 space-y-1">
              <div className="px-2 py-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Việc làm khớp nhanh
              </div>
              {matchedJobs.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => {
                    onApplySmartJobSearch({ selectedJobId: job.id });
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/80 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Briefcase className="w-4 h-4 text-blue-700 dark:text-blue-400 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {job.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {job.companyName} · {job.location} · {job.level}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-mono tabular-nums font-bold text-blue-700 dark:text-blue-400 whitespace-nowrap shrink-0">
                    {job.salaryMin}–{job.salaryMax} Tr
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Quick Tools & Views */}
          <div className="p-3 space-y-1">
            <div className="px-2 py-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Công cụ & Điều hướng nhanh
            </div>
            {filteredActions.map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => {
                    act.run();
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/80 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {act.label}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">{act.hint}</div>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-4 py-2.5 bg-slate-50 dark:bg-[#090E1A] border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>Gợi ý: thử gõ &ldquo;AI trên 45tr TP.HCM&rdquo; hoặc &ldquo;Công ty Pro&rdquo;</span>
          <span className="font-mono">ESC để đóng</span>
        </div>
      </div>
    </div>
  );
};
