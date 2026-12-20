import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import {
  MapPin,
  Navigation,
  Star,
  Gift,
  Copy,
  CheckCircle2,
  MessageSquare,
  Send,
  BarChart3,
  Clock,
  BookOpen,
  ThumbsUp,
} from 'lucide-react';
import {
  Company,
  CompanyReview,
  InterviewVaultEntry,
  Job,
  ReferralRecord,
  UserProfile,
} from '../types';
import {
  CITY_ORIGINS,
  VIETNAM_SALARY_SURVEY,
} from '../data/seedData';

export type EcosystemTab = 'map' | 'reviews' | 'vault' | 'referral';

interface EcosystemHubViewProps {
  userProfile: UserProfile | null;
  jobs: Job[];
  companies: Company[];
  reviews: CompanyReview[];
  interviewVault: InterviewVaultEntry[];
  referrals: ReferralRecord[];
  initialTab?: EcosystemTab;
  onRequireAuth: () => void;
  onStartChat: (job: Job) => Promise<void>;
  onGoToJobs: () => void;
  onOpenJobDetail?: (job: Job) => void;
  onSubmitReview: (payload: Omit<CompanyReview, 'id' | 'authorId' | 'createdAt'>) => Promise<void>;
  onSubmitInterviewVault: (
    payload: Omit<InterviewVaultEntry, 'id' | 'authorId' | 'createdAt'>
  ) => Promise<void>;
  onSubmitReferral: (payload: {
    job: Job;
    candidateName: string;
    candidateContact: string;
    note: string;
  }) => Promise<void>;
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export const EcosystemHubView: React.FC<EcosystemHubViewProps> = ({
  userProfile,
  jobs,
  companies,
  reviews,
  interviewVault,
  referrals,
  initialTab,
  onRequireAuth,
  onStartChat,
  onGoToJobs,
  onOpenJobDetail,
  onSubmitReview,
  onSubmitInterviewVault,
  onSubmitReferral,
}) => {
  const [tab, setTab] = useState<EcosystemTab>(initialTab || 'map');

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  // ==================== FREE OPENSTREETMAP (LEAFLET) STATE ====================
  const [city, setCity] = useState<'TP. Hồ Chí Minh' | 'Hà Nội' | 'Đà Nẵng'>('TP. Hồ Chí Minh');
  const [originIdx, setOriginIdx] = useState<number>(0);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const cityConfig = CITY_ORIGINS[city];
  const originPoint = cityConfig.districts[originIdx] || cityConfig.districts[0];

  const cityJobs = useMemo(() => {
    return jobs.filter(
      (j) => j.status === 'active' && j.lat && j.lng && j.location === city
    );
  }, [jobs, city]);

  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const selectedJob = useMemo(
    () => cityJobs.find((j) => j.id === selectedJobId) || cityJobs[0] || null,
    [cityJobs, selectedJobId]
  );

  // Initialize & update Leaflet free OpenStreetMap
  useEffect(() => {
    if (tab !== 'map' || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: cityConfig.center,
        zoom: cityConfig.zoom,
        scrollWheelZoom: false,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }).addTo(map);

      layerGroupRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;
    const layer = layerGroupRef.current;
    if (!map || !layer) return;

    map.setView(cityConfig.center, cityConfig.zoom);
    layer.clearLayers();

    // Draw user's starting district pin
    const homeIcon = L.divIcon({
      className: 'viecai-home-pin',
      html: `<div style="background:#0F172A;color:#FFFFFF;font-size:11px;font-weight:700;padding:4px 8px;border-radius:8px;border:2px solid #FFFFFF;box-shadow:0 4px 12px rgba(15,23,42,0.28);white-space:nowrap;">Điểm xuất phát</div>`,
      iconSize: [108, 28],
      iconAnchor: [54, 14],
    });
    L.marker([originPoint.lat, originPoint.lng], { icon: homeIcon })
      .addTo(layer)
      .bindPopup(`<strong>Điểm xuất phát:</strong><br/>${originPoint.name}`);

    // Draw job pins
    cityJobs.forEach((job) => {
      if (!job.lat || !job.lng) return;
      const isActive = selectedJob?.id === job.id;
      const bg = isActive ? '#1D4ED8' : '#FFFFFF';
      const fg = isActive ? '#FFFFFF' : '#090E1A';
      const border = isActive ? '#1E3A8A' : '#1D4ED8';

      const jobIcon = L.divIcon({
        className: 'viecai-job-pin',
        html: `<div style="background:${bg};color:${fg};font-size:11px;font-weight:700;padding:4px 9px;border-radius:8px;border:2px solid ${border};box-shadow:0 4px 12px rgba(9,14,26,0.22);white-space:nowrap;cursor:pointer;">${job.salaryMin}-${job.salaryMax} Tr</div>`,
        iconSize: [76, 28],
        iconAnchor: [38, 14],
      });

      const marker = L.marker([job.lat, job.lng], { icon: jobIcon }).addTo(layer);
      marker.on('click', () => setSelectedJobId(job.id));
      marker.bindPopup(
        `<div style="min-width:180px;"><strong>${job.title}</strong><br/><span style="color:#1D4ED8;font-weight:700;">${job.salaryLabel}</span><br/><small>${job.companyName} · ${job.district || job.location}</small></div>`
      );
    });

    // Draw commute polyline between origin and selected job
    if (selectedJob?.lat && selectedJob?.lng) {
      L.polyline(
        [
          [originPoint.lat, originPoint.lng],
          [selectedJob.lat, selectedJob.lng],
        ],
        {
          color: '#1D4ED8',
          weight: 3,
          dashArray: '6, 8',
          opacity: 0.85,
        }
      ).addTo(layer);
    }

    const timer = window.setTimeout(() => map.invalidateSize(), 120);
    return () => window.clearTimeout(timer);
  }, [tab, cityConfig, originPoint, cityJobs, selectedJob]);

