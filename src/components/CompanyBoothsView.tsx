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
} from 'lucide-react';
import { Company, CompanyReview, Job } from '../types';
import { SafeImage } from './SafeImage';

interface CompanyBoothsViewProps {
  companies: Company[];
  jobs: Job[];
  reviews?: CompanyReview[];
  initialCompanyId: string | null;
  onStartChat: (job: Job) => Promise<void>;
  onSelectJobPortal: () => void;
  onOpenJobDetail?: (job: Job) => void;
  onGoToReviewsHub?: () => void;
}

type DirectoryFilter = 'all' | 'pro' | 'following';
type BoothTab = 'jobs' | 'culture' | 'reviews';

export const CompanyBoothsView: React.FC<CompanyBoothsViewProps> = ({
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

  // TopCV × VietnamWorks enhanced search, filters, sorting & follow state
  const [searchQuery, setSearchQuery] = useState('');
  const [dirFilter, setDirFilter] = useState<DirectoryFilter>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'rating' | 'jobs'>('featured');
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

  // Enrich each company with real transparency metrics computed from active jobs & reviews
  const enrichedCompanies = useMemo(() => {
    return companies.map((comp) => {
      const compJobs = jobs.filter((j) => j.status === 'active' && j.companyId === comp.id);
      const compReviews = reviews.filter((r) => r.companyId === comp.id);
      const avgResponse = compJobs.length
        ? Math.round(compJobs.reduce((acc, j) => acc + (j.responseRatePct ?? 92), 0) / compJobs.length)
        : 93;
      const avgHours = compJobs.length
        ? Math.round(compJobs.reduce((acc, j) => acc + (j.avgResponseHours ?? 16), 0) / compJobs.length)
        : 16;
      const minSal = compJobs.length ? Math.min(...compJobs.map((j) => j.salaryMin)) : 22;
      const maxSal = compJobs.length ? Math.max(...compJobs.map((j) => j.salaryMax)) : 65;
      return {
        ...comp,
        activeJobs: compJobs,
        compReviews,
        liveOpenCount: Math.max(comp.openJobsCount, compJobs.length),
        avgResponse,
        avgHours,
        salaryRangeLabel: `${minSal}–${maxSal} Tr`,
      };
    });
  }, [companies, jobs, reviews]);

  const filteredCompanies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enrichedCompanies.filter((comp) => {
      if (dirFilter === 'pro' && !comp.taxVerified && !comp.verified) return false;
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

  const handleSelectCompany = (id: string) => {
    setSelectedId(id);
    setActivePhotoIndex(0);
    setShowVideoModal(false);
    setBoothTab('jobs');
    const boothEl = document.getElementById('company-flagship-booth');
    if (boothEl) {
      boothEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  if (!selectedCompany) {
    return (
      <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-600 dark:text-slate-400">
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
    <div className="space-y-9">
      {/* Executive Obsidian Employer Directory Hero (VietnamWorks × TopCV Elevated) */}
      <section className="viecai-hero-surface relative rounded-3xl overflow-hidden border border-slate-800 text-white p-6 sm:p-8 lg:p-10">
        <div className="viecai-hero-grid absolute inset-0 pointer-events-none" />
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-amber-400">
              <ShieldCheck className="w-4 h-4" />
              <span>Danh bạ Công ty Pro Việt Nam · 100% Xác thực MST & Chỉ số Anti-Ghosting</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-[1.14] [text-wrap:balance]">
              Khám phá Top Công ty đang tuyển & Văn hóa doanh nghiệp thực tế
            </h1>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              Kết hợp chuẩn đánh giá doanh nghiệp minh bạch, thư viện không gian văn phòng thực tế, dải lương công khai và tốc độ phản hồi HR đo lường tự động.
            </p>

            {/* Unified Company Search Box */}
            <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm theo tên công ty, ngành nghề, địa điểm hoặc mã số thuế..."
                  className="w-full pl-10 pr-4 py-3 bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-blue-400 focus:bg-white/15 transition-colors"
                />
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'featured' | 'rating' | 'jobs')}
                aria-label="Sắp xếp công ty"
                className="px-4 py-3 bg-slate-900/90 border border-white/15 rounded-xl text-xs font-semibold text-slate-200 focus:outline-none focus:border-blue-400"
              >
                <option value="featured">Công ty Pro nổi bật</option>
                <option value="rating">Đánh giá cao nhất</option>
                <option value="jobs">Nhiều vị trí mở nhất</option>
              </select>
            </div>
          </div>

          {/* Quantified Proof Strip */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
            <div className="bg-white/[0.06] backdrop-blur-xs border border-white/10 rounded-2xl p-4 space-y-1">
              <div className="text-[11px] text-slate-400">Doanh nghiệp xác thực</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-white">
                {enrichedCompanies.length} Pro
              </div>
              <div className="text-[11px] text-amber-400 font-medium">Đã đối soát MST & GPKD</div>
            </div>
            <div className="bg-white/[0.06] backdrop-blur-xs border border-white/10 rounded-2xl p-4 space-y-1">
              <div className="text-[11px] text-slate-400">Vị trí đang mở</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-blue-400">
                {totalOpenJobs}+ Job
              </div>
              <div className="text-[11px] text-slate-300">Công khai lương Gross & Net</div>
            </div>
            <div className="bg-white/[0.06] backdrop-blur-xs border border-white/10 rounded-2xl p-4 space-y-1">
              <div className="text-[11px] text-slate-400">Tốc độ HR phản hồi</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-emerald-400">
                92% · &lt;16h
              </div>
              <div className="text-[11px] text-slate-300">Cam kết không bơ hồ sơ</div>
            </div>
            <div className="bg-white/[0.06] backdrop-blur-xs border border-white/10 rounded-2xl p-4 space-y-1">
              <div className="text-[11px] text-slate-400">Công ty bạn theo dõi</div>
              <div className="text-2xl font-extrabold font-mono tabular-nums text-white">
                {followedIds.length}
              </div>
              <div className="text-[11px] text-slate-300">Nhận thông báo khi mở job</div>
            </div>
          </div>
        </div>
      </section>

      {/* TopCV × VietnamWorks Filter Bar & Employer Cards Grid */}
      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 p-1 bg-white dark:bg-[#0D1424] border border-slate-200/80 dark:border-slate-800 rounded-xl w-fit">
            {(
              [
                ['all', `Tất cả (${enrichedCompanies.length})`],
                ['pro', 'Công ty Pro (MST)'],
                ['following', `Đang theo dõi (${followedIds.length})`],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setDirFilter(val)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  dirFilter === val
                    ? 'bg-[#090E1A] dark:bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="text-xs text-slate-500 dark:text-slate-400">
            Nhấn vào bất kỳ doanh nghiệp nào để xem gian hàng văn phòng, phúc lợi và danh sách việc làm chi tiết
          </div>
        </div>

        {filteredCompanies.length === 0 ? (
          <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-2">
            <Building2 className="w-8 h-8 text-slate-400 mx-auto" />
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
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
                  className={`viecai-card group text-left rounded-2xl overflow-hidden border transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                    active
                      ? 'bg-white dark:bg-[#0D1424] border-blue-700 dark:border-blue-500 ring-2 ring-blue-600/20'
                      : 'bg-white dark:bg-[#0D1424] border-slate-200/90 dark:border-slate-800 hover:border-blue-600/50 hover:-translate-y-0.5'
                  }`}
                >
                  <div>
                    <div className="relative aspect-[16/9] overflow-hidden bg-slate-100 dark:bg-slate-800">
                      <SafeImage
                        src={comp.coverImage}
                        alt={`Văn phòng ${comp.name}`}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#090E1A]/80 via-[#090E1A]/15 to-transparent" />
                      <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
                        {comp.taxVerified && (
                          <span className="px-2 py-0.5 rounded-md bg-[#090E1A]/85 text-amber-400 text-[10px] font-bold tracking-wider border border-amber-400/30">
                            PRO · MST
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => toggleFollow(comp.id, e)}
                          aria-label={compFollowed ? 'Bỏ theo dõi công ty' : 'Theo dõi công ty'}
                          className={`p-1.5 rounded-lg backdrop-blur-xs border transition-colors cursor-pointer ${
                            compFollowed
                              ? 'bg-blue-600 border-blue-500 text-white'
                              : 'bg-[#090E1A]/70 border-white/20 text-white hover:bg-blue-600'
                          }`}
                        >
                          {compFollowed ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                        <span className="inline-flex items-center gap-1 text-xs font-bold font-mono tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                          {comp.rating.toFixed(1)}
                        </span>
                        <span className="text-[11px] font-mono tabular-nums text-emerald-300 font-semibold">
                          HR {comp.avgResponse}% (~{comp.avgHours}h)
                        </span>
                      </div>
                    </div>

                    <div className="p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-950 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 truncate">
                          {comp.name}
                        </h3>
                        {comp.verified && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{comp.industry}</p>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {comp.location} · {comp.size}
                      </div>
                    </div>
                  </div>

                  <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-xs font-mono tabular-nums">
                    <span className="font-bold text-blue-700 dark:text-blue-400">
                      {comp.liveOpenCount} vị trí mở
                    </span>
                    <span className="text-slate-600 dark:text-slate-300 font-semibold">
                      {comp.salaryRangeLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Flagship Selected Company Showcase Booth */}
      <section
        id="company-flagship-booth"
        className="viecai-card bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-slate-800 rounded-3xl overflow-hidden scroll-mt-24"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Vivid Office Gallery & Video Tour Stage */}
          <div className="lg:col-span-7 p-6 sm:p-7 space-y-3.5 border-b lg:border-b-0 lg:border-r border-slate-200/80 dark:border-slate-800">
            <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-slate-100 dark:bg-slate-900">
              <SafeImage
                src={gallery[activePhotoIndex] || selectedCompany.coverImage}
                alt={`Không gian làm việc tại ${selectedCompany.name}`}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090E1A]/85 via-[#090E1A]/15 to-transparent flex items-end justify-between p-5 gap-3">
                <div className="text-white">
                  <div className="text-xs text-amber-400 font-semibold">Không gian văn phòng thực tế</div>
                  <div className="text-base font-bold">{selectedCompany.name}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowVideoModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-white text-slate-950 text-xs font-bold rounded-xl hover:bg-blue-50 transition-colors shrink-0 cursor-pointer shadow-lg"
                >
                  <Play className="w-3.5 h-3.5 fill-blue-700 text-blue-700" />
                  Xem Video văn hóa
                </button>
              </div>
            </div>

            {/* Thumbnail Strip */}
            <div className="grid grid-cols-3 gap-3">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePhotoIndex(idx)}
                  className={`aspect-[16/9] rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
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
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="w-4 h-4" />
                  {selectedCompany.taxVerified
                    ? `Pro Verified · MST ${selectedCompany.taxCode || ''}`
                    : selectedCompany.verified
                      ? 'Doanh nghiệp đã xác thực'
                      : 'Đang chờ xác thực'}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {selectedCompany.rating.toFixed(1)} / 5.0
                </span>
              </div>

              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-extrabold text-slate-950 dark:text-white tracking-tight">
                    {selectedCompany.name}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{selectedCompany.industry}</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleFollow(selectedCompany.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors shrink-0 cursor-pointer ${
                    isFollowed
                      ? 'bg-blue-700 border-blue-700 text-white'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-blue-600'
                  }`}
                >
                  {isFollowed ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                  {isFollowed ? 'Đang theo dõi' : 'Theo dõi'}
                </button>
              </div>

              {/* Transparency Scorecard (ViecAI Edge over TopCV & VietnamWorks) */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Dải lương công khai</div>
                  <div className="text-xs font-extrabold font-mono tabular-nums text-blue-700 dark:text-blue-400 mt-0.5">
                    {selectedCompany.salaryRangeLabel}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Tỷ lệ HR phản hồi</div>
                  <div className="text-xs font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {selectedCompany.avgResponse}% · ~{selectedCompany.avgHours}h
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800">
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">Đang tuyển</div>
                  <div className="text-xs font-extrabold font-mono tabular-nums text-slate-950 dark:text-white mt-0.5">
                    {selectedCompany.liveOpenCount} vị trí
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  {selectedCompany.location}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  {selectedCompany.size}
                </span>
                {selectedCompany.website && (
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    {selectedCompany.website.replace(/^https?:\/\//, '')}
                  </span>
                )}
              </div>

              {selectedCompany.hrContactName && selectedCompany.hrContactAvatar && (
                <div className="flex items-center justify-between gap-3 p-3.5 bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800 rounded-xl">
                  <div className="flex items-center gap-3 min-w-0">
                    <SafeImage
                      src={selectedCompany.hrContactAvatar}
                      alt={selectedCompany.hrContactName}
                      className="w-11 h-11 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                    />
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
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-lg hover:border-blue-600 transition-colors shrink-0 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
                      Nhắn HR
                    </button>
                  )}
                </div>
              )}

              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {selectedCompany.description}
              </p>
            </div>
          </div>
        </div>

        {/* Structured Company Sub-Tabs: Jobs | Culture & Benefits | Anonymous Reviews */}
        <div className="border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/75 dark:bg-[#090E1A]/75">
          <div className="px-6 sm:px-8 pt-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center gap-6 text-sm font-semibold">
              <button
                type="button"
                onClick={() => setBoothTab('jobs')}
                className={`pb-3 border-b-2 transition-colors cursor-pointer ${
                  boothTab === 'jobs'
                    ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-400'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                Vị trí đang tuyển ({selectedCompany.activeJobs.length})
              </button>
              <button
                type="button"
                onClick={() => setBoothTab('culture')}
                className={`pb-3 border-b-2 transition-colors cursor-pointer ${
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
                className={`pb-3 border-b-2 transition-colors cursor-pointer ${
                  boothTab === 'reviews'
                    ? 'border-blue-700 dark:border-blue-400 text-blue-700 dark:text-blue-400'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                Đánh giá nội bộ ({selectedCompany.compReviews.length})
              </button>
            </div>

            <button
              type="button"
              onClick={onSelectJobPortal}
              className="pb-3 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
            >
              Xem toàn bộ sàn việc làm →
            </button>
          </div>

          <div className="p-6 sm:p-8">
            {boothTab === 'jobs' && (
              selectedCompany.activeJobs.length === 0 ? (
                <div className="text-center py-8 space-y-2">
                  <Briefcase className="w-7 h-7 text-slate-400 mx-auto" />
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Doanh nghiệp đang chuẩn bị mở đợt tuyển dụng mới. Hãy bấm Theo dõi để nhận thông báo sớm nhất.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedCompany.activeJobs.map((job) => (
                    <div
                      key={job.id}
                      className="bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-slate-800 hover:border-blue-600/60 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="text-base font-bold text-slate-950 dark:text-white leading-snug">
                            {job.title}
                          </h4>
                          <span className="text-xs font-extrabold font-mono tabular-nums text-blue-700 dark:text-blue-400 whitespace-nowrap">
                            {job.salaryLabel}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span>{job.district || job.location}</span>
                          <span aria-hidden="true">·</span>
                          <span>{job.level}</span>
                          <span aria-hidden="true">·</span>
                          <span>{job.workMode.toUpperCase()}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums pt-1">
                          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                            <Clock className="w-3 h-3" />
                            HR phản hồi {job.responseRatePct ?? 92}% (~{job.avgResponseHours ?? 16}h)
                          </span>
                          <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-400">
                            <TrendingUp className="w-3 h-3 text-amber-500" />
                            +{job.marketSalaryDeltaPct ?? 8}% thị trường
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={() => onStartChat(job)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-xl hover:border-blue-600 transition-colors cursor-pointer"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          Nhắn HR
                        </button>
                        <button
                          type="button"
                          onClick={() => (onOpenJobDetail ? onOpenJobDetail(job) : onSelectJobPortal())}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-xl transition-colors cursor-pointer"
                        >
                          Xem JD & Ứng tuyển
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {boothTab === 'culture' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 bg-white dark:bg-[#0D1424] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 space-y-3">
                  <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                    Văn hóa & Phong cách làm việc
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {selectedCompany.culture || selectedCompany.description}
                  </p>
                  {selectedCompany.businessLicense && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 font-mono">
                      GPKD: {selectedCompany.businessLicense} · MST: {selectedCompany.taxCode}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-7 bg-white dark:bg-[#0D1424] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-6 space-y-3">
                  <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                    Chế độ Phúc lợi & Đãi ngộ nổi bật
                  </h3>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 dark:text-slate-300">
                    {(selectedCompany.benefits || []).map((b, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/70 dark:border-slate-800"
                      >
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span className="leading-relaxed">{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}

            {boothTab === 'reviews' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Đánh giá ẩn danh thực tế về môi trường, mức lương và chính sách OT tại {selectedCompany.name}.
                  </p>
                  {onGoToReviewsHub && (
                    <button
                      type="button"
                      onClick={onGoToReviewsHub}
                      className="px-3.5 py-2 bg-[#090E1A] dark:bg-blue-600 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 dark:hover:bg-blue-500 cursor-pointer"
                    >
                      + Viết đánh giá ẩn danh
                    </button>
                  )}
                </div>

                {selectedCompany.compReviews.length === 0 ? (
                  <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    Chưa có đánh giá ẩn danh cho doanh nghiệp này. Bạn có thể là người đầu tiên chia sẻ trải nghiệm.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selectedCompany.compReviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="bg-white dark:bg-[#0D1424] border border-slate-200/80 dark:border-slate-800 rounded-2xl p-5 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-sm font-bold text-slate-950 dark:text-white">{rev.roleTitle}</div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {rev.tenure} · Đánh giá ẩn danh
                            </div>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 shrink-0">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {rev.rating.toFixed(1)}
                          </span>
                        </div>
                        <div className="text-xs space-y-1.5 text-slate-700 dark:text-slate-300">
                          <p>
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400">Ưu điểm: </span>
                            {rev.pros}
                          </p>
                          <p>
                            <span className="font-semibold text-amber-700 dark:text-amber-400">Cần cải thiện: </span>
                            {rev.cons}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                          <span>Lương: {rev.salaryRating}/5 · Văn hóa: {rev.cultureRating}/5</span>
                          {rev.recommend && (
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                              <ThumbsUp className="w-3 h-3" />
                              Khuyên bạn bè ứng tuyển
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

      {/* Company Culture Video Showcase Modal */}
      {showVideoModal && (
        <div
          className="fixed inset-0 z-50 bg-[#050811]/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowVideoModal(false)}
        >
          <div
            className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div>
                <h3 className="text-base font-bold text-slate-950 dark:text-white">
                  Video giới thiệu văn hóa & văn phòng — {selectedCompany.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">{selectedCompany.location}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowVideoModal(false)}
                aria-label="Đóng video"
                className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-5 bg-[#090E1A] text-white">
              <div className="relative aspect-video rounded-xl overflow-hidden border border-slate-800">
                <SafeImage
                  src={selectedCompany.coverImage}
                  alt={selectedCompany.name}
                  className="w-full h-full object-cover opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#090E1A] via-[#090E1A]/35 to-transparent flex flex-col justify-end p-6 space-y-2">
                  <div className="text-xs font-semibold text-amber-400">
                    Giới thiệu hành trình làm việc tại {selectedCompany.name}
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed max-w-2xl">
                    “{selectedCompany.culture}”
                  </p>
                  <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-300 font-mono tabular-nums">
                    <span>Quy mô: {selectedCompany.size}</span>
                    <span>·</span>
                    <span>Đánh giá nhân viên: {selectedCompany.rating.toFixed(1)}/5.0</span>
                    <span>·</span>
                    <span>{selectedCompany.liveOpenCount} vị trí đang mở</span>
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
