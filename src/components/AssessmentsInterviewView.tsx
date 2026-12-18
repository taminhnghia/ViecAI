import React, { useEffect, useRef, useState } from 'react';
import {
  Video,
  VideoOff,
  Award,
  CheckCircle2,
  Loader2,
  Play,
  Square,
  Sparkles,
  Mic,
  Building2,
  Target,
} from 'lucide-react';
import { AssessmentRecord, CVDocument, Job, UserProfile } from '../types';
import { MOCK_INTERVIEW_PROMPTS, SKILL_ASSESSMENT_TESTS } from '../data/seedData';
import {
  CompanyInterviewCoachResult,
  evaluateMockInterview,
  generateCompanyInterviewCoach,
  InterviewEvaluationResult,
} from '../services/aiService';
import { VoiceInterviewStudio } from './VoiceInterviewStudio';

interface AssessmentsInterviewViewProps {
  userProfile: UserProfile | null;
  assessments: AssessmentRecord[];
  jobs?: Job[];
  userCVs?: CVDocument[];
  targetJobForInterview?: Job | null;
  onClearTargetJob?: () => void;
  onRequireAuth: () => void;
  onSaveAssessment: (record: Omit<AssessmentRecord, 'id' | 'createdAt'>) => Promise<void>;
}

export const AssessmentsInterviewView: React.FC<AssessmentsInterviewViewProps> = ({
  userProfile,
  assessments,
  jobs = [],
  userCVs = [],
  targetJobForInterview,
  onClearTargetJob,
  onRequireAuth,
  onSaveAssessment,
}) => {
  const [subTab, setSubTab] = useState<'skill' | 'video' | 'voice'>(
    targetJobForInterview ? 'video' : 'skill'
  );

  // Skill Assessment State
  const [selectedTestId, setSelectedTestId] = useState(SKILL_ASSESSMENT_TESTS[0].id);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [testResult, setTestResult] = useState<{
    score: number;
    badge: string;
    correctCount: number;
    total: number;
  } | null>(null);
  const [savingTest, setSavingTest] = useState(false);

  // Mock Video Interview State
  const [promptIdx, setPromptIdx] = useState(0);
  const [customRoleTitle, setCustomRoleTitle] = useState<string | null>(null);
  const [customQuestion, setCustomQuestion] = useState<string | null>(null);
  const [customHint, setCustomHint] = useState<string | null>(null);

  // Company-Specific Roleplay Coach State
  const [selectedRoleplayJobId, setSelectedRoleplayJobId] = useState<string>(
    targetJobForInterview?.id || jobs[0]?.id || ''
  );
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachResult, setCoachResult] = useState<CompanyInterviewCoachResult | null>(null);
  const [coachError, setCoachError] = useState<string | null>(null);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [evaluating, setEvaluating] = useState(false);
  const [evalResult, setEvalResult] = useState<InterviewEvaluationResult | null>(null);
  const [evalError, setEvalError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (targetJobForInterview) {
      setSubTab('video');
      setSelectedRoleplayJobId(targetJobForInterview.id);
    }
  }, [targetJobForInterview]);

  useEffect(() => {
    if (!selectedRoleplayJobId && jobs.length > 0) {
      setSelectedRoleplayJobId(jobs[0].id);
    }
  }, [jobs, selectedRoleplayJobId]);

  const currentTest =
    SKILL_ASSESSMENT_TESTS.find((t) => t.id === selectedTestId) || SKILL_ASSESSMENT_TESTS[0];
  const basePrompt = MOCK_INTERVIEW_PROMPTS[promptIdx] || MOCK_INTERVIEW_PROMPTS[0];
  const activeRoleLabel = customRoleTitle || basePrompt.role;
  const activeQuestionText = customQuestion || basePrompt.question;

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setRecording(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      recognitionRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
    } catch {
      setCameraError(
        'Không thể truy cập Camera/Micro trên trình duyệt này. Bạn vẫn có thể nhập câu trả lời trực tiếp để AI chấm điểm theo mô hình STAR.'
      );
    }
  };

  const toggleRecording = () => {
    if (recording) {
      setRecording(false);
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
      return;
    }

    setRecording(true);
    setElapsedSec(0);
    setEvalResult(null);
    timerRef.current = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);

    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = 'vi-VN';
        rec.continuous = true;
        rec.interimResults = false;
        rec.onresult = (event: any) => {
          let added = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            if (event.results[i].isFinal) {
              added += event.results[i][0].transcript + ' ';
            }
          }
          if (added) {
            setTranscript((prev) => `${prev}${prev ? ' ' : ''}${added.trim()}`);
          }
        };
        rec.start();
        recognitionRef.current = rec;
      } catch {
        // graceful fallback to manual typing
      }
    }
  };

  const handleGenerateRoleplay = async () => {
    const job = jobs.find((j) => j.id === selectedRoleplayJobId) || targetJobForInterview;
    if (!job) return;
    setCoachError(null);
    setCoachLoading(true);
    try {
      const latestCV = userCVs[0];
      const res = await generateCompanyInterviewCoach({
        jobTitle: job.title,
        companyName: job.companyName,
        jobSkills: [...job.skills, ...job.requirements.slice(0, 3)],
        candidateSummary:
          latestCV?.summary ||
          `${userProfile?.headline || 'Ứng viên'} với ${userProfile?.experienceYears || 3} năm kinh nghiệm.`,
        candidateSkills: userProfile?.skills?.length ? userProfile.skills : latestCV?.skills || [],
      });
      setCoachResult(res);
      if (res.questions?.[0]) {
        setCustomRoleTitle(`${job.title} @ ${job.companyName}`);
        setCustomQuestion(res.questions[0].question);
        setCustomHint(res.questions[0].hint);
        setEvalResult(null);
      }
      onClearTargetJob?.();
    } catch (err) {
      setCoachError(err instanceof Error ? err.message : 'Không thể khởi tạo buổi phỏng vấn nhập vai.');
    } finally {
      setCoachLoading(false);
    }
  };

  const handleSubmitSkillTest = async () => {
    const total = currentTest.questions.length;
    let correctCount = 0;
    currentTest.questions.forEach((q, idx) => {
      if (answers[idx] === q.correct) correctCount += 1;
    });
    const score = Math.round((correctCount / total) * 100);
    const badge =
      score >= 90
        ? 'Xuất sắc · Top 10%'
        : score >= 70
          ? 'Đạt chuẩn Chuyên gia'
          : score >= 50
            ? 'Khá · Cần củng cố thêm'
            : 'Cần ôn tập nền tảng';

    setTestResult({ score, badge, correctCount, total });

    if (userProfile) {
      setSavingTest(true);
      try {
        await onSaveAssessment({
          userId: userProfile.uid,
          kind: 'skill_test',
          topic: currentTest.title,
          score,
          levelBadge: badge,
          summaryFeedback: `Hoàn thành bài kiểm tra năng lực ${currentTest.category} với ${correctCount}/${total} câu chính xác.`,
          strengths: [currentTest.category],
          improvements: score < 100 ? ['Ôn luyện thêm các tình huống tối ưu thực tế'] : [],
        });
      } finally {
        setSavingTest(false);
      }
    }
  };

  const handleEvaluateInterview = async () => {
    if (!transcript.trim()) {
      setEvalError('Vui lòng nói (bật ghi âm) hoặc nhập nội dung câu trả lời phỏng vấn trước khi chấm điểm.');
      return;
    }
    setEvalError(null);
    setEvaluating(true);
    try {
      const result = await evaluateMockInterview({
        role: activeRoleLabel,
        question: activeQuestionText,
        answerTranscript: transcript.trim(),
        durationSeconds: Math.max(15, elapsedSec || 45),
      });
      setEvalResult(result);

      if (userProfile) {
        await onSaveAssessment({
          userId: userProfile.uid,
          kind: 'video_interview',
          topic: `Phỏng vấn thử: ${activeRoleLabel}`.slice(0, 120),
          score: Math.max(0, Math.min(100, Math.round(result.score || 75))),
          levelBadge: result.levelBadge || 'Tiềm năng',
          summaryFeedback: result.summaryFeedback.slice(0, 2500),
          strengths: (result.strengths || []).slice(0, 6),
          improvements: (result.improvements || []).slice(0, 6),
        });
      }
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : 'Không thể chấm điểm phỏng vấn AI.');
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Đánh giá năng lực & Phỏng vấn Roleplay AI
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Kiểm chứng kỹ năng chuyên môn để gắn chứng nhận vào Skill Passport và luyện phỏng vấn nhập vai theo đúng JD công ty mục tiêu.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg self-start overflow-x-auto no-scrollbar max-w-full">
          <button
            type="button"
            onClick={() => setSubTab('skill')}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'skill'
                ? 'bg-white dark:bg-[#0D1424] text-blue-700 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Đánh giá năng lực
          </button>
          <button
            type="button"
            onClick={() => setSubTab('voice')}
            className={`inline-flex items-center gap-1.5 px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'voice'
                ? 'bg-gradient-to-r from-blue-700 to-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            Phỏng vấn Giọng nói AI
          </button>
          <button
            type="button"
            onClick={() => setSubTab('video')}
            className={`px-3 sm:px-4 py-1.5 sm:py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              subTab === 'video'
                ? 'bg-white dark:bg-[#0D1424] text-blue-700 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Video & Roleplay JD
          </button>
        </div>
      </div>

      {subTab === 'voice' ? (
        <VoiceInterviewStudio
          jobs={jobs}
          userProfile={userProfile}
          targetJob={targetJobForInterview}
          onRequireAuth={onRequireAuth}
          onSaveAssessment={onSaveAssessment}
        />
      ) : subTab === 'skill' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">Chọn bài kiểm tra chuyên môn</h2>
            {SKILL_ASSESSMENT_TESTS.map((test) => {
              const active = test.id === selectedTestId;
              return (
                <button
                  key={test.id}
                  type="button"
                  onClick={() => {
                    setSelectedTestId(test.id);
                    setAnswers({});
                    setTestResult(null);
                  }}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#090E1A] dark:bg-blue-700 text-white border-[#090E1A] dark:border-blue-600 shadow-sm'
                      : 'bg-white dark:bg-[#0D1424] text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-800 hover:border-blue-600/60'
                  }`}
                >
                  <div className="text-sm font-bold">{test.title}</div>
                  <div className={`text-xs mt-1 ${active ? 'text-blue-200' : 'text-slate-500 dark:text-slate-400'}`}>
                    {test.category} · {test.questions.length} câu hỏi · {test.durationMinutes} phút
                  </div>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 viecai-card rounded-xl p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{currentTest.title}</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Chọn đáp án chính xác nhất cho từng tình huống thực tế bên dưới
                </p>
              </div>
              <Award className="w-6 h-6 text-amber-500 shrink-0" />
            </div>

            <div className="space-y-6">
              {currentTest.questions.map((item, qIdx) => (
                <div key={qIdx} className="space-y-2.5">
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Câu {qIdx + 1}: {item.q}
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {item.options.map((opt, oIdx) => {
                      const chosen = answers[qIdx] === oIdx;
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                          className={`text-left px-4 py-2.5 rounded-lg border text-sm transition-colors cursor-pointer ${
                            chosen
                              ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-950 dark:text-blue-200 font-medium'
                              : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {testResult && (
              <div className="p-5 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-xl flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">Kết quả đánh giá năng lực</div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-emerald-950 dark:text-white mt-0.5">
                    {testResult.score}/100 · {testResult.badge}
                  </div>
                  <div className="text-xs text-emerald-800 dark:text-emerald-300 mt-1">
                    Chính xác {testResult.correctCount}/{testResult.total} câu hỏi.{' '}
                    {userProfile
                      ? 'Kết quả đã được lưu vào hồ sơ & Skill Passport ViecAi.asia của bạn.'
                      : 'Đăng nhập để lưu chứng nhận này vào hồ sơ ứng tuyển.'}
                  </div>
                </div>
                {!userProfile && (
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 cursor-pointer"
                  >
                    Đăng nhập lưu kết quả
                  </button>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={handleSubmitSkillTest}
                disabled={savingTest || Object.keys(answers).length < currentTest.questions.length}
                className="px-5 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {savingTest ? 'Đang lưu điểm...' : 'Nộp bài & Chấm điểm ngay'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Company-Specific Roleplay Coach Bar */}
          {jobs.length > 0 && (
            <div className="viecai-hero-surface text-white border border-slate-800 rounded-xl p-5 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                    <Building2 className="w-3.5 h-3.5" />
                    Phỏng vấn Nhập vai theo đúng JD & Công ty mục tiêu (AI Roleplay)
                  </div>
                  <p className="text-xs text-slate-300">
                    AI đóng vai Hiring Manager của doanh nghiệp, xoáy sâu vào lỗ hổng giữa CV của bạn và yêu cầu thực tế trong JD.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedRoleplayJobId}
                    onChange={(e) => setSelectedRoleplayJobId(e.target.value)}
                    className="px-3 py-2 text-xs bg-slate-900 border border-slate-700 rounded-lg text-white max-w-xs"
                  >
                    {jobs.map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title} — {job.companyName}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleGenerateRoleplay}
                    disabled={coachLoading}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg disabled:opacity-60 cursor-pointer"
                  >
                    {coachLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-amber-300" />}
                    {coachLoading ? 'Đang nhập vai Hiring Manager...' : 'Tạo bộ câu hỏi sát JD'}
                  </button>
                </div>
              </div>

              {coachError && <div className="text-xs text-red-300">{coachError}</div>}

              {coachResult && (
                <div className="pt-4 border-t border-slate-800 space-y-3">
                  <div className="text-xs text-amber-300 font-semibold">{coachResult.interviewerPersona}</div>
                  <p className="text-xs text-slate-200 italic">“{coachResult.openingRemark}”</p>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {coachResult.questions.map((q, idx) => {
                      const isSelected = customQuestion === q.question;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            const job = jobs.find((j) => j.id === selectedRoleplayJobId);
                            setCustomRoleTitle(job ? `${job.title} @ ${job.companyName}` : activeRoleLabel);
                            setCustomQuestion(q.question);
                            setCustomHint(q.hint);
                            setEvalResult(null);
                          }}
                          className={`text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-1.5 ${
                            isSelected
                              ? 'bg-blue-950/70 border-blue-500 text-white'
                              : 'bg-slate-900/70 border-slate-700 hover:border-slate-500 text-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px] font-mono text-amber-300">
                            <span>Câu hỏi #{idx + 1} · {q.focusArea}</span>
                            <Target className="w-3 h-3" />
                          </div>
                          <div className="text-xs font-semibold leading-snug line-clamp-3">{q.question}</div>
                          <div className="text-[11px] text-slate-400">Xoáy vào: {q.weakSpotTarget}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Video Stage */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-400 mb-1">
                    Hoặc chọn bộ câu hỏi mẫu nhanh
                  </label>
                  <select
                    value={promptIdx}
                    onChange={(e) => {
                      setPromptIdx(Number(e.target.value));
                      setCustomRoleTitle(null);
                      setCustomQuestion(null);
                      setCustomHint(null);
                      setEvalResult(null);
                    }}
                    className="px-3 py-2 text-sm font-semibold bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-600"
                  >
                    {MOCK_INTERVIEW_PROMPTS.map((p, idx) => (
                      <option key={p.role} value={idx}>
                        {p.role}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2">
                  {cameraActive ? (
                    <button
                      type="button"
                      onClick={stopCamera}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      <VideoOff className="w-3.5 h-3.5" />
                      Tắt Camera
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={startCamera}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#090E1A] dark:bg-blue-700 rounded-lg hover:bg-slate-800 dark:hover:bg-blue-600 cursor-pointer"
                    >
                      <Video className="w-3.5 h-3.5" />
                      Bật Camera & Mic
                    </button>
                  )}
                </div>
              </div>

              <div className="p-4 bg-blue-50/50 dark:bg-blue-950/25 border border-blue-200/70 dark:border-blue-900/50 rounded-xl space-y-1.5">
                <div className="text-xs font-semibold text-blue-800 dark:text-blue-400">
                  Câu hỏi phỏng vấn từ Hiring Manager AI ({activeRoleLabel})
                </div>
                <p className="text-sm font-medium text-slate-900 dark:text-white leading-relaxed">
                  “{activeQuestionText}”
                </p>
                {customHint && (
                  <p className="text-xs text-slate-600 dark:text-slate-300 pt-1">
                    <strong>Gợi ý trả lời STAR:</strong> {customHint}
                  </p>
                )}
              </div>

              {/* Camera viewport */}
              <div className="relative aspect-video bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
                />
                {!cameraActive && (
                  <div className="text-center p-6 space-y-2 text-slate-300">
                    <Video className="w-10 h-10 mx-auto text-slate-500" />
                    <p className="text-sm font-medium">Phòng phỏng vấn thử qua Video</p>
                    <p className="text-xs text-slate-400 max-w-sm">
                      Bật Camera & Micro để luyện phong thái thực tế, sau đó nhấn Bắt đầu nói trả lời để thu giọng nói hoặc nhập nội dung câu trả lời.
                    </p>
                  </div>
                )}

                {recording && (
                  <div className="absolute top-3 left-3 px-3 py-1 bg-red-600 text-white text-xs font-mono tabular-nums font-semibold rounded-md">
                    Đang ghi · {String(Math.floor(elapsedSec / 60)).padStart(2, '0')}:
                    {String(elapsedSec % 60).padStart(2, '0')}
                  </div>
                )}
              </div>

              {cameraError && (
                <p className="text-xs text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg p-3">
                  {cameraError}
                </p>
              )}

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Nội dung trả lời (tự động nhận diện giọng nói tiếng Việt hoặc chỉnh sửa trực tiếp)
                  </label>
                  <button
                    type="button"
                    onClick={toggleRecording}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0 ${
                      recording
                        ? 'bg-red-600 text-white hover:bg-red-700'
                        : 'bg-blue-700 text-white hover:bg-blue-800'
                    }`}
                  >
                    {recording ? (
                      <>
                        <Square className="w-3 h-3" />
                        Dừng ghi câu trả lời
                      </>
                    ) : (
                      <>
                        <Mic className="w-3.5 h-3.5" />
                        Bắt đầu nói trả lời
                      </>
                    )}
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={transcript}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="Trình bày câu trả lời theo mô hình STAR (Tình huống - Nhiệm vụ - Hành động - Kết quả định lượng)..."
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-600"
                />
              </div>

              {evalError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300">
                  {evalError}
                </div>
              )}

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleEvaluateInterview}
                  disabled={evaluating}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {evaluating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-amber-300" />
                  )}
                  {evaluating ? 'AI đang chấm điểm phỏng vấn...' : 'Chấm điểm phỏng vấn bằng AI'}
                </button>
              </div>
            </div>

            {/* Evaluation Feedback Panel */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              <h3 className="text-base font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
                Báo cáo phản hồi từ AI Hiring Manager
              </h3>
              {evalResult ? (
                <div className="space-y-4">
                  <div className="flex items-baseline justify-between bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-4">
                    <div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">Điểm phỏng vấn chuẩn STAR</div>
                      <div className="text-3xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                        {evalResult.score}/100
                      </div>
                    </div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{evalResult.levelBadge}</div>
                  </div>

                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{evalResult.summaryFeedback}</p>

                  <div className="space-y-1.5 text-xs">
                    <div className="font-bold text-slate-900 dark:text-white">Điểm ấn tượng</div>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                      {evalResult.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    <div className="font-bold text-slate-900 dark:text-white">Điểm cần cải thiện</div>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                      {evalResult.improvements.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 rounded-xl text-xs space-y-1">
                    <div className="font-bold text-emerald-950 dark:text-emerald-300">Gợi ý câu trả lời ấn tượng hơn</div>
                    <p className="text-emerald-900 dark:text-emerald-100 leading-relaxed">{evalResult.sampleBetterAnswer}</p>
                  </div>
                </div>
              ) : (
                <div className="py-12 text-center space-y-2 text-slate-500 dark:text-slate-400">
                  <Play className="w-8 h-8 mx-auto text-slate-300 dark:text-slate-600" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Chưa có báo cáo đánh giá</p>
                  <p className="text-xs max-w-xs mx-auto leading-relaxed">
                    Hoàn tất câu trả lời phỏng vấn và nhấn “Chấm điểm phỏng vấn bằng AI” để nhận phân tích chi tiết theo tiêu chuẩn tuyển dụng thực tế.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Assessment History */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Lịch sử chứng nhận năng lực & Phỏng vấn thử ({assessments.length})
          </h2>
        </div>
        {assessments.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Bạn chưa lưu kết quả đánh giá nào. Hãy hoàn thành bài kiểm tra hoặc buổi phỏng vấn thử để tăng uy tín hồ sơ với nhà tuyển dụng.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-semibold">Loại đánh giá</th>
                  <th className="py-2.5 pr-4 font-semibold">Chủ đề</th>
                  <th className="py-2.5 pr-4 font-semibold">Xếp loại</th>
                  <th className="py-2.5 text-right font-semibold">Điểm số</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {assessments.map((item) => (
                  <tr key={item.id}>
                    <td className="py-3 pr-4 text-xs text-slate-600 dark:text-slate-400">
                      {item.kind === 'video_interview' ? 'Phỏng vấn Video AI' : 'Đánh giá chuyên môn'}
                    </td>
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-slate-100">{item.topic}</td>
                    <td className="py-3 pr-4 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      <span className="inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {item.levelBadge}
                      </span>
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                      {item.score}/100
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