  // Cleanup map when switching away from map tab or unmounting
  useEffect(() => {
    if (tab !== 'map' && mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
      layerGroupRef.current = null;
    }
  }, [tab]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const commuteMetrics = useMemo(() => {
    if (!selectedJob?.lat || !selectedJob?.lng) return null;
    const roadKm = haversineKm(originPoint.lat, originPoint.lng, selectedJob.lat, selectedJob.lng) * 1.28;
    const motorbikeMins = Math.max(8, Math.round((roadKm / 24) * 60));
    const carMins = Math.max(12, Math.round((roadKm / 18) * 60));
    return { km: roadKm.toFixed(1), motorbikeMins, carMins };
  }, [originPoint, selectedJob]);

  // ==================== REVIEWS FORM STATE ====================
  const [reviewCompanyId, setReviewCompanyId] = useState(companies[0]?.id || '');
  const [reviewRole, setReviewRole] = useState('');
  const [reviewTenure, setReviewTenure] = useState('1 - 2 năm kinh nghiệm tại công ty');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewPros, setReviewPros] = useState('');
  const [reviewCons, setReviewCons] = useState('');
  const [reviewRecommend, setReviewRecommend] = useState(true);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) {
      onRequireAuth();
      return;
    }
    const comp = companies.find((c) => c.id === reviewCompanyId) || companies[0];
    if (!comp || !reviewRole.trim() || !reviewPros.trim()) return;
    setSubmittingReview(true);
    setReviewSuccess(null);
    try {
      await onSubmitReview({
        companyId: comp.id,
        companyName: comp.name,
        roleTitle: reviewRole.trim().slice(0, 120),
        tenure: reviewTenure.slice(0, 80),
        rating: reviewRating,
        salaryRating: reviewRating,
        cultureRating: reviewRating,
        pros: reviewPros.trim().slice(0, 1000),
        cons: reviewCons.trim().slice(0, 1000) || 'Không có góp ý lớn.',
        recommend: reviewRecommend,
      });
      setReviewRole('');
      setReviewPros('');
      setReviewCons('');
      setReviewSuccess('Đã đăng đánh giá ẩn danh thành công. Cảm ơn bạn đã góp phần minh bạch hóa thị trường!');
    } finally {
      setSubmittingReview(false);
    }
  };

  // ==================== INTERVIEW VAULT STATE ====================
  const [vaultCompanyFilter, setVaultCompanyFilter] = useState<string>('all');
  const [vaultRoundFilter, setVaultRoundFilter] = useState<string>('all');
  const [upvotedVaultIds, setUpvotedVaultIds] = useState<Record<string, boolean>>({});
  const [vaultCompanyId, setVaultCompanyId] = useState(companies[0]?.id || '');
  const [vaultRole, setVaultRole] = useState('');
  const [vaultRound, setVaultRound] = useState<InterviewVaultEntry['roundType']>('Technical');
  const [vaultDifficulty, setVaultDifficulty] = useState<InterviewVaultEntry['difficulty']>('Trung bình');
  const [vaultOutcome, setVaultOutcome] = useState<InterviewVaultEntry['outcome']>('Nhận Offer');
  const [vaultQuestionsText, setVaultQuestionsText] = useState('');
  const [vaultTips, setVaultTips] = useState('');
  const [submittingVault, setSubmittingVault] = useState(false);
  const [vaultSuccess, setVaultSuccess] = useState<string | null>(null);

  const filteredVault = useMemo(() => {
    return interviewVault.filter((entry) => {
      if (vaultCompanyFilter !== 'all' && entry.companyId !== vaultCompanyFilter) return false;
      if (vaultRoundFilter !== 'all' && entry.roundType !== vaultRoundFilter) return false;
      return true;
    });
  }, [interviewVault, vaultCompanyFilter, vaultRoundFilter]);

  const handleVaultSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) {
      onRequireAuth();
      return;
    }
    const comp = companies.find((c) => c.id === vaultCompanyId) || companies[0];
    if (!comp || !vaultRole.trim() || !vaultQuestionsText.trim()) return;
    setSubmittingVault(true);
    setVaultSuccess(null);
    try {
      await onSubmitInterviewVault({
        companyId: comp.id,
        companyName: comp.name,
        roleTitle: vaultRole.trim().slice(0, 120),
        roundType: vaultRound,
        difficulty: vaultDifficulty,
        outcome: vaultOutcome,
        questionText: vaultQuestionsText.trim().slice(0, 1500),
        insiderTip: vaultTips.trim().slice(0, 1000) || 'Ôn kỹ nền tảng thực chiến và chuẩn bị câu chuyện STAR.',
        helpfulCount: 1,
      });
      setVaultRole('');
      setVaultQuestionsText('');
      setVaultTips('');
      setVaultSuccess('Đã chia sẻ đề phỏng vấn vào Kho cộng đồng ViecAi.asia. Cảm ơn bạn!');
    } finally {
      setSubmittingVault(false);
    }
  };

  // ==================== REFERRAL BOUNTY STATE ====================
  const bountyJobs = useMemo(
    () =>
      jobs
        .filter((j) => j.status === 'active' && (j.referralBonusVnd || 0) > 0)
        .sort((a, b) => (b.referralBonusVnd || 0) - (a.referralBonusVnd || 0)),
    [jobs]
  );
  const [refJobId, setRefJobId] = useState<string>(bountyJobs[0]?.id || '');
  const [refCandName, setRefCandName] = useState('');
  const [refCandContact, setRefCandContact] = useState('');
  const [refNote, setRefNote] = useState('');
  const [copiedJobId, setCopiedJobId] = useState<string | null>(null);
  const [submittingRef, setSubmittingRef] = useState(false);
  const [refSuccess, setRefSuccess] = useState<string | null>(null);

  const copyReferralLink = (jobId: string) => {
    const code = userProfile?.uid?.slice(0, 8) || 'guest';
    const url = `https://viecai.asia/?job=${jobId}&ref=${code}`;
    void navigator.clipboard?.writeText(url);
    setCopiedJobId(jobId);
    window.setTimeout(() => setCopiedJobId(null), 2500);
  };

  const handleReferralSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userProfile) {
      onRequireAuth();
      return;
    }
    const targetJob = bountyJobs.find((j) => j.id === refJobId) || bountyJobs[0];
    if (!targetJob || !refCandName.trim() || !refCandContact.trim()) return;
    setSubmittingRef(true);
    setRefSuccess(null);
    try {
      await onSubmitReferral({
        job: targetJob,
        candidateName: refCandName.trim(),
        candidateContact: refCandContact.trim(),
        note: refNote.trim(),
      });
      setRefCandName('');
      setRefCandContact('');
      setRefNote('');
      setRefSuccess(
        `Đã ghi nhận ứng viên giới thiệu cho "${targetJob.title}" — Tiền thưởng dự kiến ${(targetJob.referralBonusVnd || 0).toLocaleString('vi-VN')} ₫.`
      );
    } finally {
      setSubmittingRef(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Segmented Switch */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Bản đồ Việc làm · Review · Kho đề Phỏng vấn & Referral
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Tìm việc quanh nơi ở trên OpenStreetMap miễn phí, tra cứu khảo sát lương, đọc bộ câu hỏi phỏng vấn thực tế và tiến cử nhận thưởng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('map')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'map'
                ? 'bg-white dark:bg-[#0D1424] text-blue-700 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <MapPin className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            Bản đồ (Free Map)
          </button>
          <button
            type="button"
            onClick={() => setTab('reviews')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'reviews'
                ? 'bg-white dark:bg-[#0D1424] text-blue-700 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            Lương & Review
          </button>
          <button
            type="button"
            onClick={() => setTab('vault')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'vault'
                ? 'bg-white dark:bg-[#0D1424] text-blue-700 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" />
            Kho đề Phỏng vấn ({interviewVault.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('referral')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'referral'
                ? 'bg-white dark:bg-[#0D1424] text-blue-700 dark:text-blue-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Gift className="w-3.5 h-3.5 text-amber-500" />
            Referral Thưởng
          </button>
        </div>
      </div>

      {/* TAB 1: FREE OPENSTREETMAP JOB MAP */}
      {tab === 'map' && (
        <div className="space-y-4">
          {/* City & Commute Origin Bar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {(['TP. Hồ Chí Minh', 'Hà Nội', 'Đà Nẵng'] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setCity(c);
                    setOriginIdx(0);
                    setSelectedJobId('');
                  }}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                    city === c
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-700'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="text-slate-500 inline-flex items-center gap-1">
                <Navigation className="w-3.5 h-3.5 text-emerald-700" />
                Nơi ở của bạn:
              </span>
              <select
                value={originIdx}
                onChange={(e) => setOriginIdx(Number(e.target.value))}
                className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-800"
              >
                {cityConfig.districts.map((d, idx) => (
                  <option key={d.name} value={idx}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Interactive Leaflet OpenStreetMap Canvas */}
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div ref={mapContainerRef} className="w-full h-[480px]" />
            </div>

            {/* Selected Job & Commute Panel */}
            <div className="lg:col-span-4 space-y-4">
              {selectedJob && commuteMetrics && (
                <div className="viecai-hero-surface text-white rounded-xl p-5 space-y-3 border border-slate-800">
                  <div className="text-xs font-semibold text-amber-300">
                    Ước tính di chuyển từ {originPoint.name.split('(')[0].trim()}
                  </div>
                  <div className="text-base font-bold leading-snug">{selectedJob.title}</div>
                  <div className="text-xs text-slate-300">
                    {selectedJob.companyName} · {selectedJob.district}
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800 text-center font-mono tabular-nums">
                    <div>
                      <div className="text-xs text-slate-400">Quãng đường</div>
                      <div className="text-sm font-bold text-white">{commuteMetrics.km} km</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Xe máy</div>
                      <div className="text-sm font-bold text-amber-300">{commuteMetrics.motorbikeMins} phút</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Ô tô giờ cao điểm</div>
                      <div className="text-sm font-bold text-slate-200">{commuteMetrics.carMins} phút</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => onStartChat(selectedJob)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      Nhắn HR
                    </button>
                    <button
                      type="button"
                      onClick={() => (onOpenJobDetail ? onOpenJobDetail(selectedJob) : onGoToJobs())}
                      className="flex-1 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Xem JD & Ứng tuyển
                    </button>
                  </div>
                </div>
              )}

              {/* Jobs in Selected City */}
              <div className="viecai-card rounded-xl p-4 space-y-2.5 max-h-[300px] overflow-y-auto">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Việc làm tại {city} ({cityJobs.length})
                </div>
                {cityJobs.map((job) => {
                  const active = selectedJob?.id === job.id;
                  const dist =
                    job.lat && job.lng
                      ? (haversineKm(originPoint.lat, originPoint.lng, job.lat, job.lng) * 1.28).toFixed(1)
                      : '—';
                  return (
                    <button
                      key={job.id}
                      type="button"
                      onClick={() => setSelectedJobId(job.id)}
                      className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-blue-50/75 dark:bg-blue-950/35'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 bg-white dark:bg-[#0D1424]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white leading-snug">{job.title}</span>
                        <span className="text-xs font-mono font-bold text-blue-700 dark:text-blue-400 whitespace-nowrap">
                          {job.salaryMin}-{job.salaryMax} Tr
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center justify-between">
                        <span className="truncate">{job.district || job.location}</span>
                        <span className="font-mono text-slate-700 dark:text-slate-300 shrink-0 inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> ~{dist} km
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SALARY SURVEY & ANONYMOUS COMPANY REVIEWS */}
      {tab === 'reviews' && (
        <div className="space-y-6">
          {/* Salary Survey Bar Chart */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Khảo sát mặt bằng lương thị trường Việt Nam 2026–2027 (Triệu VNĐ / tháng Gross)
              </h2>
              <p className="text-xs text-slate-500">
                Tổng hợp mức lương trung vị thực tế theo 4 cấp bậc tại TP.HCM, Hà Nội & Đà Nẵng.
              </p>
            </div>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={VIETNAM_SALARY_SURVEY}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="role" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} unit=" Tr" />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="junior" name="Junior" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="middle" name="Middle" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="senior" name="Senior" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="lead" name="Lead / Manager" fill="#090E1A" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Anonymous Reviews Grid + Submit Form */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                Đánh giá doanh nghiệp ẩn danh từ người trong cuộc ({reviews.length})
              </h2>
              {reviews.map((rev) => (
                <article key={rev.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{rev.companyName}</h3>
                      <div className="text-xs text-slate-500">
                        {rev.roleTitle} · {rev.tenure}
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-1 text-xs font-mono font-bold text-slate-900">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      {rev.rating.toFixed(1)} / 5.0
                    </div>
                  </div>
                  <div className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                    <p>
                      <strong className="text-emerald-800">Điểm thích:</strong> {rev.pros}
                    </p>
                    <p>
                      <strong className="text-slate-900">Điểm cần cải thiện:</strong> {rev.cons}
                    </p>
                  </div>
                  <div className="text-[11px] font-medium text-emerald-700">
                    {rev.recommend ? '✓ Sẵn sàng giới thiệu bạn bè làm việc tại đây' : 'Cần cân nhắc tùy bộ phận'}
                  </div>
                </article>
              ))}
            </div>

            <form
              onSubmit={handleReviewSubmit}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h3 className="text-base font-bold text-slate-900">Viết Review ẩn danh (Bảo mật danh tính)</h3>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Doanh nghiệp</label>
                <select
                  value={reviewCompanyId}
                  onChange={(e) => setReviewCompanyId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg"
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Vị trí đảm nhiệm *</label>
                  <input
                    type="text"
                    required
                    value={reviewRole}
                    onChange={(e) => setReviewRole(e.target.value)}
                    placeholder="VD: Senior Backend"
                    className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Chấm điểm (1-5)</label>
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg font-mono"
                  >
                    {[5, 4.5, 4, 3.5, 3, 2, 1].map((r) => (
                      <option key={r} value={r}>
                        {r} sao
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Điểm thích nhất *</label>
                <textarea
                  rows={2}
                  required
                  value={reviewPros}
                  onChange={(e) => setReviewPros(e.target.value)}
                  placeholder="Lương thưởng, sếp, văn hóa, chế độ Hybrid..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Điểm cần cải thiện</label>
                <textarea
                  rows={2}
                  value={reviewCons}
                  onChange={(e) => setReviewCons(e.target.value)}
                  placeholder="Quy trình, áp lực OT, phúc lợi..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reviewRecommend}
                  onChange={(e) => setReviewRecommend(e.target.checked)}
                  className="accent-emerald-700"
                />
                Tôi giới thiệu công ty này cho bạn bè
              </label>

              {reviewSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">
                  {reviewSuccess}
                </div>
              )}

              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-2.5 bg-blue-700 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
              >
                {submittingReview ? 'Đang gửi đánh giá...' : 'Đăng đánh giá ẩn danh'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: COMMUNITY INTERVIEW VAULT (KHO ĐỀ PHỎNG VẤN THỰC TẾ) */}
      {tab === 'vault' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                Kho đề Phỏng vấn thực tế ({filteredVault.length})
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  value={vaultCompanyFilter}
                  onChange={(e) => setVaultCompanyFilter(e.target.value)}
                  className="px-2.5 py-1.5 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="all">Tất cả doanh nghiệp</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <select
                  value={vaultRoundFilter}
                  onChange={(e) => setVaultRoundFilter(e.target.value)}
                  className="px-2.5 py-1.5 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="all">Tất cả vòng</option>
                  <option value="HR Screening">HR Screening</option>
                  <option value="Technical">Technical</option>
                  <option value="System Design">System Design</option>
                  <option value="Hiring Manager">Hiring Manager</option>
                  <option value="Culture Fit">Culture Fit</option>
                </select>
              </div>
            </div>

            {filteredVault.map((entry) => {
              const upvoted = Boolean(upvotedVaultIds[entry.id]);
              return (
                <article
                  key={entry.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3.5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-slate-900 dark:text-white">
                        {entry.roleTitle} — {entry.companyName}
                      </h3>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {entry.roundType} · Độ khó: {entry.difficulty} · Kết quả:{' '}
                        <span
                          className={`font-semibold ${
                            entry.outcome === 'Nhận Offer'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {entry.outcome}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setUpvotedVaultIds((prev) => ({ ...prev, [entry.id]: !prev[entry.id] }))
                      }
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono font-semibold rounded-md border transition-colors cursor-pointer ${
                        upvoted
                          ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-600 text-emerald-800 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      {(entry.helpfulCount ?? 0) + (upvoted ? 1 : 0)}
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      Câu hỏi thực tế đã gặp:
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                      {entry.questionText}
                    </p>
                  </div>

                  <div className="p-3 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/70 dark:border-emerald-800/60 rounded-lg text-xs text-emerald-950 dark:text-emerald-200">
                    <strong>Kinh nghiệm từ ứng viên:</strong> {entry.insiderTip}
                  </div>
                </article>
              );
            })}
          </div>

          <form
            onSubmit={handleVaultSubmit}
            className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Đóng góp Đề phỏng vấn ẩn danh
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Chia sẻ các câu hỏi bạn vừa trải qua để giúp cộng đồng ứng viên Việt Nam chuẩn bị tự tin hơn.
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Doanh nghiệp</label>
              <select
                value={vaultCompanyId}
                onChange={(e) => setVaultCompanyId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Vị trí phỏng vấn *</label>
              <input
                type="text"
                required
                value={vaultRole}
                onChange={(e) => setVaultRole(e.target.value)}
                placeholder="VD: Senior Frontend Engineer"
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Vòng PV</span>
                <select
                  value={vaultRound}
                  onChange={(e) => setVaultRound(e.target.value as InterviewVaultEntry['roundType'])}
                  className="w-full px-2 py-2 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="HR Screening">HR Screening</option>
                  <option value="Technical">Technical</option>
                  <option value="System Design">System Design</option>
                  <option value="Hiring Manager">Hiring Manager</option>
                  <option value="Culture Fit">Culture Fit</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Độ khó</span>
                <select
                  value={vaultDifficulty}
                  onChange={(e) => setVaultDifficulty(e.target.value as InterviewVaultEntry['difficulty'])}
                  className="w-full px-2 py-2 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="Dễ">Dễ</option>
                  <option value="Trung bình">Trung bình</option>
                  <option value="Khó">Khó</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Kết quả</span>
                <select
                  value={vaultOutcome}
                  onChange={(e) => setVaultOutcome(e.target.value as InterviewVaultEntry['outcome'])}
                  className="w-full px-2 py-2 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="Nhận Offer">Nhận Offer</option>
                  <option value="Đang chờ">Đang chờ</option>
                  <option value="Chưa đạt">Chưa đạt</option>
                </select>
              </label>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Danh sách câu hỏi gặp phải (mỗi câu 1 dòng) *
              </label>
              <textarea
                rows={4}
                required
                value={vaultQuestionsText}
                onChange={(e) => setVaultQuestionsText(e.target.value)}
                placeholder="Câu 1: Thiết kế hệ thống thông báo thời gian thực...&#10;Câu 2: Cách tối ưu truy vấn SQL..."
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Mẹo vượt qua vòng này
              </label>
              <textarea
                rows={2}
                value={vaultTips}
                onChange={(e) => setVaultTips(e.target.value)}
                placeholder="Interviewer rất thích ứng viên đưa số liệu benchmark..."
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>

            {vaultSuccess && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-lg text-xs text-emerald-900 dark:text-emerald-200">
                {vaultSuccess}
              </div>
            )}

            <button
              type="submit"
              disabled={submittingVault}
              className="w-full py-2.5 bg-blue-700 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              {submittingVault ? 'Đang lưu vào Kho đề...' : 'Chia sẻ đề phỏng vấn ẩn danh'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 4: REFERRAL BOUNTY PROGRAM */}
      {tab === 'referral' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-base font-bold text-slate-900">
              Vị trí thưởng giới thiệu cao (Nhận thưởng khi ứng viên nhận việc)
            </h2>
            <div className="space-y-3">
              {bountyJobs.map((job) => (
                <div
                  key={job.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-emerald-700 font-mono tabular-nums">
                      Thưởng giới thiệu: {(job.referralBonusVnd || 0).toLocaleString('vi-VN')} ₫
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{job.title}</h3>
                    <div className="text-xs text-slate-500">
                      {job.companyName} · {job.location} · Lương {job.salaryLabel}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyReferralLink(job.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {copiedJobId === job.id ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      {copiedJobId === job.id ? 'Đã chép link' : 'Link giới thiệu'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRefJobId(job.id)}
                      className="px-3.5 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 cursor-pointer"
                    >
                      Tiến cử ngay
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <form
              onSubmit={handleReferralSubmit}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h3 className="text-base font-bold text-slate-900">Tiến cử bạn bè / đồng nghiệp</h3>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Vị trí tiến cử</label>
                <select
                  value={refJobId}
                  onChange={(e) => setRefJobId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg"
                >
                  {bountyJobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title} (+{((j.referralBonusVnd || 0) / 1_000_000).toFixed(0)} Tr ₫)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Họ tên ứng viên *</label>
                <input
                  type="text"
                  required
                  value={refCandName}
                  onChange={(e) => setRefCandName(e.target.value)}
                  placeholder="Nguyễn Văn B"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email hoặc Số điện thoại / LinkedIn *</label>
                <input
                  type="text"
                  required
                  value={refCandContact}
                  onChange={(e) => setRefCandContact(e.target.value)}
                  placeholder="090x xxx xxx hoặc email"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ghi chú năng lực nổi bật</label>
                <textarea
                  rows={2}
                  value={refNote}
                  onChange={(e) => setRefNote(e.target.value)}
                  placeholder="Từng làm chung dự án Fintech, rất vững React/Go..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>

              {refSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">
                  {refSuccess}
                </div>
              )}

              <button
                type="submit"
                disabled={submittingRef}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-blue-700 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {submittingRef ? 'Đang gửi tiến cử...' : 'Gửi hồ sơ tiến cử nhận thưởng'}
              </button>
            </form>

            {referrals.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h4 className="text-sm font-bold text-slate-900">Lịch sử tiến cử của bạn ({referrals.length})</h4>
                <div className="space-y-2.5">
                  {referrals.map((r) => (
                    <div key={r.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900">{r.candidateName}</span>
                        <span className="font-mono font-bold text-emerald-700">
                          {r.bountyVnd.toLocaleString('vi-VN')} ₫
                        </span>
                      </div>
                      <div className="text-slate-600">{r.jobTitle} · {r.companyName}</div>
                      <div className="text-[11px] text-slate-500">Trạng thái: {r.status}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
