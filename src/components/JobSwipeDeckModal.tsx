import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Check,
  Bookmark,
  MapPin,
  Clock,
  Sparkles,
  RotateCcw,
  ShieldCheck,
  ArrowRight,
  Flame,
  Building2,
} from 'lucide-react';
import { CVDocument, Job, UserProfile } from '../types';

interface JobSwipeDeckModalProps {
  demoCatalog: boolean;
  open: boolean;
  jobs: Job[];
  userProfile: UserProfile | null;
  userCVs: CVDocument[];
  appliedJobIds: Set<string>;
  savedJobIds: string[];
  onClose: () => void;
  onRequireAuth: () => void;
  onToggleSave: (jobId: string) => void;
  onQuickApply: (payload: {
    job: Job;
    cvTitle: string;
    cvSummary: string;
    candidateSkills: string[];
    coverLetter: string;
    aiMatchScore: number;
    aiMatchReasons: string[];
    aiMissingSkills: string[];
  }) => Promise<void>;
  onOpenJobDetail: (job: Job) => void;
}

const WORK_MODE_LABEL: Record<Job['workMode'], string> = {
  remote: 'Remote',
  hybrid: 'Hybrid',
  onsite: 'Văn phòng',
};

function computeQuickMatch(job: Job, skills: string[]): { score: number; matched: string[]; missing: string[] } {
  const userNorm = skills.map((s) => s.trim().toLowerCase()).filter(Boolean);
  const jobSkills = job.skills || [];
  if (userNorm.length === 0 || jobSkills.length === 0) {
    return { score: 0, matched: [], missing: jobSkills };
  }
  const matched = jobSkills.filter((js) =>
    userNorm.some((us) => js.toLowerCase().includes(us) || us.includes(js.toLowerCase()))
  );
  const missing = jobSkills.filter((js) => !matched.includes(js));
  const score = Math.round((matched.length / Math.max(1, jobSkills.length)) * 100);
  return { score, matched, missing };
}

