import React, { useMemo, useState } from 'react';
import {
  X,
  Sparkles,
  Loader2,
  Copy,
  Check,
  Download,
  Star,
  Scale,
  FileCheck2,
  MessageSquare,
  CalendarClock,
  Send,
  Trash2,
  ClipboardCheck,
  CheckCircle2,
} from 'lucide-react';
import { ApplicationRecord } from '../types';
import { generateOfferLetterWithAI, OfferLetterResult } from '../services/aiService';

export interface ScorecardNote {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface CandidateScorecard {
  technical: number;
  problemSolving: number;
  communication: number;
  cultureFit: number;
  verdict: 'strong_hire' | 'hire' | 'hold' | 'no_hire';
  notes: ScorecardNote[];
  updatedAt: string;
}

export function getAverageScorecard(sc?: CandidateScorecard): number | null {
  if (!sc) return null;
  const avg = (sc.technical + sc.problemSolving + sc.communication + sc.cultureFit) / 4;
  return Math.round(avg * 10) / 10;
}

function estimateQuickNetM(grossM: number): number {
  const gross = grossM * 1_000_000;
  const bhxh = Math.min(gross, 46_800_000) * 0.095 + Math.min(gross, 99_200_000) * 0.01;
  const beforeTax = Math.max(0, gross - bhxh);
  const taxable = Math.max(0, beforeTax - 11_000_000);
  const brackets: [number, number][] = [
    [5_000_000, 0.05],
    [10_000_000, 0.1],
    [18_000_000, 0.15],
    [32_000_000, 0.2],
    [52_000_000, 0.25],
    [80_000_000, 0.3],
    [Infinity, 0.35],
  ];
  let pit = 0;
  let prev = 0;
  for (const [cap, rate] of brackets) {
    if (taxable <= prev) break;
    pit += (Math.min(taxable, cap) - prev) * rate;
    prev = cap;
  }
  return Math.round(((beforeTax - pit) / 1_000_000) * 10) / 10;
}

/* ============================================================================
 * 1. AI FORMAL OFFER LETTER GENERATOR MODAL
 * ========================================================================== */
interface OfferLetterModalProps {
  application: ApplicationRecord | null;
  defaultCompanyName: string;
  onClose: () => void;
  onMarkOffered?: (app: ApplicationRecord) => Promise<void>;
}

export const OfferLetterModal: React.FC<OfferLetterModalProps> = ({
  application,
  defaultCompanyName,
  onClose,
  onMarkOffered,
}) => {
  const [candidateName, setCandidateName] = useState(application?.candidateName || 'Nguyễn Minh Khôi');
  const [jobTitle, setJobTitle] = useState(application?.jobTitle || 'Senior Fullstack Engineer');
  const [companyName, setCompanyName] = useState(application?.companyName || defaultCompanyName);
  const [grossSalaryM, setGrossSalaryM] = useState(42);
  const [probationDays, setProbationDays] = useState(60);
  const [probationSalaryPct, setProbationSalaryPct] = useState(85);
  const [startDate, setStartDate] = useState('01/02/2027');
  const [workLocation, setWorkLocation] = useState('TP. Hồ Chí Minh (Hybrid 3 ngày/tuần)');
  const [benefitsSummary, setBenefitsSummary] = useState(
    'Đóng BHXH full lương, Lương tháng 13, Thưởng hiệu suất KPI 1-3 tháng, Bảo hiểm sức khỏe PVI, MacBook Pro.'
  );
  const [responseDeadline, setResponseDeadline] = useState('Trong vòng 03 ngày làm việc');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OfferLetterResult | null>(null);
  const [editableLetter, setEditableLetter] = useState('');
  const [copied, setCopied] = useState(false);
  const [markingOffered, setMarkingOffered] = useState(false);
  const [markedDone, setMarkedDone] = useState(false);

  const netEstimateM = useMemo(() => estimateQuickNetM(grossSalaryM), [grossSalaryM]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await generateOfferLetterWithAI({
        candidateName,
        jobTitle,
        companyName,
        grossSalaryM,
        netEstimateM,
        probationDays,
        probationSalaryPct,
        startDate,
        workLocation,
        benefitsSummary,
        responseDeadline,
      });
      setResult(res);
      setEditableLetter(
        res.fullText ||
          `${res.subject}\n\n${res.greeting}\n\n${(res.bodyParagraphs || []).join('\n\n')}\n\n${(res.compensationSummary || []).map((s) => `- ${s}`).join('\n')}\n\n${res.closingNote}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tạo thư mời nhận việc bằng AI.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadWordDoc = () => {
    if (!editableLetter.trim()) return;
    const escapedHtml = editableLetter
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br/>');
    const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Offer Letter - ${candidateName}</title><style>body{font-family:Arial,sans-serif;line-height:1.6;color:#0f172a;max-width:740px;margin:40px auto;padding:0 24px}h1{color:#1d4ed8;font-size:20px;border-bottom:2px solid #1d4ed8;padding-bottom:8px}</style></head><body><h1>THƯ MỜI NHẬN VIỆC — ${companyName}</h1><p>${escapedHtml}</p><hr/><p style="font-size:12px;color:#64748b">Tạo bởi Cổng Nhà tuyển dụng ViecAi.asia</p></body></html>`;
    const blob = new Blob(['\uFEFF', html], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Thu-Moi-Nhan-Viec-${candidateName.replace(/\s+/g, '-')}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <FileCheck2 className="w-4 h-4" />
              Trình tạo Thư mời nhận việc (Offer Letter AI · Chuẩn BLLĐ 2019)
            </div>
            <h3 className="text-lg font-bold text-slate-950 dark:text-white mt-0.5">
              Soạn Offer chuyên nghiệp & Xuất file gửi ứng viên
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={handleGenerate} className="lg:col-span-5 space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Tên ứng viên *</label>
              <input
                type="text"
                required
                value={candidateName}
                onChange={(e) => setCandidateName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Chức danh *</label>
              <input
                type="text"
                required
                value={jobTitle}
                onChange={(e) => setJobTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Doanh nghiệp *</label>
              <input
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Lương Gross (Tr) · Net ≈{' '}
                  <span className="font-mono text-emerald-700 dark:text-emerald-400">{netEstimateM}Tr</span>
                </label>
                <input
                  type="number"
                  min={5}
                  value={grossSalaryM}
                  onChange={(e) => setGrossSalaryM(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Ngày nhận việc</label>
                <input
                  type="text"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Thử việc (ngày)</label>
                <select
                  value={probationDays}
                  onChange={(e) => setProbationDays(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                >
                  <option value={60}>60 ngày</option>
                  <option value={30}>30 ngày</option>
                  <option value={0}>Không thử việc</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">% Lương thử việc</label>
                <select
                  value={probationSalaryPct}
                  onChange={(e) => setProbationSalaryPct(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                >
                  <option value={85}>85% (Chuẩn BLLĐ)</option>
                  <option value={100}>100% Lương chính thức</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Địa điểm & Hạn phản hồi</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={workLocation}
                  onChange={(e) => setWorkLocation(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                />
                <input
                  type="text"
                  value={responseDeadline}
                  onChange={(e) => setResponseDeadline(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Phúc lợi & Thưởng</label>
              <textarea
                rows={2}
                value={benefitsSummary}
                onChange={(e) => setBenefitsSummary(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-xl disabled:opacity-60 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {loading ? 'AI đang soạn Thư Offer...' : 'Tạo Thư mời nhận việc bằng AI'}
            </button>
          </form>

          <div className="lg:col-span-7 flex flex-col space-y-3">
            {error && (
              <p className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl p-3">
                {error}
              </p>
            )}

            {result ? (
              <>
                <div className="p-3 bg-blue-50/70 dark:bg-blue-950/35 border border-blue-200 dark:border-blue-800 rounded-xl text-xs">
                  <span className="font-bold text-blue-900 dark:text-blue-300">Tiêu đề Email: </span>
                  <span className="text-slate-800 dark:text-slate-200">{result.subject}</span>
                </div>
                <textarea
                  rows={14}
                  value={editableLetter}
                  onChange={(e) => setEditableLetter(e.target.value)}
                  className="flex-1 w-full p-4 text-xs leading-relaxed bg-slate-50 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl font-sans"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(`${result.subject}\n\n${editableLetter}`).catch(() => {});
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 2200);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl hover:border-blue-600 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Đã sao chép' : 'Sao chép thư'}
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadWordDoc}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#090E1A] dark:bg-slate-800 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Tải file .DOC (Word / In PDF)
                  </button>
                  {application && onMarkOffered && application.status !== 'offered' && (
                    <button
                      type="button"
                      disabled={markingOffered || markedDone}
                      onClick={async () => {
                        setMarkingOffered(true);
                        try {
                          await onMarkOffered(application);
                          setMarkedDone(true);
                        } finally {
                          setMarkingOffered(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl disabled:opacity-60 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {markedDone ? 'Đã chuyển sang Đã gửi Offer' : 'Cập nhật ATS → Đã gửi Offer'}
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="flex-1 min-h-[320px] rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-[#090E1A]/60 flex flex-col items-center justify-center p-8 text-center space-y-2">
                <FileCheck2 className="w-8 h-8 text-slate-400" />
                <div className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  Bản xem trước Thư mời nhận việc sẽ hiển thị tại đây
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
                  Điền mức lương Gross, thời gian thử việc & phúc lợi bên trái rồi nhấn &ldquo;Tạo Thư mời nhận việc bằng AI&rdquo;.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. CANDIDATE SIDE-BY-SIDE COMPARISON MATRIX MODAL (2-3 CANDIDATES)
 * ========================================================================== */
interface CandidateCompareModalProps {
  applications: ApplicationRecord[];
  scorecards: Record<string, CandidateScorecard>;
  statusLabels: Record<ApplicationRecord['status'], string>;
  onClose: () => void;
  onSchedule: (app: ApplicationRecord) => void;
  onOffer: (app: ApplicationRecord) => void;
  onChat: (app: ApplicationRecord) => void;
}

export const CandidateCompareModal: React.FC<CandidateCompareModalProps> = ({
  applications,
  scorecards,
  statusLabels,
  onClose,
  onSchedule,
  onOffer,
  onChat,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-5xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400">
              <Scale className="w-4 h-4" />
              Ma trận So sánh Ứng viên ATS ({applications.length} hồ sơ)
            </div>
            <h3 className="text-lg font-bold text-slate-950 dark:text-white mt-0.5">
              Đặt cạnh nhau để trình Hiring Manager quyết định nhanh
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800">
                <th className="py-3 pr-4 font-bold text-slate-500 dark:text-slate-400 w-40">Tiêu chí</th>
                {applications.map((app) => (
                  <th key={app.id} className="py-3 px-3 align-top">
                    <div className="text-sm font-bold text-slate-950 dark:text-white">{app.candidateName}</div>
                    <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400">{app.jobTitle}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-600 dark:text-slate-300">Điểm AI Match</td>
                {applications.map((app) => (
                  <td key={app.id} className="py-3 px-3 font-mono tabular-nums text-base font-extrabold text-emerald-700 dark:text-emerald-400">
                    {app.aiMatchScore}%
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-600 dark:text-slate-300">Phiếu chấm điểm PV</td>
                {applications.map((app) => {
                  const avg = getAverageScorecard(scorecards[app.id]);
                  return (
                    <td key={app.id} className="py-3 px-3 font-mono tabular-nums font-bold text-amber-600 dark:text-amber-400">
                      {avg ? `${avg}/5 ★` : <span className="font-sans font-normal text-slate-400">Chưa chấm</span>}
                    </td>
                  );
                })}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-600 dark:text-slate-300">Trạng thái ATS</td>
                {applications.map((app) => (
                  <td key={app.id} className="py-3 px-3 font-semibold text-slate-900 dark:text-white">
                    {statusLabels[app.status]}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-600 dark:text-slate-300">Kỹ năng cốt lõi</td>
                {applications.map((app) => (
                  <td key={app.id} className="py-3 px-3 text-slate-700 dark:text-slate-300 leading-relaxed">
                    {(app.candidateSkills || []).join(' · ') || '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-600 dark:text-slate-300">AI đánh giá nổi bật</td>
                {applications.map((app) => (
                  <td key={app.id} className="py-3 px-3 text-slate-700 dark:text-slate-300 leading-relaxed">
                    {(app.aiMatchReasons || []).join(' • ') || '—'}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-slate-600 dark:text-slate-300">Thao tác nhanh</td>
                {applications.map((app) => (
                  <td key={app.id} className="py-3 px-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onSchedule(app);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 font-semibold rounded-lg cursor-pointer"
                      >
                        <CalendarClock className="w-3 h-3" />
                        Hẹn PV
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOffer(app);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-blue-700 text-white font-semibold rounded-lg cursor-pointer"
                      >
                        <FileCheck2 className="w-3 h-3" />
                        Offer AI
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onChat(app);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-slate-900 dark:bg-slate-800 text-white font-semibold rounded-lg cursor-pointer"
                      >
                        <MessageSquare className="w-3 h-3" />
                        Chat
                      </button>
                    </div>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. INTERVIEW SCORECARD & INTERNAL TEAM NOTES MODAL
 * ========================================================================== */
interface InterviewScorecardModalProps {
  application: ApplicationRecord;
  initialData?: CandidateScorecard;
  defaultAuthor: string;
  onSave: (appId: string, data: CandidateScorecard) => void;
  onClose: () => void;
}

export const InterviewScorecardModal: React.FC<InterviewScorecardModalProps> = ({
  application,
  initialData,
  defaultAuthor,
  onSave,
  onClose,
}) => {
  const [technical, setTechnical] = useState(initialData?.technical ?? 4);
  const [problemSolving, setProblemSolving] = useState(initialData?.problemSolving ?? 4);
  const [communication, setCommunication] = useState(initialData?.communication ?? 4);
  const [cultureFit, setCultureFit] = useState(initialData?.cultureFit ?? 4);
  const [verdict, setVerdict] = useState<CandidateScorecard['verdict']>(initialData?.verdict ?? 'hire');
  const [notes, setNotes] = useState<ScorecardNote[]>(initialData?.notes ?? []);
  const [author, setAuthor] = useState(defaultAuthor || 'HR / Tech Lead');
  const [noteInput, setNoteInput] = useState('');

  const avg = Math.round(((technical + problemSolving + communication + cultureFit) / 4) * 10) / 10;

  const handleAddNote = () => {
    if (!noteInput.trim()) return;
    const item: ScorecardNote = {
      id: `note_${Date.now()}`,
      author: author.trim() || 'HR',
      text: noteInput.trim(),
      createdAt: new Date().toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' }),
    };
    setNotes((prev) => [item, ...prev]);
    setNoteInput('');
  };

  const handlePersist = () => {
    onSave(application.id, {
      technical,
      problemSolving,
      communication,
      cultureFit,
      verdict,
      notes,
      updatedAt: new Date().toISOString(),
    });
    onClose();
  };

  const criteria = [
    { label: 'Chuyên môn & Kỹ thuật', val: technical, set: setTechnical },
    { label: 'Tư duy giải quyết vấn đề', val: problemSolving, set: setProblemSolving },
    { label: 'Giao tiếp & Phối hợp đội nhóm', val: communication, set: setCommunication },
    { label: 'Phù hợp Văn hóa & Động lực', val: cultureFit, set: setCultureFit },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-400">
              <ClipboardCheck className="w-4 h-4" />
              Phiếu Chấm điểm Phỏng vấn (Scorecard) & Ghi chú Nội bộ
            </div>
            <h3 className="text-lg font-bold text-slate-950 dark:text-white mt-0.5">
              {application.candidateName} · {application.jobTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 4-Criteria Star Rubric */}
        <div className="space-y-3">
          {criteria.map((c) => (
            <div
              key={c.label}
              className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800"
            >
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{c.label}</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => c.set(star)}
                    className="p-1 cursor-pointer"
                    aria-label={`${c.label}: ${star} sao`}
                  >
                    <Star
                      className={`w-4 h-4 ${
                        star <= c.val
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300 dark:text-slate-700'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-1.5 font-mono tabular-nums text-xs font-bold text-slate-700 dark:text-slate-300">
                  {c.val}/5
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Verdict */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200/80 dark:border-blue-800/70">
          <div>
            <div className="text-xs text-slate-500 dark:text-slate-400">Điểm trung bình Hội đồng</div>
            <div className="text-2xl font-extrabold font-mono tabular-nums text-blue-700 dark:text-blue-400">
              {avg}/5.0 ★
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs">
            {(
              [
                ['strong_hire', 'Strong Hire'],
                ['hire', 'Hire'],
                ['hold', 'Cân nhắc'],
                ['no_hire', 'No Hire'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setVerdict(id)}
                className={`px-3 py-1.5 rounded-lg font-semibold border cursor-pointer ${
                  verdict === id
                    ? 'bg-[#090E1A] dark:bg-blue-600 text-white border-[#090E1A] dark:border-blue-600'
                    : 'bg-white dark:bg-[#090E1A] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Internal Hiring Team Notes */}
        <div className="space-y-3 border-t border-slate-100 dark:border-slate-800 pt-4">
          <div className="text-xs font-bold text-slate-900 dark:text-white">
            Ghi chú nội bộ HR & Hiring Manager (ứng viên không nhìn thấy)
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Tên người đánh giá"
              className="sm:w-44 px-3 py-2 text-xs bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
            />
            <input
              type="text"
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="VD: Trả lời tốt System Design, kỳ vọng lương 45Tr Gross..."
              className="flex-1 px-3 py-2 text-xs bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
            />
            <button
              type="button"
              onClick={handleAddNote}
              className="px-3.5 py-2 bg-slate-900 dark:bg-slate-700 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              + Thêm ghi chú
            </button>
          </div>

          {notes.length > 0 && (
            <div className="space-y-2 max-h-40 overflow-y-auto">
              {notes.map((n) => (
                <div
                  key={n.id}
                  className="p-3 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800 text-xs flex items-start justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">
                      {n.author}{' '}
                      <span className="font-normal font-mono text-[10px] text-slate-400">· {n.createdAt}</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 mt-0.5">{n.text}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setNotes((prev) => prev.filter((x) => x.id !== n.id))}
                    className="text-slate-400 hover:text-red-600 cursor-pointer"
                    aria-label="Xóa ghi chú"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handlePersist}
            className="px-5 py-2 bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-xl cursor-pointer"
          >
            Lưu Phiếu Đánh giá
          </button>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. HR QUICK MESSAGE TEMPLATES MODAL
 * ========================================================================== */
interface QuickTemplatesModalProps {
  application: ApplicationRecord;
  onClose: () => void;
  onOpenChat: (app: ApplicationRecord) => void;
}

export const QuickTemplatesModal: React.FC<QuickTemplatesModalProps> = ({
  application,
  onClose,
  onOpenChat,
}) => {
  const templates = useMemo(
    () => [
      {
        id: 'invite',
        label: 'Mời phỏng vấn vòng 1',
        body: `Chào ${application.candidateName},\n\nCảm ơn bạn đã ứng tuyển vị trí ${application.jobTitle} tại ${application.companyName} qua ViecAi.asia. Bộ phận Tuyển dụng rất ấn tượng với hồ sơ của bạn và trân trọng mời bạn tham gia buổi trao đổi trực tuyến (45 phút) với Hiring Manager.\n\nBạn vui lòng chia sẻ 2 khung giờ thuận tiện nhất trong tuần này nhé!`,
      },
      {
        id: 'salary_check',
        label: 'Hỏi lịch rảnh & kỳ vọng lương',
        body: `Chào ${application.candidateName},\n\nMình là HR tại ${application.companyName}. Để chuẩn bị tốt nhất trước buổi phỏng vấn vị trí ${application.jobTitle}, bạn có thể chia sẻ thêm:\n1. Thời gian sớm nhất bạn có thể nhận việc (Notice period).\n2. Mức lương Gross/Net kỳ vọng của bạn.\n\nCảm ơn bạn rất nhiều!`,
      },
      {
        id: 'pass_tech',
        label: 'Chúc mừng qua vòng chuyên môn',
        body: `Chào ${application.candidateName},\n\nChúc mừng bạn đã vượt qua vòng phỏng vấn chuyên môn vị trí ${application.jobTitle} tại ${application.companyName}! Đội ngũ đánh giá rất cao tư duy và kinh nghiệm thực chiến của bạn.\n\nChúng tôi sẽ liên hệ gửi lịch trao đổi vòng Văn hóa & Offer trong vòng 24 giờ tới.`,
      },
      {
        id: 'polite_reject',
        label: 'Thư từ chối lịch sự (Giữ thương hiệu)',
        body: `Chào ${application.candidateName},\n\nCảm ơn bạn đã dành thời gian ứng tuyển và tìm hiểu về ${application.companyName} cho vị trí ${application.jobTitle}. Sau quá trình cân nhắc kỹ lưỡng, hiện tại hồ sơ của bạn chưa hoàn toàn khớp với ưu tiên tức thời của vị trí này.\n\nChúng tôi xin phép lưu hồ sơ của bạn vào Talent Pool ưu tiên và rất mong có cơ hội đồng hành ở các vị trí phù hợp sắp tới. Chúc bạn sớm tìm được bến đỗ ưng ý!`,
      },
    ],
    [application]
  );

  const [selectedId, setSelectedId] = useState(templates[0].id);
  const [draft, setDraft] = useState(templates[0].body);
  const [copied, setCopied] = useState(false);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl max-w-2xl w-full p-6 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400">
              <Send className="w-3.5 h-3.5" />
              Mẫu tin nhắn nhanh HR (Tự điền tên & vị trí)
            </div>
            <h3 className="text-base font-bold text-slate-950 dark:text-white mt-0.5">
              Gửi nhanh cho {application.candidateName} · {application.jobTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {templates.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setSelectedId(t.id);
                setDraft(t.body);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                selectedId === t.id
                  ? 'bg-[#090E1A] dark:bg-blue-600 text-white border-[#090E1A] dark:border-blue-600'
                  : 'bg-white dark:bg-[#090E1A] text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <textarea
          rows={7}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="w-full p-3.5 text-xs leading-relaxed bg-slate-50 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
        />

        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(draft).catch(() => {});
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-xl hover:border-blue-600 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Đã sao chép tin nhắn' : 'Sao chép tin nhắn'}
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(draft).catch(() => {});
              onClose();
              onOpenChat(application);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-xl cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Chép & Mở khung Chat ứng viên
          </button>
        </div>
      </div>
    </div>
  );
};
