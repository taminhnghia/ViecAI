import React, { useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  Users,
  Globe,
  Play,
  CheckCircle2,
  Star,
  ArrowUpRight,
  MessageSquare,
  X,
  Search,
  ShieldCheck,
  Clock,
  Bookmark,
  BookmarkCheck,
  Building2,
  Briefcase,
  TrendingUp,
  ThumbsUp,
  Film,
  Calendar,
  Share2,
  Check,
} from 'lucide-react';
import { Company, CompanyReview, Job } from '../types';
import { SafeImage } from './SafeImage';
import { OfficeReelsView } from './OfficeReelsView';
import { CompanyBrandMark, CompanyHrAvatar, CompanyVisualCover } from './CompanyVisual';
import { getJobDeadlineInfo } from '../utils/jobDeadline';

interface CompanyBoothsViewProps {
  demoCatalog: boolean;
  companies: Company[];
  jobs: Job[];
  reviews?: CompanyReview[];
  initialCompanyId: string | null;
  onStartChat: (job: Job) => Promise<void>;
  onSelectJobPortal: () => void;
  onOpenJobDetail?: (job: Job) => void;
  onGoToReviewsHub?: () => void;
}

type DirectoryFilter = 'all' | 'pro' | 'following' | 'reels';
type BoothTab = 'jobs' | 'culture' | 'reviews';

