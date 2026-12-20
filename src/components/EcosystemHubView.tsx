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
  Layers,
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

function escapeHtml(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

type MapStyleId = 'esri_street' | 'carto_light' | 'carto_dark' | 'esri_sat' | 'osm';

const FREE_MAP_LAYERS: Record<
  MapStyleId,
  { label: string; url: string; attribution: string; maxZoom: number; subdomains?: string }
> = {
  esri_street: {
    label: 'Đường phố (Esri)',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
    maxZoom: 19,
  },
  carto_light: {
    label: 'Sáng gọn (CARTO)',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    maxZoom: 19,
    subdomains: 'abcd',
  },
  carto_dark: {
    label: 'Nền tối (CARTO)',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    maxZoom: 19,
    subdomains: 'abcd',
  },
  esri_sat: {
    label: 'Vệ tinh (Esri)',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Imagery &copy; Esri',
    maxZoom: 18,
  },
  osm: {
    label: 'OpenStreetMap',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
    subdomains: 'abc',
  },
};

const QUICK_MAP_REGIONS = [
  'Toàn quốc',
  'TP. Hồ Chí Minh',
  'Hà Nội',
  'Đà Nẵng',
  'Bình Dương',
  'Đồng Nai',
  'Hải Phòng',
  'Bắc Ninh',
  'Cần Thơ',
];

const ALL_VN_CENTER: [number, number] = [15.9, 106.5];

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

  // ==================== FREE MULTI-PROVIDER LEAFLET MAP STATE ====================
  const [selectedArea, setSelectedArea] = useState<string>('Toàn quốc');
  const [mapStyle, setMapStyle] = useState<MapStyleId>('esri_street');
  const [originIdx, setOriginIdx] = useState<number>(0);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const tileErrorCountRef = useRef<number>(0);

  const mappedActiveJobs = useMemo(
    () => jobs.filter((j) => j.status === 'active' && typeof j.lat === 'number' && typeof j.lng === 'number'),
    [jobs]
  );

  // Build nationwide province/area list dynamically from all live jobs
  const areaStats = useMemo(() => {
    const map = new Map<
      string,
      { location: string; count: number; avgLat: number; avgLng: number; avgSalary: number; minSal: number; maxSal: number }
    >();
    for (const j of mappedActiveJobs) {
      if (!j.location || j.location.toLowerCase().includes('remote')) continue;
      const cur = map.get(j.location);
      const mid = (j.salaryMin + j.salaryMax) / 2;
      if (!cur) {
        map.set(j.location, {
          location: j.location,
          count: 1,
          avgLat: j.lat!,
          avgLng: j.lng!,
          avgSalary: mid,
          minSal: j.salaryMin,
          maxSal: j.salaryMax,
        });
      } else {
        const nextCount = cur.count + 1;
        cur.avgLat = (cur.avgLat * cur.count + j.lat!) / nextCount;
        cur.avgLng = (cur.avgLng * cur.count + j.lng!) / nextCount;
        cur.avgSalary = (cur.avgSalary * cur.count + mid) / nextCount;
        cur.minSal = Math.min(cur.minSal, j.salaryMin);
        cur.maxSal = Math.max(cur.maxSal, j.salaryMax);
        cur.count = nextCount;
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [mappedActiveJobs]);

  const availableAreaNames = useMemo(() => {
    const names = areaStats.map((a) => a.location);
    return ['Toàn quốc', ...names];
  }, [areaStats]);

  const quickRegions = useMemo(() => {
    return QUICK_MAP_REGIONS.filter(
      (r) => r === 'Toàn quốc' || areaStats.some((a) => a.location === r)
    );
  }, [areaStats]);

  const cityJobs = useMemo(() => {
    if (selectedArea === 'Toàn quốc') {
      return mappedActiveJobs.slice().sort((a, b) => b.salaryMax - a.salaryMax);
    }
    return mappedActiveJobs.filter((j) => j.location === selectedArea);
  }, [mappedActiveJobs, selectedArea]);

  // Dynamic districts / KCN origin points for ANY province in Vietnam
  const areaConfig = useMemo(() => {
    if (selectedArea in CITY_ORIGINS) {
      return CITY_ORIGINS[selectedArea as keyof typeof CITY_ORIGINS];
    }
    if (selectedArea === 'Toàn quốc') {
      return {
        center: ALL_VN_CENTER,
        zoom: 6,
        districts: [
          { name: 'TP. Hồ Chí Minh (Trung tâm Q.1)', lat: 10.7769, lng: 106.7009 },
          { name: 'Hà Nội (Ba Đình)', lat: 21.0285, lng: 105.8142 },
          { name: 'Đà Nẵng (Hải Châu)', lat: 16.0611, lng: 108.2275 },
          { name: 'Cần Thơ (Ninh Kiều)', lat: 10.0452, lng: 105.7469 },
          { name: 'Hải Phòng (Ngô Quyền)', lat: 20.8449, lng: 106.6881 },
          { name: 'Bình Dương (Thủ Dầu Một)', lat: 10.9804, lng: 106.6519 },
        ],
      };
    }
    const stat = areaStats.find((a) => a.location === selectedArea);
    const seenDistricts = new Map<string, { name: string; lat: number; lng: number }>();
    for (const j of cityJobs) {
      const label = (j.district || j.location).trim();
      if (!seenDistricts.has(label) && j.lat && j.lng) {
        seenDistricts.set(label, { name: label, lat: j.lat, lng: j.lng });
      }
    }
    const districts = Array.from(seenDistricts.values());
    if (districts.length === 0) {
      districts.push({
        name: selectedArea,
        lat: stat?.avgLat || ALL_VN_CENTER[0],
        lng: stat?.avgLng || ALL_VN_CENTER[1],
      });
    }
    return {
      center: [stat?.avgLat || ALL_VN_CENTER[0], stat?.avgLng || ALL_VN_CENTER[1]] as [number, number],
      zoom: 12,
      districts,
    };
  }, [selectedArea, areaStats, cityJobs]);

  const originPoint = areaConfig.districts[originIdx] || areaConfig.districts[0];

  const [selectedJobId, setSelectedJobId] = useState<string>('');
  const selectedJob = useMemo(
    () => cityJobs.find((j) => j.id === selectedJobId) || cityJobs[0] || null,
    [cityJobs, selectedJobId]
  );

  // Build live regional salary survey rows across all provinces/KCN
  const regionalSalaryChartData = useMemo(() => {
    return areaStats.slice(0, 12).map((a) => ({
      region: a.location.replace('TP. Hồ Chí Minh', 'TP.HCM').replace('Bà Rịa - Vũng Tàu', 'BR-VT'),
      fullLocation: a.location,
      min: a.minSal,
      avg: Math.round(a.avgSalary),
      max: a.maxSal,
      count: a.count,
    }));
  }, [areaStats]);

  // Swap tile layer cleanly when user switches free map style (with auto-fallback on errors)
  useEffect(() => {
    if (tab !== 'map' || !mapInstanceRef.current) return;
    const map = mapInstanceRef.current;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }
    const cfg = FREE_MAP_LAYERS[mapStyle];
    tileErrorCountRef.current = 0;
    const layer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
      ...(cfg.subdomains ? { subdomains: cfg.subdomains } : {}),
    });

    layer.on('tileerror', () => {
      tileErrorCountRef.current += 1;
      if (tileErrorCountRef.current >= 4) {
        const fallbackOrder: MapStyleId[] = ['esri_street', 'carto_light', 'osm'];
        const nextStyle = fallbackOrder.find((id) => id !== mapStyle);
        if (nextStyle) {
          tileErrorCountRef.current = 0;
          setMapStyle(nextStyle);
        }
      }
    });

    layer.addTo(map);
    tileLayerRef.current = layer;
  }, [tab, mapStyle]);

  // Initialize & update Leaflet free multi-provider map
  useEffect(() => {
    if (tab !== 'map' || !mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current, {
        center: areaConfig.center,
        zoom: areaConfig.zoom,
        scrollWheelZoom: false,
      });

      const cfg = FREE_MAP_LAYERS[mapStyle];
      const baseLayer = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
        maxZoom: cfg.maxZoom,
        ...(cfg.subdomains ? { subdomains: cfg.subdomains } : {}),
      }).addTo(map);
      tileLayerRef.current = baseLayer;

      layerGroupRef.current = L.layerGroup().addTo(map);
      mapInstanceRef.current = map;
    }

    const map = mapInstanceRef.current;
    const layer = layerGroupRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    if (selectedArea === 'Toàn quốc') {
      // Cluster cleanly by province hub so all 20+ regions render crisply with zero lag
      const bounds: [number, number][] = [];
      areaStats.forEach((stat) => {
        bounds.push([stat.avgLat, stat.avgLng]);
        const shortName = stat.location
          .replace('TP. Hồ Chí Minh', 'TP.HCM')
          .replace('Bà Rịa - Vũng Tàu', 'BR-VT');
        const hubIcon = L.divIcon({
          className: 'viecai-hub-pin',
          html: `<div style="background:#0F172A;color:#FFFFFF;font-size:11px;font-weight:700;padding:4px 8px;border-radius:8px;border:2px solid #F59E0B;box-shadow:0 4px 12px rgba(15,23,42,0.3);white-space:nowrap;cursor:pointer;">${escapeHtml(shortName)} <span style="color:#FCD34D;">(${stat.count})</span> · ~${Math.round(stat.avgSalary)}Tr</div>`,
          iconSize: [120, 26],
          iconAnchor: [60, 13],
        });
        const marker = L.marker([stat.avgLat, stat.avgLng], { icon: hubIcon }).addTo(layer);
        marker.on('click', () => {
          setSelectedArea(stat.location);
          setOriginIdx(0);
          setSelectedJobId('');
        });
        marker.bindTooltip(
          `${escapeHtml(stat.location)}: ${stat.count} việc · ${stat.minSal}–${stat.maxSal} Tr/tháng`,
          { direction: 'top' }
        );
      });
      if (bounds.length > 1) {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom: 7 });
      } else {
        map.setView(ALL_VN_CENTER, 6);
      }
    } else {
      map.setView(areaConfig.center, areaConfig.zoom);

      // Draw user's starting district/KCN pin
      const homeIcon = L.divIcon({
        className: 'viecai-home-pin',
        html: `<div style="background:#0F172A;color:#FFFFFF;font-size:11px;font-weight:700;padding:4px 8px;border-radius:8px;border:2px solid #FFFFFF;box-shadow:0 4px 12px rgba(15,23,42,0.28);white-space:nowrap;">Điểm xuất phát</div>`,
        iconSize: [108, 28],
        iconAnchor: [54, 14],
      });
      L.marker([originPoint.lat, originPoint.lng], { icon: homeIcon })
        .addTo(layer)
        .bindPopup(`<strong>Điểm xuất phát:</strong><br/>${escapeHtml(originPoint.name)}`);

      // Draw job pins (cap at 80 highest-paying pins per province to keep map silky smooth)
      const pinsToRender = cityJobs.slice(0, 80);
      pinsToRender.forEach((job) => {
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
          `<div style="min-width:180px;"><strong>${escapeHtml(job.title)}</strong><br/><span style="color:#1D4ED8;font-weight:700;">${escapeHtml(job.salaryLabel)}</span><br/><small>${escapeHtml(job.companyName)} · ${escapeHtml(job.district || job.location)}</small></div>`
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
    }

    const timer = window.setTimeout(() => map.invalidateSize(), 120);
    return () => window.clearTimeout(timer);
  }, [tab, selectedArea, areaStats, areaConfig, originPoint, cityJobs, selectedJob]);

  // Cleanup map when switching away from map tab or unmounting
  useEffect(() => {
    if (tab !== 'map' && mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
      layerGroupRef.current = null;
    }
  }, [tab]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        tileLayerRef.current = null;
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
          {/* Nationwide Region Bar + Free Map Style Switcher */}
          <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {quickRegions.map((c) => {
                const count =
                  c === 'Toàn quốc'
                    ? mappedActiveJobs.length
                    : areaStats.find((a) => a.location === c)?.count || 0;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setSelectedArea(c);
                      setOriginIdx(0);
                      setSelectedJobId('');
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                      selectedArea === c
                        ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600'
                        : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-600'
                    }`}
                  >
                    {c} ({count})
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <label className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 shrink-0">
                  <MapPin className="w-3.5 h-3.5 text-blue-600" />
                  Tỉnh / KCN ({areaStats.length}):
                </label>
                <select
                  value={selectedArea}
                  onChange={(e) => {
                    setSelectedArea(e.target.value);
                    setOriginIdx(0);
                    setSelectedJobId('');
                  }}
                  className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-semibold text-slate-800 dark:text-slate-100"
                >
                  {availableAreaNames.map((name) => {
                    const count =
                      name === 'Toàn quốc'
                        ? mappedActiveJobs.length
                        : areaStats.find((a) => a.location === name)?.count || 0;
                    return (
                      <option key={name} value={name}>
                        {name} ({count} việc)
                      </option>
                    );
                  })}
                </select>

                <span className="text-slate-500 dark:text-slate-400 inline-flex items-center gap-1 shrink-0 sm:ml-2">
                  <Navigation className="w-3.5 h-3.5 text-emerald-600" />
                  Điểm đi:
                </span>
                <select
                  value={originIdx}
                  onChange={(e) => setOriginIdx(Number(e.target.value))}
                  className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-100 max-w-[230px]"
                >
                  {areaConfig.districts.map((d, idx) => (
                    <option key={d.name} value={idx}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <Layers className="w-3.5 h-3.5 text-slate-500" />
                <select
                  value={mapStyle}
                  onChange={(e) => setMapStyle(e.target.value as MapStyleId)}
                  aria-label="Chọn lớp bản đồ miễn phí"
                  className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-100"
                >
                  {(Object.keys(FREE_MAP_LAYERS) as MapStyleId[]).map((id) => (
                    <option key={id} value={id}>
                      {FREE_MAP_LAYERS[id].label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Interactive Leaflet Multi-Provider Free Map Canvas */}
            <div className="lg:col-span-8 bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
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

              {/* Jobs in Selected Area */}
              <div className="viecai-card rounded-xl p-4 space-y-2.5 max-h-[300px] overflow-y-auto">
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Việc làm tại {selectedArea} ({cityJobs.length})
                </div>
                {cityJobs.slice(0, 60).map((job) => {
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
          {/* Regional Salary Overview across 12 Provinces / KCN (Live from Active Jobs) */}
          <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Bản đồ mặt bằng lương theo khu vực & KCN toàn quốc (Triệu VNĐ / tháng)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tổng hợp trực tiếp từ {mappedActiveJobs.length} tin đang tuyển tại {areaStats.length} tỉnh/thành & khu công nghiệp (Min · Trung bình · Max).
              </p>
            </div>
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={regionalSalaryChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="region" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#475569' }} unit=" Tr" />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="min" name="Mức khởi điểm thấp nhất" fill="#94A3B8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="avg" name="Trung bình khu vực" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="max" name="Mức trần cao nhất" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Salary Survey Bar Chart */}
          <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Khảo sát mặt bằng lương thị trường Việt Nam 2026–2027 (Triệu VNĐ / tháng Gross)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tổng hợp mức lương trung vị theo 4 cấp bậc trên toàn quốc (TP.HCM, Hà Nội, Đà Nẵng & các cụm KCN trọng điểm Bắc – Trung – Nam).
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
