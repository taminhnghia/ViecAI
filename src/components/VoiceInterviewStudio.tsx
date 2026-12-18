import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Sparkles,
  Loader2,
  CheckCircle2,
  RotateCcw,
  Award,
  Gauge,
  MessageSquare,
  BadgeDollarSign,
  Globe,
} from 'lucide-react';
import { AssessmentRecord, Job, UserProfile } from '../types';
import {
  evaluateVoiceInterviewWithAI,
  VoiceInterviewEvalResult,
} from '../services/aiService';

interface VoiceInterviewStudioProps {
  jobs: Job[];
  userProfile: UserProfile | null;
  targetJob?: Job | null;
  onRequireAuth: () => void;
  onSaveAssessment: (record: Omit<AssessmentRecord, 'id' | 'createdAt'>) => Promise<void>;
}

interface VoicePromptItem {
  id: string;
  role: string;
  questionVi: string;
  questionEn: string;
  focus: string;
}

const VOICE_PROMPTS: VoicePromptItem[] = [
  {
    id: 'vp-1',
    role: 'Senior Product / Tech Lead',
    questionVi:
      'Hãy kể lại một dự án gặp sự cố nghiêm trọng hoặc trễ tiến độ sát ngày ra mắt. Bạn đã ra quyết định và xử lý như thế nào để cứu dự án?',
    questionEn:
      'Tell me about a critical project that fell behind schedule right before launch. How did you prioritize, communicate, and deliver results?',
    focus: 'STAR · Giải quyết khủng hoảng & định lượng KPI',
  },
  {
    id: 'vp-2',
    role: 'Software Engineer / Fullstack',
    questionVi:
      'Hãy mô tả một lần bạn tối ưu hiệu năng hệ thống hoặc giảm chi phí hạ tầng rõ rệt. Con số trước và sau cải thiện là bao nhiêu?',
    questionEn:
      'Walk me through a time you significantly improved system latency or cut infrastructure cost. What metrics proved your impact?',
    focus: 'Kiến trúc · Con số trước/sau · Trade-off',
  },
  {
    id: 'vp-3',
    role: 'Deal Lương & Offer Closing',
    questionVi:
      'Mức lương kỳ vọng của bạn hiện cao hơn 20% so với khung ngân sách ban đầu của công ty. Vì sao chúng tôi nên duyệt mức đãi ngộ này cho bạn?',
    questionEn:
      'Your expected compensation is 20% above our initial band. Why should we approve this package for you?',
    focus: 'Đàm phán lương · Giá trị ROI 90 ngày đầu',
  },
  {
    id: 'vp-4',
    role: 'Growth / Business / Marketing Lead',
    questionVi:
      'Nếu bạn gia nhập trong 30 ngày đầu tiên và ngân sách bị cắt giảm 30%, bạn sẽ giữ lại kênh tăng trưởng nào và đo lường ra sao?',
    questionEn:
      'In your first 30 days, if your growth budget is cut by 30%, which channels do you protect and how do you prove ROI?',
    focus: 'Tư duy dữ liệu · Ưu tiên tăng trưởng',
  },
];

const FILLER_REGEX_VI = /\b(ờ|à|ừm|kiểu như|thì là|nói chung là|thực ra thì|ý là)\b/gi;
const FILLER_REGEX_EN = /\b(um|uh|like|you know|basically|actually|sort of)\b/gi;

