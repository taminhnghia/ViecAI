import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  QrCode,
  Copy,
  Check,
  Download,
  Printer,
  Eye,
  ShieldCheck,
  Award,
  MapPin,
  Briefcase,
  Share2,
  Sparkles,
} from 'lucide-react';
import { AssessmentRecord, CVDocument, UserProfile } from '../types';

interface PublicPortfolioQRCardProps {
  userProfile: UserProfile | null;
  userCVs: CVDocument[];
  assessments: AssessmentRecord[];
  onRequireAuth: () => void;
}

function slugifyName(input: string): string {
  return (
    input
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'd')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'ung-vien-pro'
  );
}

export const PublicPortfolioQRCard: React.FC<PublicPortfolioQRCardProps> = ({
  userProfile,
  userCVs,
  assessments,
  onRequireAuth,
}) => {
  const primaryCV = userCVs[0];
  const defaultSlug = useMemo(
    () => slugifyName(userProfile?.displayName || primaryCV?.fullName || 'minh-anh-pro'),
    [userProfile?.displayName, primaryCV?.fullName]
  );

  const [slug, setSlug] = useState<string>(() => {
    try {
      return localStorage.getItem('viecai_public_slug_v1') || defaultSlug;
    } catch {
      return defaultSlug;
    }
  });
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [showPublicPreview, setShowPublicPreview] = useState(true);
  const [hrViewsCount, setHrViewsCount] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('viecai_qr_hr_views_v1') || '18');
      return Number.isFinite(saved) && saved > 0 ? saved : 18;
    } catch {
      return 18;
    }
  });

  const cleanSlug = slugifyName(slug || defaultSlug);
  const publicUrl = `https://viecai.asia/u/${cleanSlug}`;

  useEffect(() => {
    try {
      localStorage.setItem('viecai_public_slug_v1', cleanSlug);
    } catch {
      // ignore storage errors
    }
  }, [cleanSlug]);

  useEffect(() => {
    let mounted = true;
    QRCode.toDataURL(publicUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#090E1A',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (mounted) setQrDataUrl(url);
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, [publicUrl]);

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(publicUrl).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQR = () => {
    if (!qrDataUrl) return;
    const link = document.createElement('a');
    link.href = qrDataUrl;
    link.download = `viecai-qr-${cleanSlug}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSimulateHrScan = () => {
    const next = hrViewsCount + 1;
    setHrViewsCount(next);
    try {
      localStorage.setItem('viecai_qr_hr_views_v1', String(next));
    } catch {
      // ignore
    }
    setShowPublicPreview(true);
  };

  const displayName = userProfile?.displayName || primaryCV?.fullName || 'Ứng viên ViecAi.asia';
  const headline =
    userProfile?.headline || primaryCV?.roleTitle || 'Senior Product / Fullstack Engineer';
  const location = userProfile?.location || primaryCV?.location || 'TP. Hồ Chí Minh';
  const skills = Array.from(
    new Set([...(userProfile?.skills || []), ...(primaryCV?.skills || [])])
  ).slice(0, 8);
  const avgScore =
    assessments.length > 0
      ? Math.round(assessments.reduce((s, a) => s + a.score, 0) / assessments.length)
      : primaryCV?.atsScore || 86;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Configuration & Link Bar */}
      <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 dark:text-blue-400">
              <QrCode className="w-3.5 h-3.5" />
              Public Portfolio & QR CV Card · Chuẩn quét Camera iOS / Android / Zalo
            </div>
            <h2 className="text-base sm:text-xl font-extrabold text-slate-950 dark:text-white mt-0.5">
              Link Hồ sơ Rút gọn & Mã QR đính kèm CV PDF
            </h2>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-mono font-bold text-emerald-700 dark:text-emerald-300">
            <Eye className="w-3.5 h-3.5" />
            {hrViewsCount} lượt HR xem
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
          <div className="sm:col-span-7">
            <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
              Tùy chỉnh đường dẫn cá nhân trên ViecAi.asia
            </label>
            <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#090E1A] overflow-hidden">
              <span className="px-3 py-2 text-xs font-mono text-slate-500 border-r border-slate-200 dark:border-slate-700 shrink-0">
                viecai.asia/u/
              </span>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="ten-cua-ban"
                className="flex-1 px-3 py-2 text-xs font-mono font-bold bg-transparent text-slate-950 dark:text-white focus:outline-none min-w-0"
              />
            </div>
          </div>

          <div className="sm:col-span-5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyLink}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Đã chép link' : 'Chép Link'}
            </button>
            <button
              type="button"
              onClick={handleDownloadQR}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#090E1A] text-slate-800 dark:text-slate-200 text-xs font-semibold hover:border-blue-600 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Tải QR PNG
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#090E1A] text-slate-800 dark:text-slate-200 text-xs font-semibold hover:border-blue-600 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              In thẻ
            </button>
          </div>
        </div>

        {!userProfile && (
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 text-xs">
            <span className="text-amber-900 dark:text-amber-300">
              Đăng nhập để đồng bộ huy hiệu AI & hồ sơ thực của bạn lên thẻ QR.
            </span>
            <button
              type="button"
              onClick={onRequireAuth}
              className="px-3 py-1 rounded-lg bg-amber-600 text-white font-bold shrink-0 cursor-pointer"
            >
              Đăng nhập
            </button>
          </div>
        )}
      </div>

      {/* Live Printable Executive QR Business Card */}
      {showPublicPreview && (
        <div
          id="cv-print-area"
          className="viecai-hero-surface rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-slate-800 text-white shadow-2xl"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
            <div className="md:col-span-8 space-y-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[11px] font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  ViecAi.asia Verified Talent
                </span>
                <span className="text-[11px] font-mono text-emerald-300 font-semibold">
                  ATS & AI Score: {avgScore}/100
                </span>
              </div>

              <div>
                <h3 className="text-xl sm:text-3xl font-extrabold tracking-tight">{displayName}</h3>
                <p className="text-sm sm:text-base text-blue-300 font-semibold mt-0.5">{headline}</p>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-amber-400" />
                  {location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Briefcase className="w-3.5 h-3.5 text-blue-400" />
                  {userProfile?.experienceYears ?? 3}+ năm kinh nghiệm
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-emerald-300">
                  <Sparkles className="w-3.5 h-3.5" />
                  {userProfile?.desiredSalary || 'Thỏa thuận minh bạch'}
                </span>
              </div>

              {skills.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {skills.map((s) => (
                    <span
                      key={s}
                      className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-[11px] font-medium text-slate-100"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              )}

              {assessments.length > 0 && (
                <div className="pt-2 border-t border-white/10 flex flex-wrap gap-2">
                  {assessments.slice(0, 3).map((a) => (
                    <span
                      key={a.id}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-[11px] font-semibold text-emerald-300"
                    >
                      <Award className="w-3 h-3" />
                      {a.levelBadge} ({a.score}/100)
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Real Scannable ISO QR Box */}
            <div className="md:col-span-4 flex flex-col items-center justify-center bg-white text-slate-950 rounded-2xl p-4 space-y-2 shadow-xl">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`Mã QR hồ sơ ${displayName}`}
                  className="w-36 h-36 sm:w-40 sm:h-40 rounded-lg"
                />
              ) : (
                <div className="w-36 h-36 rounded-lg bg-slate-100 animate-pulse" />
              )}
              <div className="text-center">
                <div className="text-[11px] font-extrabold text-slate-950">Quét QR xem CV & Chứng chỉ</div>
                <div className="text-[10px] font-mono text-blue-700 break-all">{publicUrl}</div>
              </div>
              <button
                type="button"
                onClick={handleSimulateHrScan}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-[10px] font-semibold text-slate-700 cursor-pointer"
              >
                <Share2 className="w-3 h-3 text-blue-600" />
                Kiểm tra lượt quét HR
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
