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
  Bookmark,
  Globe,
  Flame,
  SlidersHorizontal,
} from 'lucide-react';
import { AppView, Company, Job, JobSearchFilterPreset } from '../types';

interface CommandPaletteModalProps {
  open: boolean;
  jobs: Job[];
  companies: Company[];
  onClose: () => void;
  onNavigateView: (view: AppView, subAction?: string) => void;
  onApplySmartJobSearch: (preset: JobSearchFilterPreset) => void;
  onInspectCompany: (companyId: string) => void;
}

type SearchScope = 'all' | 'jobs' | 'companies' | 'skills' | 'tools';

const HOT_SKILL_PRESETS = [
  { label: 'React / TypeScript', keyword: 'React' },
  { label: 'AI / LLM / Python', keyword: 'Python' },
  { label: 'Golang / Backend', keyword: 'Golang' },
  { label: 'Product Manager', keyword: 'Product' },
  { label: 'UI/UX & Figma', keyword: 'Figma' },
  { label: 'Growth Marketing', keyword: 'Growth' },
  { label: 'SQL / Data Analyst', keyword: 'SQL' },
  { label: 'B2B Sales / SaaS', keyword: 'Sales' },
];

function parseVietnameseJobIntent(raw: string): JobSearchFilterPreset | null {
  const q = raw.trim();
  if (!q) return null;
  const lower = q.toLowerCase();

  let location: string | undefined;
  if (/(hcm|hồ chí minh|sài gòn|saigon|quận 1|quận 7|thủ đức)/i.test(lower)) {
    location = 'TP. Hồ Chí Minh';
  } else if (/(hà nội|ha noi|hn|cầu giấy|ba đình)/i.test(lower)) {
    location = 'Hà Nội';
  } else if (/(đà nẵng|da nang|đn|hải châu|sơn trà)/i.test(lower)) {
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
  const onlySaved = /yêu thích|yeu thich|đã lưu|da luu|xem xét/i.test(lower);

  const cleanedKeyword = q
    .replace(/(lương|luong|trên|tren|từ|tu|tại|tai|ở|o|gần|gan|việc|viec|tìm|tim)/gi, ' ')
    .replace(/\d{1,3}\s*(tr|triệu|trieu|m)\b/gi, ' ')
    .replace(
      /(tp\.?\s*hồ chí minh|hồ chí minh|sài gòn|hcm|hà nội|ha noi|đà nẵng|da nang|remote|hybrid|onsite|văn phòng|từ xa|tuyển gấp|gấp|yêu thích|đã lưu)/gi,
      ' '
    )
    .replace(/\s+/g, ' ')
    .trim();

  return {
    keyword: cleanedKeyword,
    location,
    workMode,
    minSalary,
    onlyUrgent,
    onlySaved: onlySaved || undefined,
  };
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  jobs,
  companies,
  onClose,
  onNavigateView,
  onApplySmartJobSearch,
  onInspectCompany,
}) => {
  const [queryText, setQueryText] = useState('');
  const [scope, setScope] = useState<SearchScope>('all');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQueryText('');
      setScope('all');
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
        label: 'Cổng Nhà tuyển dụng (Duyệt 1 chạm · ATS · Tự phân bổ AI)',
        hint: 'Sàng lọc AI, danh sách Yêu thích ứng viên, gói vị trí & đăng tin',
        icon: Building2,
        keywords: 'nha tuyen dung hr ats headhunt dang tin goi gia han',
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
    if (!q) return active.slice(0, 4);
    const terms = (parsedIntent?.keyword || q).toLowerCase().split(/\s+/).filter(Boolean);
    return active
      .filter((job) => {
        if (parsedIntent?.location && job.location !== parsedIntent.location) return false;
        if (
          parsedIntent?.workMode &&
          parsedIntent.workMode !== 'all' &&
          job.workMode !== parsedIntent.workMode
        ) {
          return false;
        }
        if (parsedIntent?.minSalary && job.salaryMax < parsedIntent.minSalary) return false;
        if (terms.length === 0) return true;
        const hay =
          `${job.title} ${job.companyName} ${job.location} ${job.district || ''} ${job.category} ${job.level} ${(job.skills || []).join(' ')}`.toLowerCase();
        return terms.some((t) => hay.includes(t));
      })
      .slice(0, 6);
  }, [jobs, queryText, parsedIntent]);

  const matchedCompanies = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return companies.slice(0, 4);
    return companies
      .filter((c) => {
        const hay = `${c.name} ${c.industry} ${c.location} ${c.taxCode || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 4);
  }, [companies, queryText]);

  const matchedSkills = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return HOT_SKILL_PRESETS;
    return HOT_SKILL_PRESETS.filter(
      (s) => s.label.toLowerCase().includes(q) || s.keyword.toLowerCase().includes(q)
    );
  }, [queryText]);

  if (!open) return null;

  const hasSmartFilters = Boolean(
    parsedIntent &&
      (parsedIntent.location ||
        parsedIntent.workMode ||
        parsedIntent.minSalary ||
        parsedIntent.onlyUrgent ||
        parsedIntent.onlySaved ||
        parsedIntent.keyword)
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050811]/75 backdrop-blur-xs flex items-start justify-center pt-[7vh] px-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Global Omni-Search Input Row */}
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
            placeholder='Tìm đa năng toàn cục: "React trên 40tr TP.HCM hybrid", "SaigonCloud", "Remote", "Yêu thích"...'
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng tìm kiếm toàn cục"
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Multi-Facet Scope Switcher + 1-Click Smart Presets */}
        <div className="px-4 py-2.5 bg-slate-50/90 dark:bg-[#090E1A] border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {(
              [
                ['all', 'Tất cả'],
                ['jobs', `Việc làm (${matchedJobs.length})`],
                ['companies', `Công ty Pro (${matchedCompanies.length})`],
                ['skills', 'Kỹ năng & Lọc nhanh'],
                ['tools', 'Công cụ AI'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setScope(k)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-lg transition-colors cursor-pointer ${
                  scope === k
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <button
              type="button"
              onClick={() => {
                onApplySmartJobSearch({ workMode: 'remote' });
                onClose();
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500 font-medium cursor-pointer"
            >
              <Globe className="w-3 h-3 text-blue-600 dark:text-blue-400" />
              Remote
            </button>
            <button
              type="button"
              onClick={() => {
                onApplySmartJobSearch({ minSalary: 40 });
                onClose();
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-500 font-mono font-medium cursor-pointer"
            >
              ≥ 40Tr
            </button>
            <button
              type="button"
              onClick={() => {
                onApplySmartJobSearch({ onlyUrgent: true });
                onClose();
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-500 font-medium cursor-pointer"
            >
              <Flame className="w-3 h-3 text-amber-500" />
              Tuyển gấp
            </button>
            <button
              type="button"
              onClick={() => {
                onApplySmartJobSearch({ onlySaved: true });
                onClose();
              }}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-300 font-semibold cursor-pointer"
            >
              <Bookmark className="w-3 h-3 fill-amber-500 text-amber-500" />
              Yêu thích
            </button>
          </div>
        </div>

        <div className="max-h-[64vh] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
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
                    <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
                    Áp dụng bộ lọc đa năng ngay (Nhấn Enter)
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 truncate">
                    {[
                      parsedIntent.keyword ? `Từ khóa: "${parsedIntent.keyword}"` : null,
                      parsedIntent.location ? `Khu vực: ${parsedIntent.location}` : null,
                      parsedIntent.workMode ? `Hình thức: ${parsedIntent.workMode}` : null,
                      parsedIntent.minSalary ? `Lương ≥ ${parsedIntent.minSalary} Tr` : null,
                      parsedIntent.onlyUrgent ? 'Tuyển gấp' : null,
                      parsedIntent.onlySaved ? 'Danh sách Yêu thích / Đã lưu' : null,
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
          {(scope === 'all' || scope === 'jobs') && matchedJobs.length > 0 && (
            <div className="p-3 space-y-1">
              <div className="px-2 py-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Việc làm khớp tức thì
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
                        {job.companyName} · {job.location} · {job.level} · {job.workMode}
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

          {/* Matched Pro Companies */}
          {(scope === 'all' || scope === 'companies') && matchedCompanies.length > 0 && (
            <div className="p-3 space-y-1">
              <div className="px-2 py-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Công ty Pro & Gian hàng tuyển dụng
              </div>
              {matchedCompanies.map((comp) => (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => {
                    onInspectCompany(comp.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/80 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <Building2 className="w-4 h-4 text-amber-600 dark:text-amber-400 mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {comp.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {comp.industry} · {comp.location}
                        {comp.taxCode ? ` · MST ${comp.taxCode}` : ''}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
                    {comp.openJobsCount} vị trí →
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Hot Skills & Location Facets */}
          {(scope === 'all' || scope === 'skills') && matchedSkills.length > 0 && (
            <div className="p-3 space-y-2">
              <div className="px-2 py-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Tìm nhanh theo kỹ năng & địa điểm nổi bật
              </div>
              <div className="flex flex-wrap gap-2 px-2 pb-1">
                {matchedSkills.map((sk) => (
                  <button
                    key={sk.keyword}
                    type="button"
                    onClick={() => {
                      onApplySmartJobSearch({ keyword: sk.keyword });
                      onClose();
                    }}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 dark:bg-slate-800/90 text-slate-800 dark:text-slate-200 hover:bg-blue-700 hover:text-white transition-colors cursor-pointer"
                  >
                    {sk.label}
                  </button>
                ))}
                {(['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng'] as const).map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => {
                      onApplySmartJobSearch({ location: city });
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-600 hover:text-blue-700 dark:hover:text-blue-400 transition-colors cursor-pointer"
                  >
                    <MapPin className="w-3 h-3" />
                    {city}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Quick Tools & Views */}
          {(scope === 'all' || scope === 'tools') && (
            <div className="p-3 space-y-1">
              <div className="px-2 py-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                Công cụ AI & Điều hướng nhanh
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
                        <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {act.hint}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-4 py-2.5 bg-slate-50 dark:bg-[#090E1A] border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            Tìm toàn cục: Việc làm · Công ty Pro · Kỹ năng · Mức lương · Khu vực · Công cụ AI
          </span>
          <span className="font-mono">Ctrl+K / ESC</span>
        </div>
      </div>
    </div>
  );
};