export const CompanyBoothsView: React.FC<CompanyBoothsViewProps> = ({
  demoCatalog,
  companies,
  jobs,
  reviews = [],
  initialCompanyId,
  onStartChat,
  onSelectJobPortal,
  onOpenJobDetail,
  onGoToReviewsHub,
}) => {
  const [selectedId, setSelectedId] = useState<string>(
    initialCompanyId || companies[0]?.id || ''
  );
  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);
  const [showVideoModal, setShowVideoModal] = useState(false);
  const [boothTab, setBoothTab] = useState<BoothTab>('jobs');

  const [searchQuery, setSearchQuery] = useState('');
  const [dirFilter, setDirFilter] = useState<DirectoryFilter>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'rating' | 'jobs'>('featured');
  const [copiedCompanyId, setCopiedCompanyId] = useState<string | null>(null);
  const [followedIds, setFollowedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('viecai-followed-companies');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    if (initialCompanyId) {
      setSelectedId(initialCompanyId);
      setActivePhotoIndex(0);
    }
  }, [initialCompanyId]);

  const toggleFollow = (companyId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setFollowedIds((prev) => {
      const next = prev.includes(companyId)
        ? prev.filter((id) => id !== companyId)
        : [...prev, companyId];
      try {
        localStorage.setItem('viecai-followed-companies', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const enrichedCompanies = useMemo(() => {
    return companies.map((comp) => {
      const compJobs = jobs.filter((j) => j.status === 'active' && j.companyId === comp.id);
      const compReviews = reviews.filter((r) => r.companyId === comp.id);
      const avgResponse = demoCatalog && compJobs.length
        ? Math.round(compJobs.reduce((acc, j) => acc + (j.responseRatePct ?? 0), 0) / compJobs.length)
        : null;
      const avgHours = demoCatalog && compJobs.length
        ? Math.round(compJobs.reduce((acc, j) => acc + (j.avgResponseHours ?? 0), 0) / compJobs.length)
        : null;
      const minSal = compJobs.length ? Math.min(...compJobs.map((j) => j.salaryMin)) : null;
      const maxSal = compJobs.length ? Math.max(...compJobs.map((j) => j.salaryMax)) : null;
      return {
        ...comp,
        activeJobs: compJobs,
        compReviews,
        liveOpenCount: compJobs.length,
        avgResponse,
        avgHours,
        salaryRangeLabel: minSal === null ? "Chưa có tin mở" : `${minSal}–${maxSal} Tr`,
      };
    });
  }, [companies, jobs, reviews, demoCatalog]);

  const filteredCompanies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enrichedCompanies.filter((comp) => {
      if (dirFilter === 'pro' && comp.taxVerified !== true) return false;
      if (dirFilter === 'following' && !followedIds.includes(comp.id)) return false;
      if (q) {
        const hay = `${comp.name} ${comp.industry} ${comp.location} ${comp.taxCode || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'jobs') return b.liveOpenCount - a.liveOpenCount;
      return Number(Boolean(b.taxVerified)) - Number(Boolean(a.taxVerified)) || b.rating - a.rating;
    });
  }, [enrichedCompanies, searchQuery, dirFilter, followedIds, sortBy]);

  const selectedCompany =
    enrichedCompanies.find((c) => c.id === selectedId) || filteredCompanies[0] || enrichedCompanies[0] || null;

  const handleShareCompany = async (companyId: string) => {
    const shareUrl = `${window.location.origin}/?company=${encodeURIComponent(companyId)}`;
    try {
      window.history.replaceState(null, '', `/?company=${encodeURIComponent(companyId)}`);
    } catch {
      // ignore history errors
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // ignore clipboard errors
    }
    setCopiedCompanyId(companyId);
    window.setTimeout(() => setCopiedCompanyId((curr) => (curr === companyId ? null : curr)), 2200);
  };

  const handleSelectCompany = (id: string) => {
    setSelectedId(id);
    setActivePhotoIndex(0);
    setShowVideoModal(false);
    setBoothTab('jobs');
    if (dirFilter === 'reels') {
      setDirFilter('all');
    }
    try {
      window.history.replaceState(null, '', `/?company=${encodeURIComponent(id)}`);
    } catch {
      // ignore history errors
    }
    window.setTimeout(() => {
      const boothEl = document.getElementById('company-flagship-booth');
      if (boothEl) {
        boothEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 60);
  };

  if (!selectedCompany) {
    return (
      <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-600 dark:text-slate-400">
        Chưa có doanh nghiệp tuyển dụng nào được kích hoạt.
      </div>
    );
  }

  const gallery =
    selectedCompany.galleryImages?.length > 0
      ? selectedCompany.galleryImages
      : [selectedCompany.coverImage];

  const isFollowed = followedIds.includes(selectedCompany.id);
  const totalOpenJobs = enrichedCompanies.reduce((sum, c) => sum + c.liveOpenCount, 0);

  return (
    <div className="space-y-3 sm:space-y-8">
      {/* Compact Executive Obsidian Employer Directory Hero */}
      <section className="viecai-hero-surface relative rounded-2xl sm:rounded-3xl overflow-hidden border border-slate-800 text-white p-3 sm:p-8 lg:p-10">
        <div className="viecai-hero-grid absolute inset-0 pointer-events-none" />
        <div className="viecai-hero-inner relative grid grid-cols-1 lg:grid-cols-12 gap-2.5 sm:gap-7 items-center">
          <div className="lg:col-span-7 space-y-2 sm:space-y-4 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0 max-w-full text-[11px] sm:text-xs font-semibold text-amber-400">
              <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="truncate">
                <span className="sm:hidden">Danh bạ doanh nghiệp</span>
                <span className="hidden sm:inline">Danh bạ doanh nghiệp · Trạng thái MST riêng từng hồ sơ</span>
              </span>
            </div>
            <h1 className="viecai-hero-title text-[18px] sm:text-4xl font-extrabold tracking-tight leading-[1.18] sm:leading-[1.14] [text-wrap:balance]">
              Khám phá hồ sơ doanh nghiệp & tin tuyển dụng
            </h1>
            <p className="viecai-hero-desc hidden sm:block text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              Xem hồ sơ, ảnh và dải lương do doanh nghiệp cung cấp. Trạng thái xác minh và thống kê phản hồi xuất hiện khi có dữ liệu phù hợp.
            </p>

            {/* Compact Unified Company Search Row */}
            <div className="flex items-center gap-1.5 sm:gap-2.5 pt-0.5 sm:pt-1">
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 absolute left-2.5 sm:left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm công ty, ngành nghề..."
                  className="w-full pl-8 sm:pl-10 pr-2.5 py-2 sm:py-3 bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-400 focus:bg-white/15 transition-colors"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'featured' | 'rating' | 'jobs')}
                aria-label="Sắp xếp công ty"
                className="px-2 sm:px-4 py-2 sm:py-3 bg-slate-900/90 border border-white/15 rounded-xl text-[11px] sm:text-xs font-semibold text-slate-200 focus:outline-none focus:border-blue-400 shrink-0 max-w-[125px] sm:max-w-none"
              >
                <option value="featured">Pro nổi bật</option>
                <option value="rating">Sao cao nhất</option>
                <option value="jobs">Nhiều job nhất</option>
              </select>
            </div>
          </div>

          {/* Ultra-Compact 4-in-1 Strip on Mobile, 2x2 Proof Grid on Desktop */}
          <div className="lg:col-span-5 grid grid-cols-4 sm:grid-cols-2 gap-1.5 sm:gap-3.5">
            <div className="bg-white/[0.06] backdrop-blur-xs border border-white/10 rounded-xl sm:rounded-2xl p-2 sm:p-4 text-center sm:text-left space-y-0.5">
              <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">
                <span className="sm:hidden">Pro MST</span>
                <span className="hidden sm:inline">Doanh nghiệp xác thực</span>
              </div>
              <div className="text-sm sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
                {enrichedCompanies.filter(c => c.taxVerified === true).length}
              </div>
              <div className="hidden sm:block text-[11px] text-amber-400 font-medium">MST được đánh dấu xác thực</div>
            </div>
            <div className="bg-white/[0.06] backdrop-blur-xs border border-white/10 rounded-xl sm:rounded-2xl p-2 sm:p-4 text-center sm:text-left space-y-0.5">
              <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">
                <span className="sm:hidden">Job mở</span>
                <span className="hidden sm:inline">Vị trí đang mở</span>
              </div>
              <div className="text-sm sm:text-2xl font-extrabold font-mono tabular-nums text-blue-400 leading-tight">
                {totalOpenJobs}
                <span className="hidden sm:inline"> Job</span>
              </div>
              <div className="hidden sm:block text-[11px] text-slate-300">Công khai lương Gross & Net</div>
            </div>
            <div className="bg-white/[0.06] backdrop-blur-xs border border-white/10 rounded-xl sm:rounded-2xl p-2 sm:p-4 text-center sm:text-left space-y-0.5">
              <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">
                <span className="sm:hidden">HR</span>
                <span className="hidden sm:inline">Tốc độ HR phản hồi</span>
              </div>
              <div className="text-sm sm:text-2xl font-extrabold font-mono tabular-nums text-emerald-400 leading-tight">
                {demoCatalog ? "92% (mẫu)" : "—"}
              </div>
              <div className="hidden sm:block text-[11px] text-slate-300">Chưa có thống kê HR toàn sàn đã xác minh</div>
            </div>
            <div className="bg-white/[0.06] backdrop-blur-xs border border-white/10 rounded-xl sm:rounded-2xl p-2 sm:p-4 text-center sm:text-left space-y-0.5">
              <div className="text-[10px] sm:text-[11px] text-slate-400 truncate">Theo dõi</div>
              <div className="text-sm sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
                {followedIds.length}
              </div>
              <div className="hidden sm:block text-[11px] text-slate-300">Nhận thông báo khi mở job</div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter Bar + Reels 30s Switcher */}
      <section className="space-y-2.5 sm:space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-1 p-1 bg-white dark:bg-[#0D1424] border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-x-auto no-scrollbar max-w-full w-fit">
            {(
              [
                ['all', `Tất cả (${enrichedCompanies.length})`],
                ['pro', 'Pro (MST)'],
                ['following', `Theo dõi (${followedIds.length})`],
                ['reels', 'Reels 30s'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setDirFilter(val)}
                className={`inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  dirFilter === val
                    ? val === 'reels'
                      ? 'bg-gradient-to-r from-blue-700 to-indigo-600 text-white'
                      : 'bg-[#090E1A] dark:bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {val === 'reels' && <Film className="w-3 h-3" />}
                {label}
              </button>
            ))}
          </div>

          <div className="hidden sm:block text-xs text-slate-500 dark:text-slate-400">
            Nhấn vào doanh nghiệp để xem văn phòng, phúc lợi & tin tuyển dụng hoặc chuyển sang Reels 30s
          </div>
        </div>

        {dirFilter === 'reels' ? (
          <OfficeReelsView
            companies={enrichedCompanies}
            followedIds={followedIds}
            onToggleFollow={(companyId) => toggleFollow(companyId)}
            onInspectCompany={handleSelectCompany}
          />
        ) : filteredCompanies.length === 0 ? (
          <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-2">
            <Building2 className="w-7 h-7 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              Không tìm thấy công ty khớp điều kiện lọc
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setDirFilter('all');
              }}
              className="px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 cursor-pointer"
            >
              Xem toàn bộ doanh nghiệp
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-5">
            {filteredCompanies.map((comp) => {
              const active = comp.id === selectedCompany.id;
              const compFollowed = followedIds.includes(comp.id);
              return (
                <div
                  key={comp.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => handleSelectCompany(comp.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectCompany(comp.id);
                    }
                  }}
                  className={`viecai-card group text-left rounded-xl sm:rounded-2xl overflow-hidden border transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                    active
                      ? 'bg-white dark:bg-[#0D1424] border-blue-700 dark:border-blue-500 ring-2 ring-blue-600/20'
                      : 'bg-white dark:bg-[#0D1424] border-slate-200/90 dark:border-slate-800 hover:border-blue-600/50 hover:-translate-y-0.5'
                  }`}
                >
                  <div>
                    <CompanyVisualCover
                      company={comp}
                      className="aspect-[16/10] sm:aspect-[16/9]"
                      showBrandOverlay
                    >
                      <div className="absolute top-2 left-2 right-2 sm:top-3 sm:left-3 sm:right-3 flex items-center justify-between gap-1">
                        {comp.taxVerified ? (
                          <span className="px-1.5 sm:px-2 py-0.5 rounded-md bg-[#090E1A]/85 text-amber-400 text-[9px] sm:text-[10px] font-bold tracking-wider border border-amber-400/30">
                            <span className="sm:hidden">PRO</span>
                            <span className="hidden sm:inline">PRO · MST</span>
                          </span>
                        ) : (
                          <span />
                        )}
                        <button
                          type="button"
                          onClick={(e) => toggleFollow(comp.id, e)}
                          aria-label={compFollowed ? 'Bỏ theo dõi công ty' : 'Theo dõi công ty'}
                          className={`p-1 sm:p-1.5 rounded-lg backdrop-blur-xs border transition-colors cursor-pointer ${
                            compFollowed
                              ? 'bg-blue-600 border-blue-500 text-white'
                              : 'bg-[#090E1A]/70 border-white/20 text-white hover:bg-blue-600'
                          }`}
                        >
                          {compFollowed ? <BookmarkCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> : <Bookmark className="w-3 h-3 sm:w-3.5 sm:h-3.5" />}
                        </button>
                      </div>
                      <div className="absolute bottom-2 right-2 sm:bottom-2.5 sm:right-3 flex items-center gap-1.5 text-white">
                        <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[11px] sm:text-xs font-bold font-mono tabular-nums drop-shadow-sm">
                          <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-amber-400 text-amber-400" />
                          {comp.rating > 0 ? comp.rating.toFixed(1) : "Chưa có đánh giá"}
                        </span>
                      </div>
                    </CompanyVisualCover>

                    <div className="p-2.5 sm:p-4 space-y-1">
                      <div className="flex items-center justify-between gap-1.5">
                        <h3 className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 truncate">
                          {comp.name}
                        </h3>
                        {comp.verified && (
                          <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">{comp.industry}</p>
                      <div className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {comp.location}
                        <span className="hidden sm:inline"> · {comp.size}</span>
                      </div>
                    </div>
                  </div>

                  <div className="px-2.5 py-2 sm:px-4 sm:py-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px] sm:text-xs font-mono tabular-nums gap-1">
                    <span className="font-bold text-blue-700 dark:text-blue-400 truncate">
                      {comp.liveOpenCount} <span className="hidden sm:inline">vị trí mở</span><span className="sm:hidden">job</span>
                    </span>
                    <span className="text-slate-600 dark:text-slate-300 font-semibold shrink-0">
                      {comp.salaryRangeLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Flagship Selected Company Showcase Booth (Refined & Sleek on Mobile) */}
      {dirFilter !== 'reels' && (
        <section
          id="company-flagship-booth"
          className="viecai-card bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-slate-800 rounded-2xl sm:rounded-3xl overflow-hidden scroll-mt-20"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Vivid Office Gallery & Video Tour Stage */}
            <div className="lg:col-span-7 p-3 sm:p-7 space-y-2 sm:space-y-3.5 border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-slate-800">
              <div className="relative aspect-[16/9] rounded-xl sm:rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-900">
                <SafeImage
                  src={gallery[activePhotoIndex] || selectedCompany.coverImage}
                  alt={`Không gian làm việc tại ${selectedCompany.name}`}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090E1A]/85 via-[#090E1A]/15 to-transparent flex items-end justify-between p-3 sm:p-5 gap-2">
                  <div className="text-white min-w-0">
                    <div className="text-[10px] sm:text-xs text-amber-400 font-semibold">Văn phòng thực tế</div>
                    <div className="text-sm sm:text-base font-bold truncate">{selectedCompany.name}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowVideoModal(true)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 sm:px-4 sm:py-2.5 bg-white text-slate-950 text-[11px] sm:text-xs font-bold rounded-lg sm:rounded-xl hover:bg-blue-50 transition-colors shrink-0 cursor-pointer shadow-md"
                  >
                    <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-blue-700 text-blue-700" />
                    <span className="sm:hidden">Video</span>
                    <span className="hidden sm:inline">Xem Video văn hóa</span>
                  </button>
                </div>
              </div>

              {/* Thumbnail Strip */}
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {gallery.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    className={`aspect-[16/9] rounded-lg sm:rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                      activePhotoIndex === idx
                        ? 'border-blue-700 dark:border-blue-400'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SafeImage
                      src={imgUrl}
                      alt={`Góc văn phòng ${idx + 1} - ${selectedCompany.name}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Enterprise Scorecard & Direct HR Leadership */}
            <div className="lg:col-span-5 p-3.5 sm:p-8 flex flex-col justify-between space-y-3.5 sm:space-y-6">
              <div className="space-y-3 sm:space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-semibold text-emerald-700 dark:text-emerald-400 min-w-0 truncate">
                    <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span className="truncate">
                      {selectedCompany.taxVerified
                        ? `MST xác thực · ${selectedCompany.taxCode || ""}`
                        : selectedCompany.verified
                          ? 'Doanh nghiệp xác thực'
                          : 'Chờ xác thực'}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 shrink-0">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {selectedCompany.rating > 0 ? selectedCompany.rating.toFixed(1) : "Chưa có đánh giá"}
                  </span>
                </div>

                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-3 min-w-0">
                    <CompanyBrandMark company={selectedCompany} size="md" className="mt-0.5" />
                    <div className="min-w-0">
                      <h2 className="text-lg sm:text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight leading-snug">
                        {selectedCompany.name}
                      </h2>
                      <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {selectedCompany.industry}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleShareCompany(selectedCompany.id)}
                      aria-label="Sao chép link gian hàng công ty"
                      className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold rounded-lg sm:rounded-xl border bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-blue-600 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {copiedCompanyId === selectedCompany.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span className="hidden sm:inline">Đã chép</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                          <span className="hidden sm:inline">Chia sẻ</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFollow(selectedCompany.id)}
                      className={`inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1.5 sm:py-2 text-[11px] sm:text-xs font-semibold rounded-lg sm:rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                        isFollowed
                          ? 'bg-blue-700 border-blue-700 text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-blue-600'
                      }`}
                    >
                      {isFollowed ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                      {isFollowed ? 'Đang theo dõi' : 'Theo dõi'}
                    </button>
                  </div>
                </div>

                {/* Compact Transparency Scorecard */}
                <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5">
                  <div className="p-2 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800 text-center sm:text-left">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Dải lương</div>
                    <div className="text-xs font-extrabold font-mono tabular-nums text-blue-700 dark:text-blue-400 mt-0.5">
                      {selectedCompany.salaryRangeLabel}
                    </div>
                  </div>
                  <div className="p-2 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800 text-center sm:text-left">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">HR phản hồi</div>
                    <div className="text-xs font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                      {selectedCompany.avgResponse === null ? "Chưa có số liệu" : `${selectedCompany.avgResponse}% (mẫu)`}
                    </div>
                  </div>
                  <div className="p-2 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800 text-center sm:text-left">
                    <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">Đang tuyển</div>
                    <div className="text-xs font-extrabold font-mono tabular-nums text-slate-950 dark:text-white mt-0.5">
                      {selectedCompany.liveOpenCount} vị trí
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] sm:text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    {selectedCompany.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                    {selectedCompany.size}
                  </span>
                  {selectedCompany.website && (
                    <span className="inline-flex items-center gap-1">
                      <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      {selectedCompany.website.replace(/^https?:\/\//, '')}
                    </span>
                  )}
                </div>

                {selectedCompany.hrContactName && (
                  <div className="flex items-center justify-between gap-2.5 p-2.5 sm:p-3.5 bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800 rounded-xl">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CompanyHrAvatar company={selectedCompany} size="md" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {selectedCompany.hrContactName}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {selectedCompany.hrContactRole}
                        </div>
                      </div>
                    </div>
                    {selectedCompany.activeJobs[0] && (
                      <button
                        type="button"
                        onClick={() => onStartChat(selectedCompany.activeJobs[0])}
                        className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 text-[11px] sm:text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-lg hover:border-blue-600 transition-colors shrink-0 whitespace-nowrap cursor-pointer"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                        Nhắn HR
                      </button>
                    )}
                  </div>
                )}

                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {selectedCompany.description}
                </p>
              </div>
            </div>
          </div>

          {/* Crisp Single-Row Sub-Tabs: Jobs | Culture & Benefits | Anonymous Reviews */}
          <div className="border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/75 dark:bg-[#090E1A]/75">
            <div className="px-3 sm:px-8 pt-2.5 sm:pt-4 flex items-center justify-between gap-3 border-b border-slate-200/80 dark:border-slate-800">
              <div className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-semibold overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => setBoothTab('jobs')}
                  className={`pb-2.5 sm:pb-3 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    boothTab === 'jobs'
                      ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-400'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  <span className="sm:hidden">Tuyển dụng ({selectedCompany.activeJobs.length})</span>
                  <span className="hidden sm:inline">Vị trí đang tuyển ({selectedCompany.activeJobs.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBoothTab('culture')}
                  className={`pb-2.5 sm:pb-3 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    boothTab === 'culture'
                      ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-400'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Văn hóa & Phúc lợi
                </button>
                <button
                  type="button"
                  onClick={() => setBoothTab('reviews')}
                  className={`pb-2.5 sm:pb-3 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    boothTab === 'reviews'
                      ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-400'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  <span className="sm:hidden">Đánh giá ({selectedCompany.compReviews.length})</span>
                  <span className="hidden sm:inline">Đánh giá nội bộ ({selectedCompany.compReviews.length})</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onSelectJobPortal}
                className="hidden sm:inline-flex pb-3 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Xem toàn bộ sàn việc làm →
              </button>
            </div>

            <div className="p-3 sm:p-7">
              {boothTab === 'jobs' && (
                selectedCompany.activeJobs.length === 0 ? (
                  <div className="text-center py-6 space-y-2">
                    <Briefcase className="w-6 h-6 text-slate-400 mx-auto" />
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                      Doanh nghiệp đang chuẩn bị mở đợt tuyển dụng mới. Bấm Theo dõi để nhận thông báo sớm nhất.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-4">
                      {selectedCompany.activeJobs.map((job) => (
                        <div
                          key={job.id}
                          className="bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-slate-800 hover:border-blue-600/60 rounded-xl sm:rounded-2xl p-3 sm:p-4.5 flex flex-col justify-between gap-2.5 sm:gap-3.5 transition-colors"
                        >
                          <div className="space-y-1.5">
                            {/* Full-width title on mobile; side-by-side salary on sm+ */}
                            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-3">
                              <h4 className="text-[13px] sm:text-[15px] font-bold text-slate-950 dark:text-white leading-snug">
                                {job.title}
                              </h4>
                              <span className="text-xs font-extrabold font-mono tabular-nums text-blue-700 dark:text-blue-400 whitespace-nowrap shrink-0">
                                {job.salaryLabel}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
                              <span className="truncate max-w-[180px] sm:max-w-none">{job.district || job.location}</span>
                              <span aria-hidden="true">·</span>
                              <span>{job.level}</span>
                              <span aria-hidden="true">·</span>
                              <span>{job.workMode.toUpperCase()}</span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono tabular-nums">
                              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                                <Clock className="w-3 h-3 shrink-0" />
                                {demoCatalog && job.responseRatePct !== undefined ? `HR ${job.responseRatePct}% (mẫu)` : "HR: chưa có số liệu"}
                              </span>
                              <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400">
                                <TrendingUp className="w-3 h-3 text-amber-500 shrink-0" />
                                {demoCatalog && job.marketSalaryDeltaPct !== undefined ? `${job.marketSalaryDeltaPct}% (mẫu)` : "Chưa có số liệu thị trường"}
                              </span>
                              {(() => {
                                const dl = getJobDeadlineInfo(job.deadline);
                                return (
                                  <span
                                    className={`inline-flex items-center gap-1 font-semibold ${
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
                                );
                              })()}
                            </div>
                          </div>

                          {/* Crisp Single-Line Action Row */}
                          <div className="grid grid-cols-[auto_1fr] sm:flex sm:items-center sm:justify-end gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                            <button
                              type="button"
                              onClick={() => onStartChat(job)}
                              className="inline-flex items-center justify-center gap-1.5 h-8 sm:h-9 px-3 text-[11px] sm:text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg sm:rounded-xl hover:border-blue-600 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                              Nhắn HR
                            </button>
                            <button
                              type="button"
                              onClick={() => (onOpenJobDetail ? onOpenJobDetail(job) : onSelectJobPortal())}
                              className="inline-flex items-center justify-center gap-1.5 h-8 sm:h-9 px-3.5 sm:px-4 text-[11px] sm:text-xs font-semibold bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-lg sm:rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                            >
                              Xem JD & Ứng tuyển
                              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={onSelectJobPortal}
                      className="sm:hidden w-full py-2 text-center text-xs font-semibold text-blue-700 dark:text-blue-400 bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl cursor-pointer"
                    >
                      Xem toàn bộ sàn việc làm →
                    </button>
                  </div>
                )
              )}

              {boothTab === 'culture' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-6">
                  <div className="lg:col-span-5 bg-white dark:bg-[#0D1424] border border-slate-200/80 dark:border-slate-800 rounded-xl sm:rounded-2xl p-3.5 sm:p-6 space-y-2.5">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white">
                      Văn hóa & Phong cách làm việc
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {selectedCompany.culture || selectedCompany.description}
                    </p>
                    {selectedCompany.businessLicense && (
                      <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                        GPKD: {selectedCompany.businessLicense} · MST: {selectedCompany.taxCode}
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-7 bg-white dark:bg-[#0D1424] border border-slate-200/80 dark:border-slate-800 rounded-xl sm:rounded-2xl p-3.5 sm:p-6 space-y-2.5">
                    <h3 className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white">
                      Chế độ Phúc lợi & Đãi ngộ nổi bật
                    </h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 text-xs text-slate-700 dark:text-slate-300">
                      {(selectedCompany.benefits || []).map((b, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 p-2.5 sm:p-3 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/70 dark:border-slate-800"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span className="leading-relaxed">{b}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {boothTab === 'reviews' && (
                <div className="space-y-3 sm:space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Đánh giá ẩn danh thực tế về môi trường, lương và chính sách OT tại {selectedCompany.name}.
                    </p>
                    {onGoToReviewsHub && (
                      <button
                        type="button"
                        onClick={onGoToReviewsHub}
                        className="px-3 py-1.5 sm:px-3.5 sm:py-2 bg-[#090E1A] dark:bg-blue-600 text-white text-xs font-semibold rounded-lg sm:rounded-xl hover:bg-slate-800 dark:hover:bg-blue-500 cursor-pointer"
                      >
                        + Viết đánh giá ẩn danh
                      </button>
                    )}
                  </div>

                  {selectedCompany.compReviews.length === 0 ? (
                    <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl sm:rounded-2xl p-6 text-center text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                      Chưa có đánh giá ẩn danh cho doanh nghiệp này. Bạn có thể là người đầu tiên chia sẻ trải nghiệm.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 sm:gap-4">
                      {selectedCompany.compReviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="bg-white dark:bg-[#0D1424] border border-slate-200/80 dark:border-slate-800 rounded-xl sm:rounded-2xl p-3.5 sm:p-5 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white truncate">{rev.roleTitle}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                {rev.tenure} · Đánh giá ẩn danh
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 shrink-0">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                              {rev.rating.toFixed(1)}
                            </span>
                          </div>
                          <div className="text-xs space-y-1 text-slate-700 dark:text-slate-300">
                            <p>
                              <span className="font-semibold text-emerald-700 dark:text-emerald-400">Ưu điểm: </span>
                              {rev.pros}
                            </p>
                            <p>
                              <span className="font-semibold text-amber-700 dark:text-amber-400">Cần cải thiện: </span>
                              {rev.cons}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                            <span>Lương: {rev.salaryRating}/5 · Văn hóa: {rev.cultureRating}/5</span>
                            {rev.recommend && (
                              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                                <ThumbsUp className="w-3 h-3" />
                                Khuyên ứng tuyển
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Company Culture Video Showcase Modal */}
      {showVideoModal && (
        <div
          className="fixed inset-0 z-50 bg-[#050811]/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => setShowVideoModal(false)}
        >
          <div
            className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white truncate">
                  Video văn hóa & văn phòng — {selectedCompany.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{selectedCompany.location}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowVideoModal(false)}
                aria-label="Đóng video"
                className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-6 space-y-4 bg-[#090E1A] text-white">
              <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-800">
                <SafeImage
                  src={selectedCompany.coverImage}
                  alt={selectedCompany.name}
                  className="w-full h-full object-cover opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090E1A] via-[#090E1A]/35 to-transparent flex flex-col justify-end p-4 sm:p-6 space-y-1.5">
                  <div className="text-[11px] sm:text-xs font-semibold text-amber-400">
                    Hành trình làm việc tại {selectedCompany.name}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-200 leading-relaxed max-w-2xl">
                    “{selectedCompany.culture}”
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] sm:text-xs text-slate-300 font-mono tabular-nums">
                    <span>Quy mô: {selectedCompany.size}</span>
                    <span>·</span>
                    <span>Đánh giá: {selectedCompany.rating > 0 ? `${selectedCompany.rating.toFixed(1)}/5.0` : "Chưa có đánh giá"}</span>
                    <span>·</span>
                    <span>{selectedCompany.liveOpenCount} vị trí mở</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