export const VoiceInterviewStudio: React.FC<VoiceInterviewStudioProps> = ({
  jobs,
  userProfile,
  targetJob,
  onRequireAuth,
  onSaveAssessment,
}) => {
  const [language, setLanguage] = useState<'vi-VN' | 'en-US'>('vi-VN');
  const [selectedPromptId, setSelectedPromptId] = useState<string>(VOICE_PROMPTS[0].id);
  const [selectedJobId, setSelectedJobId] = useState<string>(targetJob?.id || jobs[0]?.id || '');

  const [listening, setListening] = useState(false);
  const [speakingQuestion, setSpeakingQuestion] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [micNote, setMicNote] = useState<string | null>(null);
  const [audioLevels, setAudioLevels] = useState<number[]>(() => Array(18).fill(14));

  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [result, setResult] = useState<VoiceInterviewEvalResult | null>(null);
  const [savedToProfile, setSavedToProfile] = useState(false);

  const recognitionRef = useRef<any>(null);
  const timerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  const currentPrompt = useMemo(
    () => VOICE_PROMPTS.find((p) => p.id === selectedPromptId) || VOICE_PROMPTS[0],
    [selectedPromptId]
  );
  const linkedJob = useMemo(
    () => jobs.find((j) => j.id === selectedJobId) || null,
    [jobs, selectedJobId]
  );

  const questionText =
    language === 'en-US' ? currentPrompt.questionEn : currentPrompt.questionVi;
  const roleContext = linkedJob
    ? `${linkedJob.title} (${linkedJob.companyName})`
    : currentPrompt.role;

  // Live speech analytics: word count, WPM, filler words
  const speechStats = useMemo(() => {
    const words = transcript.trim() ? transcript.trim().split(/\s+/).length : 0;
    const effectiveSec = Math.max(elapsedSec, words > 0 ? Math.round(words / 2.2) : 0);
    const wpm = effectiveSec > 0 ? Math.round((words / effectiveSec) * 60) : 0;
    const fillerMatches = transcript.match(
      language === 'en-US' ? FILLER_REGEX_EN : FILLER_REGEX_VI
    );
    return {
      words,
      wpm,
      fillerCount: fillerMatches ? fillerMatches.length : 0,
    };
  }, [transcript, elapsedSec, language]);

  const stopAudioMonitor = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setAudioLevels(Array(18).fill(14));
  };

  const stopRecording = () => {
    setListening(false);
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop error
      }
      recognitionRef.current = null;
    }
    stopAudioMonitor();
  };

  useEffect(() => {
    return () => {
      stopRecording();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speakQuestionAloud = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setMicNote('Trình duyệt hiện tại chưa hỗ trợ đọc giọng nói TTS.');
      return;
    }
    if (speakingQuestion) {
      window.speechSynthesis.cancel();
      setSpeakingQuestion(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(questionText);
    utter.lang = language;
    utter.rate = language === 'en-US' ? 0.98 : 1.02;
    utter.onend = () => setSpeakingQuestion(false);
    utter.onerror = () => setSpeakingQuestion(false);
    setSpeakingQuestion(true);
    window.speechSynthesis.speak(utter);
  };

  const startRecording = async () => {
    setMicNote(null);
    setEvalError(null);
    setResult(null);
    setSavedToProfile(false);

    // 1. Live waveform via Web Audio API (graceful if permission denied)
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaStreamRef.current = stream;
        const AudioContextClass =
          window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioContextClass) {
          const ctx = new AudioContextClass();
          audioCtxRef.current = ctx;
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 64;
          const src = ctx.createMediaStreamSource(stream);
          src.connect(analyser);
          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const tick = () => {
            analyser.getByteFrequencyData(dataArray);
            const bars: number[] = [];
            for (let i = 0; i < 18; i++) {
              const val = dataArray[i] || 0;
              bars.push(Math.max(12, Math.min(96, Math.round((val / 255) * 100))));
            }
            setAudioLevels(bars);
            rafRef.current = requestAnimationFrame(tick);
          };
          tick();
        }
      }
    } catch {
      setMicNote(
        'Chưa cấp quyền Micro hoặc thiết bị không có mic. Bạn vẫn có thể gõ/dán nội dung trả lời bên dưới để AI chấm điểm ngay.'
      );
    }

    // 2. Live speech-to-text via Web Speech API
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = language;
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (event: any) => {
          let assembled = '';
          for (let i = 0; i < event.results.length; i++) {
            assembled += event.results[i][0].transcript + ' ';
          }
          setTranscript(assembled.trim());
        };
        rec.onerror = () => {
          setMicNote('Nhận diện giọng nói tạm dừng. Bạn có thể chỉnh sửa trực tiếp bản ghi bên dưới.');
        };
        rec.start();
        recognitionRef.current = rec;
      } catch {
        setMicNote('Trình duyệt không bật được nhận diện giọng nói tự động. Hãy nhập câu trả lời vào khung bên dưới.');
      }
    } else {
      setMicNote('Trình duyệt chưa hỗ trợ Web Speech API. Bạn vẫn bấm ghi âm hẹn giờ và nhập câu trả lời để AI chấm chuẩn.');
    }

    setListening(true);
    timerRef.current = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
  };

  const handleEvaluate = async () => {
    if (listening) stopRecording();
    if (transcript.trim().length < 20) {
      setEvalError('Vui lòng nói hoặc nhập tối thiểu 20 ký tự để AI phân tích giọng điệu và mô hình STAR.');
      return;
    }
    setEvaluating(true);
    setEvalError(null);
    try {
      const evaluated = await evaluateVoiceInterviewWithAI({
        role: roleContext,
        question: questionText,
        transcript: transcript.trim(),
        durationSeconds: Math.max(elapsedSec, 15),
        wordCount: speechStats.words,
        wpm: speechStats.wpm || 125,
        fillerCount: speechStats.fillerCount,
        language,
      });
      setResult(evaluated);

      if (userProfile) {
        await onSaveAssessment({
          userId: userProfile.uid,
          kind: 'video_interview',
          topic: `Voice AI (${language === 'en-US' ? 'EN' : 'VI'}): ${roleContext}`.slice(0, 120),
          score: evaluated.overallScore,
          levelBadge: evaluated.levelBadge,
          summaryFeedback: evaluated.summaryFeedback,
          strengths: evaluated.strengths,
          improvements: evaluated.improvements,
        });
        setSavedToProfile(true);
      }
    } catch (err) {
      setEvalError(
        err instanceof Error
          ? err.message
          : 'Không thể kết nối AI chấm phỏng vấn giọng nói lúc này.'
      );
    } finally {
      setEvaluating(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Control & Language Bar */}
      <div className="viecai-hero-surface rounded-2xl p-4 sm:p-6 border border-slate-800 text-white space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="space-y-0.5">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-400">
              <Mic className="w-3.5 h-3.5" />
              Phòng Luyện Phỏng vấn Giọng nói AI · Realtime WPM & STAR
            </div>
            <h2 className="text-base sm:text-xl font-extrabold tracking-tight">
              Tập nói trực tiếp, đo tốc độ WPM & nhận kịch bản chốt Offer
            </h2>
          </div>

          <div className="inline-flex items-center p-0.5 bg-white/10 border border-white/15 rounded-xl">
            {(
              [
                ['vi-VN', 'Tiếng Việt'],
                ['en-US', 'English'],
              ] as const
            ).map(([code, label]) => (
              <button
                key={code}
                type="button"
                onClick={() => {
                  if (listening) stopRecording();
                  setLanguage(code);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  language === code
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Prompt & Target Job Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Chủ đề câu hỏi phỏng vấn
            </label>
            <select
              value={selectedPromptId}
              onChange={(e) => {
                setSelectedPromptId(e.target.value);
                setResult(null);
              }}
              className="w-full px-3 py-2 text-xs font-semibold bg-slate-900/90 border border-white/15 rounded-xl text-white focus:outline-none focus:border-blue-400"
            >
              {VOICE_PROMPTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.role} — {p.focus}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              Gắn ngữ cảnh vị trí đang tuyển (tùy chọn)
            </label>
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold bg-slate-900/90 border border-white/15 rounded-xl text-white focus:outline-none focus:border-blue-400"
            >
              <option value="">Phỏng vấn tổng quát theo chủ đề</option>
              {jobs.slice(0, 12).map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} · {j.companyName}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Active AI Question Card + Read Aloud */}
        <div className="bg-white/[0.06] border border-white/10 rounded-xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-[11px] font-semibold text-blue-300">
              Câu hỏi từ Giám khảo AI · {currentPrompt.focus}
            </div>
            <p className="text-sm sm:text-[15px] font-semibold leading-relaxed text-white">
              “{questionText}”
            </p>
          </div>
          <button
            type="button"
            onClick={speakQuestionAloud}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-slate-950 hover:bg-blue-50 text-xs font-bold shrink-0 cursor-pointer"
          >
            {speakingQuestion ? (
              <>
                <VolumeX className="w-3.5 h-3.5 text-red-600" />
                Dừng đọc
              </>
            ) : (
              <>
                <Volume2 className="w-3.5 h-3.5 text-blue-700" />
                AI đọc câu hỏi
              </>
            )}
          </button>
        </div>
      </div>

      {/* Interactive Voice Recorder + Live Waveform + Editable Transcript */}
      <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={listening ? stopRecording : startRecording}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-sm ${
                listening
                  ? 'bg-red-600 hover:bg-red-700 text-white ring-4 ring-red-500/20'
                  : 'bg-blue-700 hover:bg-blue-800 text-white'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              {listening ? 'Dừng ghi âm' : 'Bắt đầu trả lời bằng giọng nói'}
            </button>

            <button
              type="button"
              onClick={() => {
                stopRecording();
                setTranscript('');
                setElapsedSec(0);
                setResult(null);
                setEvalError(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-blue-600 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Làm lại
            </button>
          </div>

          {/* Real-time Telemetry Strip */}
          <div className="flex items-center gap-3 sm:gap-4 text-xs font-mono tabular-nums">
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-bold">
              {formatTimer(elapsedSec)}
            </span>
            <span className="text-slate-600 dark:text-slate-300">
              <strong className="text-blue-700 dark:text-blue-400">{speechStats.wpm}</strong> từ/phút
            </span>
            <span className="text-slate-600 dark:text-slate-300">
              Từ thừa:{' '}
              <strong
                className={
                  speechStats.fillerCount > 3
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }
              >
                {speechStats.fillerCount}
              </strong>
            </span>
          </div>
        </div>

        {/* Live Audio Waveform Visualizer */}
        <div className="h-14 rounded-xl bg-slate-950 border border-slate-800 px-4 flex items-center justify-center gap-1.5 overflow-hidden">
          {audioLevels.map((lvl, idx) => (
            <div
              key={idx}
              className={`w-1.5 sm:w-2 rounded-full transition-all duration-100 ${
                listening
                  ? 'bg-gradient-to-t from-blue-600 via-sky-400 to-emerald-400'
                  : 'bg-slate-700'
              }`}
              style={{ height: `${listening ? lvl : 16}%` }}
            />
          ))}
        </div>

        {micNote && (
          <div className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 rounded-xl px-3.5 py-2">
            {micNote}
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label className="font-semibold text-slate-800 dark:text-slate-200">
              Bản gỡ băng trực tiếp (có thể gõ bổ sung hoặc chỉnh sửa trước khi chấm)
            </label>
            <span className="text-[11px] font-mono text-slate-500">
              {speechStats.words} từ
            </span>
          </div>
          <textarea
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            rows={5}
            placeholder={
              language === 'en-US'
                ? 'Press record and speak naturally using STAR (Situation - Task - Action - Result), or type your response here...'
                : 'Nhấn Bắt đầu ghi âm và nói tự nhiên theo khung STAR (Bối cảnh - Nhiệm vụ - Hành động - Kết quả định lượng), hoặc nhập câu trả lời tại đây...'
            }
            className="w-full px-3.5 py-3 text-sm bg-slate-50 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600 leading-relaxed"
          />
        </div>

        {evalError && (
          <div className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl px-3.5 py-2.5">
            {evalError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            {userProfile
              ? 'Điểm Voice AI sẽ tự động lưu vào Hồ sơ Chứng thực Kỹ năng.'
              : 'Đăng nhập để lưu điểm Voice AI vào Hồ sơ ứng viên.'}
          </span>
          <div className="flex items-center gap-2">
            {!userProfile && (
              <button
                type="button"
                onClick={onRequireAuth}
                className="px-3.5 py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-200 hover:border-blue-600 cursor-pointer"
              >
                Đăng nhập lưu điểm
              </button>
            )}
            <button
              type="button"
              onClick={handleEvaluate}
              disabled={evaluating || transcript.trim().length < 20}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#090E1A] dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 text-white text-xs sm:text-sm font-bold disabled:opacity-50 transition-colors cursor-pointer"
            >
              {evaluating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  AI đang phân tích giọng & STAR...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  Chấm điểm Voice Interview AI
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* AI Evaluation Report */}
      {result && (
        <div className="bg-white dark:bg-[#0D1424] border border-blue-200 dark:border-blue-900/60 rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-700 text-white flex items-center justify-center font-mono text-xl font-extrabold">
                {result.overallScore}
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-600 dark:text-amber-400">
                  <Award className="w-3.5 h-3.5" />
                  {result.levelBadge}
                </div>
                <h3 className="text-sm sm:text-base font-bold text-slate-950 dark:text-white">
                  Báo cáo Phân tích Phỏng vấn Giọng nói AI
                </h3>
              </div>
            </div>
            {savedToProfile && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-3 py-1.5 rounded-xl">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Đã lưu vào Hồ sơ xác thực
              </span>
            )}
          </div>

          {/* 3 Sub-Scores */}
          <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-blue-600" />
                Độ tự tin
              </div>
              <div className="text-lg sm:text-xl font-extrabold font-mono text-slate-950 dark:text-white mt-0.5">
                {result.confidenceScore}/100
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <Mic className="w-3.5 h-3.5 text-emerald-600" />
                Nhịp nói & Rõ ràng
              </div>
              <div className="text-lg sm:text-xl font-extrabold font-mono text-emerald-700 dark:text-emerald-400 mt-0.5">
                {result.paceClarityScore}/100
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800">
              <div className="text-[11px] text-slate-500 flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5 text-amber-500" />
                Cấu trúc STAR
              </div>
              <div className="text-lg sm:text-xl font-extrabold font-mono text-blue-700 dark:text-blue-400 mt-0.5">
                {result.contentScore}/100
              </div>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            {result.summaryFeedback}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/50 space-y-1.5">
              <div className="font-bold text-emerald-800 dark:text-emerald-300">Điểm làm tốt</div>
              <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                {result.strengths.map((s: string, i: number) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="p-3.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/50 space-y-1.5">
              <div className="font-bold text-amber-800 dark:text-amber-300">Cần cải thiện ngay</div>
              <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                {result.improvements.map((s: string, i: number) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50/70 dark:bg-blue-950/25 border border-blue-200/70 dark:border-blue-900/50 space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-800 dark:text-blue-300">
              <BadgeDollarSign className="w-4 h-4" />
              Mẹo chốt Offer & Đàm phán lương
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {result.salaryNegotiationTip}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-800 space-y-1">
            <div className="text-xs font-bold text-slate-900 dark:text-white">
              Câu trả lời mẫu nâng cấp (STAR chuẩn Senior)
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {result.sampleBetterAnswer}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
