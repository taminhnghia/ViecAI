import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  Building2,
  Briefcase,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  Plus,
  X,
  Film,
  ShieldCheck,
} from 'lucide-react';
import { Company } from '../types';
import { SafeImage } from './SafeImage';

export interface OfficeReelItem {
  id: string;
  companyId: string;
  companyName: string;
  location: string;
  title: string;
  caption: string;
  durationSec: number;
  highlightTag: string;
  posterImage: string;
  slides: string[];
  videoUrl?: string;
  openJobsCount: number;
  taxVerified?: boolean;
}

const CUSTOM_REELS_KEY = 'viecai_custom_office_reels_v1';

interface OfficeReelsViewProps {
  companies: (Company & { liveOpenCount: number })[];
  followedIds: string[];
  canPublishReel?: boolean;
  onToggleFollow: (companyId: string) => void;
  onInspectCompany: (companyId: string) => void;
}

export const OfficeReelsView: React.FC<OfficeReelsViewProps> = ({
  companies,
  followedIds,
  canPublishReel = true,
  onToggleFollow,
  onInspectCompany,
}) => {
  const [customReels, setCustomReels] = useState<OfficeReelItem[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_REELS_KEY);
      return raw ? (JSON.parse(raw) as OfficeReelItem[]) : [];
    } catch {
      return [];
    }
  });

  const reels = useMemo<OfficeReelItem[]>(() => {
    const builtIn: OfficeReelItem[] = companies.slice(0, 6).map((c, idx) => ({
      id: `reel_${c.id}`,
      companyId: c.id,
      companyName: c.name,
      location: c.location,
      title:
        idx === 0
          ? '30 giây khám phá không gian kỹ thuật & Pantry miễn phí'
          : idx === 1
            ? 'Một ngày làm việc Hybrid cùng đội Product & AI'
            : idx === 2
              ? 'Văn phòng mở không họp dài — tập trung chất lượng code'
              : `Hậu trường team ${c.industry} & phúc lợi thực tế`,
      caption: c.culture || c.description,
      durationSec: 30,
      highlightTag: c.benefits[0] || 'Hybrid linh hoạt',
      posterImage: c.coverImage,
      slides: c.galleryImages?.length ? c.galleryImages : [c.coverImage],
      videoUrl: c.videoUrl && /^https?:\/\/.+\.(mp4|webm)(\?.*)?$/i.test(c.videoUrl) ? c.videoUrl : undefined,
      openJobsCount: c.liveOpenCount,
      taxVerified: c.taxVerified,
    }));
    return [...customReels, ...builtIn];
  }, [companies, customReels]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [progressPct, setProgressPct] = useState(0);
  const [showPublishModal, setShowPublishModal] = useState(false);

  // Employer Reel Publish Form State
  const [newCompanyId, setNewCompanyId] = useState(companies[0]?.id || '');
  const [newTitle, setNewTitle] = useState('');
  const [newCaption, setNewCaption] = useState('');
  const [newVideoUrl, setNewVideoUrl] = useState('');
  const [newHighlight, setNewHighlight] = useState('Văn phòng chuẩn Pro · Không OT');

  const activeReel = reels[activeIndex] || reels[0];

  useEffect(() => {
    setProgressPct(0);
  }, [activeIndex]);

  useEffect(() => {
    if (!isPlaying || !activeReel) return;
    const stepMs = 150;
    const increment = (stepMs / (activeReel.durationSec * 1000)) * 100;
    const timer = window.setInterval(() => {
      setProgressPct((prev) => {
        if (prev + increment >= 100) {
          setActiveIndex((idx) => (idx + 1) % Math.max(1, reels.length));
          return 0;
        }
        return prev + increment;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, activeReel, reels.length]);

  if (!activeReel) return null;

  const slideIndex = Math.min(
    activeReel.slides.length - 1,
    Math.floor((progressPct / 100) * activeReel.slides.length)
  );
  const currentVisual = activeReel.slides[slideIndex] || activeReel.posterImage;
  const isFollowed = followedIds.includes(activeReel.companyId);

  const handlePublishReel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const matchedComp = companies.find((c) => c.id === newCompanyId) || companies[0];
    const created: OfficeReelItem = {
      id: `custom_reel_${Date.now()}`,
      companyId: matchedComp?.id || 'comp_custom',
      companyName: matchedComp?.name || 'Doanh nghiệp Pro',
      location: matchedComp?.location || 'TP. Hồ Chí Minh',
      title: newTitle.trim().slice(0, 120),
      caption: newCaption.trim().slice(0, 320) || 'Không gian làm việc thực tế dành cho ứng viên ViecAi.asia.',
      durationSec: 30,
      highlightTag: newHighlight.trim().slice(0, 48) || 'Office Tour 30s',
      posterImage: matchedComp?.coverImage || '/assets/office-hero.jpg',
      slides: matchedComp?.galleryImages?.length ? matchedComp.galleryImages : [matchedComp?.coverImage || ''],
      videoUrl: newVideoUrl.trim() && /^https:\/\/.+/.test(newVideoUrl.trim()) ? newVideoUrl.trim() : undefined,
      openJobsCount: matchedComp?.liveOpenCount || 3,
      taxVerified: matchedComp?.taxVerified ?? true,
    };
    const nextList = [created, ...customReels].slice(0, 10);
    setCustomReels(nextList);
    try {
      localStorage.setItem(CUSTOM_REELS_KEY, JSON.stringify(nextList));
    } catch {
      // ignore storage quota
    }
    setActiveIndex(0);
    setNewTitle('');
    setNewCaption('');
    setNewVideoUrl('');
    setShowPublishModal(false);
  };

  return (
    <div className="space-y-3 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base sm:text-xl font-extrabold text-slate-950 dark:text-white flex items-center gap-2">
            <Film className="w-4 h-4 sm:w-5 sm:h-5 text-blue-700 dark:text-blue-400" />
            Reels Văn phòng Doanh nghiệp (30 giây)
          </h2>
          <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
            Xem nhanh không gian làm việc thực tế & văn hóa đội ngũ thay vì chỉ ảnh tĩnh
          </p>
        </div>
        {canPublishReel && (
          <button
            type="button"
            onClick={() => setShowPublishModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#090E1A] dark:bg-blue-600 hover:bg-blue-800 text-white text-xs font-semibold rounded-xl cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Đăng Reel 30s (NTD)
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 sm:gap-5 items-start">
        {/* Vertical 9:16 Stage (Responsive: sleek phone portrait OR compact side-by-side landscape) */}
        <div className="lg:col-span-5 flex justify-center">
          <div className="relative w-full max-w-[330px] aspect-[9/14] sm:aspect-[9/15] rounded-2xl sm:rounded-3xl overflow-hidden bg-[#090E1A] border border-slate-800 shadow-2xl">
            {activeReel.videoUrl ? (
              <video
                key={activeReel.videoUrl}
                src={activeReel.videoUrl}
                poster={activeReel.posterImage}
                autoPlay={isPlaying}
                loop
                muted={isMuted}
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <SafeImage
                src={currentVisual}
                alt={activeReel.title}
                className={`w-full h-full object-cover transition-transform duration-700 ${
                  isPlaying ? 'scale-105' : 'scale-100'
                }`}
              />
            )}

            {/* Top 30s Progress Bar & Controls */}
            <div className="absolute top-0 inset-x-0 p-3 bg-gradient-to-b from-black/75 via-black/30 to-transparent space-y-2">
              <div className="flex gap-1">
                {reels.map((r, i) => (
                  <div key={r.id} className="h-1 flex-1 rounded-full bg-white/25 overflow-hidden">
                    <div
                      className="h-full bg-amber-400 transition-all duration-150"
                      style={{
                        width: i < activeIndex ? '100%' : i === activeIndex ? `${progressPct}%` : '0%',
                      }}
                    />
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 text-white">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold min-w-0">
                  <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-mono text-[10px]">
                    REEL 30s
                  </span>
                  <span className="truncate">{activeReel.companyName}</span>
                  {activeReel.taxVerified && <ShieldCheck className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    aria-label={isPlaying ? 'Tạm dừng Reel' : 'Phát tiếp Reel'}
                    className="p-1.5 rounded-full bg-black/50 hover:bg-black/75 cursor-pointer"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsMuted((m) => !m)}
                    aria-label={isMuted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                    className="p-1.5 rounded-full bg-black/50 hover:bg-black/75 cursor-pointer"
                  >
                    {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            {/* Left / Right Reel Arrows */}
            <button
              type="button"
              onClick={() => setActiveIndex((i) => (i - 1 + reels.length) % reels.length)}
              aria-label="Reel trước"
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveIndex((i) => (i + 1) % reels.length)}
              aria-label="Reel tiếp theo"
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/45 hover:bg-black/75 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Bottom Caption & 1-Tap Action Overlay */}
            <div className="absolute bottom-0 inset-x-0 p-3.5 bg-gradient-to-t from-[#090E1A]/95 via-[#090E1A]/75 to-transparent text-white space-y-2.5">
              <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                <Sparkles className="w-3 h-3" />
                <span>{activeReel.highlightTag}</span>
              </div>
              <div>
                <h3 className="text-sm font-extrabold leading-snug">{activeReel.title}</h3>
                <p className="text-[11px] text-slate-300 line-clamp-2 mt-0.5 leading-relaxed">
                  {activeReel.caption}
                </p>
              </div>
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => onInspectCompany(activeReel.companyId)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  Xem {activeReel.openJobsCount} việc mở
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFollow(activeReel.companyId)}
                  className={`px-3 py-2 rounded-xl text-xs font-semibold border inline-flex items-center gap-1 cursor-pointer ${
                    isFollowed
                      ? 'bg-amber-500 border-amber-400 text-slate-950'
                      : 'bg-white/10 border-white/25 text-white hover:bg-white/20'
                  }`}
                >
                  {isFollowed ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                  {isFollowed ? 'Đã theo dõi' : 'Theo dõi'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Reel Playlist Cards (Swipeable row on mobile, 2-col grid on desktop) */}
        <div className="lg:col-span-7 space-y-2.5">
          <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Danh sách Reels Văn phòng ({reels.length} clip)
          </div>
          <div className="flex overflow-x-auto no-scrollbar gap-2.5 sm:grid sm:grid-cols-2 sm:gap-3">
            {reels.map((reel, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={reel.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(idx);
                    setIsPlaying(true);
                  }}
                  className={`min-w-[210px] sm:min-w-0 shrink-0 text-left rounded-xl p-2.5 border transition-all flex items-center gap-2.5 cursor-pointer ${
                    selected
                      ? 'bg-blue-50/70 dark:bg-blue-950/40 border-blue-600 ring-1 ring-blue-500/20'
                      : 'bg-white dark:bg-[#0D1424] border-slate-200/80 dark:border-slate-800 hover:border-blue-500/60'
                  }`}
                >
                  <div className="relative w-14 h-16 rounded-lg overflow-hidden shrink-0 bg-slate-900">
                    <SafeImage src={reel.posterImage} alt={reel.companyName} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <Play className="w-4 h-4 text-white fill-white" />
                    </div>
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-[11px] font-bold text-blue-700 dark:text-blue-400 truncate flex items-center gap-1">
                      <Building2 className="w-3 h-3 shrink-0" />
                      {reel.companyName}
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                      {reel.title}
                    </div>
                    <div className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      30s · {reel.openJobsCount} vị trí mở
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Employer Publish 30s Office Reel Modal */}
      {showPublishModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3">
          <form
            onSubmit={handlePublishReel}
            className="w-full max-w-md bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-950 dark:text-white">
                Đăng Reel Văn phòng 30s (Nhà tuyển dụng Pro)
              </h3>
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Doanh nghiệp</label>
                <select
                  value={newCompanyId}
                  onChange={(e) => setNewCompanyId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Tiêu đề Reel *</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="VD: 30s dạo quanh văn phòng Quận 1 & góc trà sữa miễn phí"
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Link video MP4/WebM trực tiếp (HTTPS, tùy chọn — để trống sẽ dùng Reel ảnh văn phòng)
                </label>
                <input
                  type="url"
                  value={newVideoUrl}
                  onChange={(e) => setNewVideoUrl(e.target.value)}
                  placeholder="https://example.com/office-tour-30s.mp4"
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Điểm nhấn văn hóa</label>
                <input
                  type="text"
                  value={newHighlight}
                  onChange={(e) => setNewHighlight(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Mô tả ngắn</label>
                <textarea
                  rows={2}
                  value={newCaption}
                  onChange={(e) => setNewCaption(e.target.value)}
                  placeholder="Chia sẻ nhanh văn hóa team, môi trường và phúc lợi..."
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
            </div>
            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 rounded-xl cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Xuất bản Reel 30s
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