export const JobSwipeDeckModal: React.FC<JobSwipeDeckModalProps> = ({
  demoCatalog,
  open,
  jobs,
  userProfile,
  userCVs,
  appliedJobIds,
  savedJobIds,
  onClose,
  onRequireAuth,
  onToggleSave,
  onQuickApply,
  onOpenJobDetail,
}) => {
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [dragX, setDragX] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const startPointRef = useRef<{ x: number; y: number } | null>(null);

  const deck = useMemo(
    () => jobs.filter((j) => j.status === 'active' && !dismissedIds.includes(j.id)),
    [jobs, dismissedIds]
  );

  const currentJob = deck[0] || null;
  const nextJob = deck[1] || null;

  const activeSkills = useMemo(() => {
    const cvSkills = userCVs[0]?.skills || [];
    const profileSkills = userProfile?.skills || [];
    return cvSkills.length > 0 ? cvSkills : profileSkills;
  }, [userCVs, userProfile]);

  const currentMatch = useMemo(
    () => (currentJob ? computeQuickMatch(currentJob, activeSkills) : null),
    [currentJob, activeSkills]
  );

  const handlePass = useCallback(() => {
    if (!currentJob) return;
    setDismissedIds((prev) => [...prev, currentJob.id]);
    setStatusBanner(`Đã bỏ qua "${currentJob.title}"`);
    setDragX(0);
    setDragY(0);
  }, [currentJob]);

  const handleSave = useCallback(() => {
    if (!currentJob) return;
    if (!savedJobIds.includes(currentJob.id)) {
      onToggleSave(currentJob.id);
    }
    setDismissedIds((prev) => [...prev, currentJob.id]);
    setStatusBanner(`Đã lưu "${currentJob.title}" vào Yêu thích & Xem xét`);
    setDragX(0);
    setDragY(0);
  }, [currentJob, savedJobIds, onToggleSave]);

  const handleApplyRight = useCallback(async () => {
    if (!currentJob || submitting) return;
    if (demoCatalog) { setStatusBanner("Tin minh hoạ không nhận hồ sơ thật."); return; }
    if (!userProfile) {
      onRequireAuth();
      return;
    }
    if (appliedJobIds.has(currentJob.id)) {
      setDismissedIds((prev) => [...prev, currentJob.id]);
      setStatusBanner(`Bạn đã ứng tuyển "${currentJob.title}" trước đó`);
      setDragX(0);
      setDragY(0);
      return;
    }
    setSubmitting(true);
    try {
      const defaultCv = userCVs[0];
      const match = computeQuickMatch(currentJob, activeSkills);
      await onQuickApply({
        job: currentJob,
        cvTitle: defaultCv?.title || `CV mặc định - ${userProfile.displayName}`,
        cvSummary: defaultCv?.summary || userProfile.headline || 'Ứng tuyển 1 chạm qua chế độ Lướt việc nhanh ViecAi.asia',
        candidateSkills: activeSkills.slice(0, 15),
        coverLetter: `Chào đội ngũ HR ${currentJob.companyName}, tôi ứng tuyển nhanh vị trí ${currentJob.title} qua tính năng Swipe 1-chạm ViecAi.asia (độ khớp AI ${match.score}%).`,
        aiMatchScore: match.score,
        aiMatchReasons: match.matched.length > 0 ? [`Khớp kỹ năng: ${match.matched.slice(0, 3).join(', ')}`] : ['Chưa có kỹ năng khớp hoặc chưa đủ dữ liệu'],
        aiMissingSkills: match.missing.slice(0, 3),
      });
      setDismissedIds((prev) => [...prev, currentJob.id]);
      setStatusBanner(`Đã ứng tuyển 1 chạm vào ${currentJob.companyName} (${currentJob.title})!`);
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : "Không thể gửi hồ sơ.");
    } finally {
      setSubmitting(false);
      setDragX(0);
      setDragY(0);
    }
  }, [currentJob, submitting, userProfile, onRequireAuth, appliedJobIds, userCVs, activeSkills, onQuickApply, demoCatalog]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') handlePass();
      if (e.key === 'ArrowRight') void handleApplyRight();
      if (e.key === 'ArrowUp') handleSave();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, handlePass, handleApplyRight, handleSave]);

  if (!open) return null;

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    startPointRef.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !startPointRef.current) return;
    setDragX(e.clientX - startPointRef.current.x);
    setDragY(Math.max(-90, Math.min(60, (e.clientY - startPointRef.current.y) * 0.4)));
  };

  const onPointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    startPointRef.current = null;
    if (dragX > 95) {
      void handleApplyRight();
    } else if (dragX < -95) {
      handlePass();
    } else if (dragY < -55) {
      handleSave();
    } else {
      setDragX(0);
      setDragY(0);
    }
  };

  const swipeIntent = dragX > 50 ? 'apply' : dragX < -50 ? 'pass' : dragY < -35 ? 'save' : null;
  const estNetMin = Math.round((currentJob?.salaryMin || 0) * 0.85);
  const estNetMax = Math.round((currentJob?.salaryMax || 0) * 0.84);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Lướt việc 1 chạm"
    >
      <div className="w-full max-w-md bg-[#F5F7FB] dark:bg-[#090E1A] border border-slate-200 dark:border-slate-800 rounded-2xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Top Bar */}
        <div className="px-4 py-2.5 bg-white dark:bg-[#0D1424] border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-600 to-amber-500 flex items-center justify-center shrink-0">
              <Flame className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-slate-950 dark:text-white leading-tight truncate">
                Lướt việc 1 chạm (Swipe-to-Apply)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                Còn {deck.length} việc khớp · Vuốt phải ứng tuyển, trái bỏ qua
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chế độ lướt việc"
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Toast Strip */}
        {statusBanner && (
          <div className="px-3.5 py-1.5 bg-blue-50 dark:bg-blue-950/60 border-b border-blue-200/70 dark:border-blue-800/60 text-[11px] font-semibold text-blue-800 dark:text-blue-200 text-center truncate">
            {statusBanner}
          </div>
        )}

        {/* Swipe Deck Stage */}
        <div className="relative flex-1 p-3 sm:p-4 flex items-center justify-center min-h-[300px] overflow-y-auto">
          {!currentJob ? (
            <div className="text-center space-y-3 py-8 px-4">
              <Sparkles className="w-9 h-9 text-amber-500 mx-auto" />
              <h3 className="text-base font-bold text-slate-950 dark:text-white">
                Bạn đã lướt hết danh sách việc làm hiện tại!
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Nhấn tải lại bộ thẻ để xem lại các vị trí đã bỏ qua hoặc quay lại danh sách chi tiết.
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setDismissedIds([]);
                    setStatusBanner(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded-xl cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Lướt lại từ đầu
                </button>
              </div>
            </div>
          ) : (
            <div className="relative w-full">
              {/* Background Next Card Preview */}
              {nextJob && (
                <div
                  aria-hidden="true"
                  className="absolute inset-x-3 top-2 bottom-0 bg-white/75 dark:bg-[#0D1424]/70 border border-slate-200/80 dark:border-slate-800 rounded-2xl scale-[0.96] translate-y-2 pointer-events-none"
                />
              )}

              {/* Active Draggable Job Card */}
              <div
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                style={{
                  transform: `translate3d(${dragX}px, ${dragY}px, 0) rotate(${dragX * 0.045}deg)`,
                  transition: isDragging ? 'none' : 'transform 0.22s ease-out',
                  touchAction: 'none',
                }}
                className="relative select-none bg-white dark:bg-[#0D1424] border-2 border-slate-200/90 dark:border-slate-700/80 rounded-2xl p-4 sm:p-5 shadow-xl space-y-3 cursor-grab active:cursor-grabbing"
              >
                {/* Live Drag Stamp Overlay */}
                {swipeIntent === 'apply' && (
                  <div className="absolute top-4 right-4 z-10 px-3 py-1 rounded-lg border-2 border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold tracking-wider rotate-6">
                    ỨNG TUYỂN 1 CHẠM
                  </div>
                )}
                {swipeIntent === 'pass' && (
                  <div className="absolute top-4 left-4 z-10 px-3 py-1 rounded-lg border-2 border-red-500 bg-red-500/15 text-red-700 dark:text-red-300 text-xs font-extrabold tracking-wider -rotate-6">
                    BỎ QUA
                  </div>
                )}
                {swipeIntent === 'save' && (
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-lg border-2 border-amber-500 bg-amber-500/20 text-amber-800 dark:text-amber-300 text-xs font-extrabold tracking-wider">
                    LƯU YÊU THÍCH
                  </div>
                )}

                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400">
                      <Building2 className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{currentJob.companyName}</span>
                      {currentJob.taxVerifiedCompany && (
                        <ShieldCheck className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      )}
                    </div>
                    <h3 className="text-lg font-extrabold text-slate-950 dark:text-white leading-snug mt-1">
                      {currentJob.title}
                    </h3>
                  </div>
                  <div className="px-2.5 py-1 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-center shrink-0">
                    <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-300">Khớp kỹ năng (ước tính)</div>
                    <div className="text-base font-extrabold font-mono tabular-nums text-blue-700 dark:text-blue-300 leading-none">
                      {activeSkills.length && currentJob.skills?.length && currentMatch !== null ? `${currentMatch.score}%` : "Chưa đủ dữ liệu"}
                    </div>
                  </div>
                </div>

                {/* Salary & Net Box */}
                <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800">
                  <div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Lương Gross / Net ước tính</div>
                    <div className="text-sm font-extrabold font-mono tabular-nums text-blue-700 dark:text-blue-400">
                      {currentJob.salaryMin}–{currentJob.salaryMax} Tr
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                      ≈ {estNetMin}–{estNetMax} Tr Net
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">Tốc độ phản hồi HR</div>
                    <div className="text-sm font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {demoCatalog && currentJob.responseRatePct !== undefined ? `${currentJob.responseRatePct}% (mẫu)` : "Chưa có số liệu"}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {WORK_MODE_LABEL[currentJob.workMode]} · {currentJob.level}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">
                    {currentJob.location}
                    {currentJob.district ? ` · ${currentJob.district}` : ''}
                  </span>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                  {currentJob.description}
                </p>

                {/* Skill Match Line */}
                <div className="text-[11px] text-slate-600 dark:text-slate-400 pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                  <span className="truncate">
                    <strong className="text-slate-800 dark:text-slate-200">Kỹ năng:</strong>{' '}
                    {(currentJob.skills || []).slice(0, 4).join(' · ')}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenJobDetail(currentJob);
                      onClose();
                    }}
                    className="inline-flex items-center gap-0.5 text-blue-700 dark:text-blue-400 font-semibold whitespace-nowrap shrink-0 hover:underline cursor-pointer"
                  >
                    Chi tiết JD
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Ergonomic Thumb-Zone Action Controls */}
        {currentJob && (
          <div className="px-4 py-3 bg-white dark:bg-[#0D1424] border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-center gap-4 shrink-0">
            <button
              type="button"
              onClick={handlePass}
              aria-label="Bỏ qua việc này"
              className="w-12 h-12 rounded-full border-2 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-red-500 hover:text-red-600 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={handleSave}
              aria-label="Lưu vào danh sách yêu thích"
              className="w-11 h-11 rounded-full border-2 border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 hover:bg-amber-100 flex items-center justify-center transition-colors cursor-pointer"
            >
              <Bookmark className="w-4 h-4 fill-amber-500" />
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleApplyRight()}
              aria-label="Ứng tuyển 1 chạm ngay"
              className="h-12 px-5 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-lg shadow-emerald-600/25 transition-colors cursor-pointer"
            >
              <Check className="w-4 h-4" />
              {submitting
                ? 'Đang nộp...'
                : appliedJobIds.has(currentJob.id)
                  ? 'Đã nộp · Tiếp'
                  : 'Ứng tuyển 1 chạm'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
