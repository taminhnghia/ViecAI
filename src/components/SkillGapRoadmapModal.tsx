import React, { useEffect, useState } from 'react';
import {
  X,
  Sparkles,
  Loader2,
  CheckCircle2,
  Target,
  Calendar,
  Award,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { AssessmentRecord, CVDocument, Job, UserProfile } from '../types';
import {
  generateSkillGapRoadmapWithAI,
  SkillGapRoadmapResult,
} from '../services/aiService';

interface SkillGapRoadmapModalProps {
  open: boolean;
  job: Job | null;
  userProfile: UserProfile | null;
  userCVs: CVDocument[];
  onClose: () => void;
  onRequireAuth: () => void;
  onSaveAssessment?: (record: Omit<AssessmentRecord, 'id' | 'createdAt'>) => Promise<void>;
}

export const SkillGapRoadmapModal: React.FC<SkillGapRoadmapModalProps> = ({
  open,
  job,
  userProfile,
  userCVs,
  onClose,
  onRequireAuth,
  onSaveAssessment,
}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [roadmap, setRoadmap] = useState<SkillGapRoadmapResult | null>(null);
  const [completedMilestones, setCompletedMilestones] = useState<number[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [savingBadge, setSavingBadge] = useState(false);
  const [badgeSaved, setBadgeSaved] = useState(false);

  useEffect(() => {
    if (!open || !job) return;
    let active = true;

    const loadRoadmap = async () => {
      setLoading(true);
      setError(null);
      setRoadmap(null);
      setCompletedMilestones([]);
      setQuizAnswers({});
      setQuizSubmitted(false);
      setBadgeSaved(false);

      const primaryCv = userCVs[0];
      const candidateSkills = Array.from(
        new Set([...(userProfile?.skills || []), ...(primaryCv?.skills || [])])
      );

      try {
        const data = await generateSkillGapRoadmapWithAI({
          candidateSummary:
            primaryCv?.summary || userProfile?.headline || 'Ứng viên tìm việc tại Việt Nam',
          candidateSkills,
          jobTitle: job.title,
          companyName: job.companyName,
          jobSkills: job.skills || [],
          jobRequirements: job.requirements || [],
        });
        if (active) setRoadmap(data);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Không thể tạo lộ trình bù kỹ năng 14 ngày lúc này.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadRoadmap();
    return () => {
      active = false;
    };
  }, [open, job, userProfile, userCVs]);

  if (!open || !job) return null;

  const toggleMilestone = (idx: number) => {
    setCompletedMilestones((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]
    );
  };

  const correctCount = roadmap
    ? roadmap.miniQuiz.reduce(
        (acc, q, idx) => acc + (quizAnswers[idx] === q.correctIndex ? 1 : 0),
        0
      )
    : 0;
  const totalQuiz = roadmap?.miniQuiz.length || 3;
  const quizPassed = quizSubmitted && correctCount >= Math.ceil(totalQuiz * 0.66);

  const handleSubmitQuiz = async () => {
    if (!roadmap) return;
    setQuizSubmitted(true);
    const passed = correctCount >= Math.ceil(totalQuiz * 0.66);
    if (passed && userProfile && onSaveAssessment && !badgeSaved) {
      setSavingBadge(true);
      try {
        const pct = Math.round((correctCount / Math.max(1, totalQuiz)) * 100);
        await onSaveAssessment({
          userId: userProfile.uid,
          kind: 'skill_test',
          topic: `Lộ trình 14N: ${job.title}`.slice(0, 120),
          score: Math.max(75, pct),
          levelBadge: roadmap.badgeName || 'Verified Skill-Gap Sprint',
          summaryFeedback: `Hoàn thành Mini-Quiz xác thực bù kỹ năng cho vị trí ${job.title} tại ${job.companyName} (${correctCount}/${totalQuiz} câu đúng).`,
          strengths: roadmap.missingSkills.map((s) => `Đã vượt qua kiểm tra ${s.skill}`),
          improvements: ['Tiếp tục hoàn thành dự án thực chiến trong Sprint 14 ngày để đính kèm portfolio.'],
        });
        setBadgeSaved(true);
      } catch {
        // user can retry or see quiz result
      } finally {
        setSavingBadge(false);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050811]/80 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#0D1424]/95 backdrop-blur-md px-4 sm:px-6 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 dark:text-blue-400">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              AI Skill-Gap 14 Ngày & Mini-Quiz Xác thực
            </div>
            <h3 className="text-sm sm:text-base font-extrabold text-slate-950 dark:text-white truncate">
              {job.title} · {job.companyName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng lộ trình kỹ năng"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {loading && (
            <div className="py-12 text-center space-y-3">
              <Loader2 className="w-7 h-7 text-blue-600 animate-spin mx-auto" />
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                AI đang phân tích lỗ hổng kỹ năng & thiết kế Sprint 14 ngày...
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Đối chiếu hồ sơ của bạn với yêu cầu thực tế của {job.companyName}
              </p>
            </div>
          )}

          {error && !loading && (
            <div className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {roadmap && !loading && (
            <>
              {/* Match Lift Card */}
              <div className="viecai-hero-surface rounded-2xl p-4 sm:p-5 text-white border border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold text-amber-400">
                      Dự báo tăng độ khớp CV ↔ JD sau 14 ngày
                    </div>
                    <div className="flex items-center gap-2.5 mt-1 font-mono tabular-nums">
                      <span className="text-xl sm:text-2xl font-extrabold text-slate-300">
                        {roadmap.currentMatchPct}%
                      </span>
                      <ArrowRight className="w-4 h-4 text-emerald-400" />
                      <span className="text-2xl sm:text-3xl font-extrabold text-emerald-400">
                        {roadmap.projectedMatchPct}%
                      </span>
                    </div>
                  </div>
                  <div className="px-3 py-2 rounded-xl bg-white/10 border border-white/15 text-xs">
                    <div className="text-[10px] text-slate-300">Huy hiệu mở khóa</div>
                    <div className="font-bold text-amber-300 inline-flex items-center gap-1 mt-0.5">
                      <Award className="w-3.5 h-3.5" />
                      {roadmap.badgeName}
                    </div>
                  </div>
                </div>
                <div className="h-2 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all"
                    style={{ width: `${Math.min(100, roadmap.projectedMatchPct)}%` }}
                  />
                </div>
              </div>

              {/* Missing Skills */}
              <div className="space-y-2.5">
                <h4 className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white inline-flex items-center gap-1.5">
                  <Target className="w-4 h-4 text-blue-600" />
                  Kỹ năng ưu tiên bù đắp để lọt Top 10% hồ sơ
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {roadmap.missingSkills.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-800 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-950 dark:text-white">
                          {item.skill}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            item.priority === 'Cao'
                              ? 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                              : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {item.priority}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                        {item.whyItMatters}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 14-Day Sprint Checklist */}
              <div className="space-y-2.5">
                <h4 className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-emerald-600" />
                  Lộ trình thực chiến 14 ngày (Bấm đánh dấu tiến độ)
                </h4>
                <div className="space-y-2.5">
                  {roadmap.sprint14Days.map((m, idx) => {
                    const done = completedMilestones.includes(idx);
                    return (
                      <div
                        key={idx}
                        onClick={() => toggleMilestone(idx)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleMilestone(idx);
                          }
                        }}
                        className={`p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                          done
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-400 dark:border-emerald-700'
                            : 'bg-white dark:bg-[#090E1A] border-slate-200 dark:border-slate-800 hover:border-blue-500'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300">
                              {m.dayRange}
                            </span>
                            <span className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white">
                              {m.title}
                            </span>
                          </div>
                          <CheckCircle2
                            className={`w-4 h-4 shrink-0 ${
                              done ? 'text-emerald-600' : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                          {m.dailyDrill}
                        </p>
                        <div className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                          Sản phẩm đầu ra: {m.deliverable}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mini-Quiz Verification */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-amber-500" />
                      Mini-Quiz 3 câu — Mở khóa Huy hiệu xác thực lên Hồ sơ
                    </h4>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Trả lời đúng từ 2/3 câu để gắn huy hiệu “{roadmap.badgeName}” cho Nhà tuyển dụng thấy.
                    </p>
                  </div>
                  {quizSubmitted && (
                    <span
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold ${
                        quizPassed
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-500 text-slate-950'
                      }`}
                    >
                      Kết quả: {correctCount}/{totalQuiz}
                    </span>
                  )}
                </div>

                <div className="space-y-3">
                  {roadmap.miniQuiz.map((q, qIdx) => (
                    <div
                      key={qIdx}
                      className="p-3 rounded-xl bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="text-xs font-bold text-slate-950 dark:text-white">
                        Câu {qIdx + 1}: {q.question}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {q.options.map((opt, oIdx) => {
                          const selected = quizAnswers[qIdx] === oIdx;
                          const isCorrect = oIdx === q.correctIndex;
                          let cls =
                            'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-500';
                          if (quizSubmitted) {
                            if (isCorrect) {
                              cls =
                                'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300 font-semibold';
                            } else if (selected && !isCorrect) {
                              cls =
                                'border-red-500 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300';
                            }
                          } else if (selected) {
                            cls =
                              'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 font-semibold';
                          }
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              disabled={quizSubmitted}
                              onClick={() =>
                                setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                              }
                              className={`text-left px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${cls}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {quizSubmitted && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 pt-1">
                          <strong>Giải thích:</strong> {q.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {badgeSaved ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      Đã gắn huy hiệu “{roadmap.badgeName}” vào Hồ sơ kỹ năng!
                    </span>
                  ) : quizPassed && !userProfile ? (
                    <button
                      type="button"
                      onClick={onRequireAuth}
                      className="text-xs font-bold text-blue-700 dark:text-blue-400 underline cursor-pointer"
                    >
                      Bạn đã đạt! Đăng nhập để lưu huy hiệu vào hồ sơ →
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-500">
                      Chọn đủ {totalQuiz} câu rồi bấm Nộp bài xác thực.
                    </span>
                  )}

                  {!quizSubmitted ? (
                    <button
                      type="button"
                      onClick={handleSubmitQuiz}
                      disabled={
                        Object.keys(quizAnswers).length < totalQuiz || savingBadge
                      }
                      className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                    >
                      {savingBadge ? 'Đang lưu huy hiệu...' : 'Nộp Mini-Quiz mở khóa Huy hiệu'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setQuizAnswers({});
                        setQuizSubmitted(false);
                      }}
                      className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-blue-600 cursor-pointer"
                    >
                      Làm lại Mini-Quiz
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
