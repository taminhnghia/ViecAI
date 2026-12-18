import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts';
import {
  TrendingUp,
  MapPin,
  Briefcase,
  Sparkles,
  Award,
  ArrowUpRight,
} from 'lucide-react';
import { Job } from '../types';

interface SalaryBenchmarkRow {
  roleFamily: string;
  label: string;
  growthPct: number;
  hotSkills: string[];
  bands: Record<'Junior' | 'Mid-level' | 'Senior' | 'Lead/Manager', { p25: number; p50: number; p75: number; p90: number }>;
}

const SALARY_BENCHMARKS: SalaryBenchmarkRow[] = [
  {
    roleFamily: 'frontend',
    label: 'Frontend / Fullstack',
    growthPct: 14,
    hotSkills: ['React 19', 'TypeScript', 'Next.js', 'System Design'],
    bands: {
      Junior: { p25: 14, p50: 18, p75: 23, p90: 28 },
      'Mid-level': { p25: 24, p50: 32, p75: 40, p90: 48 },
      Senior: { p25: 42, p50: 54, p75: 66, p90: 82 },
      'Lead/Manager': { p25: 65, p50: 82, p75: 105, p90: 135 },
    },
  },
  {
    roleFamily: 'ai_data',
    label: 'AI / Machine Learning & Data',
    growthPct: 28,
    hotSkills: ['LLM/RAG', 'Python', 'PyTorch', 'MLOps'],
    bands: {
      Junior: { p25: 18, p50: 24, p75: 30, p90: 36 },
      'Mid-level': { p25: 32, p50: 42, p75: 54, p90: 66 },
      Senior: { p25: 55, p50: 72, p75: 90, p90: 118 },
      'Lead/Manager': { p25: 85, p50: 110, p75: 140, p90: 185 },
    },
  },
  {
    roleFamily: 'product',
    label: 'Product Management (PM/PO)',
    growthPct: 16,
    hotSkills: ['B2B SaaS', 'SQL Analytics', 'AI Product', 'PLG'],
    bands: {
      Junior: { p25: 16, p50: 21, p75: 26, p90: 32 },
      'Mid-level': { p25: 28, p50: 38, p75: 48, p90: 58 },
      Senior: { p25: 48, p50: 62, p75: 78, p90: 98 },
      'Lead/Manager': { p25: 75, p50: 96, p75: 125, p90: 160 },
    },
  },
  {
    roleFamily: 'backend_cloud',
    label: 'Backend / Cloud & DevOps',
    growthPct: 19,
    hotSkills: ['Go / Java', 'Kubernetes', 'AWS / GCP', 'Microservices'],
    bands: {
      Junior: { p25: 15, p50: 20, p75: 25, p90: 30 },
      'Mid-level': { p25: 26, p50: 35, p75: 44, p90: 54 },
      Senior: { p25: 45, p50: 58, p75: 74, p90: 92 },
      'Lead/Manager': { p25: 70, p50: 90, p75: 115, p90: 148 },
    },
  },
  {
    roleFamily: 'design',
    label: 'UI/UX & Product Design',
    growthPct: 11,
    hotSkills: ['Design System', 'Figma Tokens', 'UX Research', 'Prototyping'],
    bands: {
      Junior: { p25: 12, p50: 16, p75: 20, p90: 25 },
      'Mid-level': { p25: 22, p50: 29, p75: 36, p90: 44 },
      Senior: { p25: 36, p50: 46, p75: 58, p90: 72 },
      'Lead/Manager': { p25: 56, p50: 72, p75: 90, p90: 115 },
    },
  },
  {
    roleFamily: 'growth_sales',
    label: 'Growth Marketing & B2B Sales',
    growthPct: 13,
    hotSkills: ['Enterprise SaaS', 'Performance Ads', 'CRM Funnel', 'RevOps'],
    bands: {
      Junior: { p25: 11, p50: 15, p75: 19, p90: 24 },
      'Mid-level': { p25: 20, p50: 27, p75: 35, p90: 45 },
      Senior: { p25: 35, p50: 46, p75: 60, p90: 78 },
      'Lead/Manager': { p25: 55, p50: 72, p75: 95, p90: 130 },
    },
  },
];

const CITY_MULTIPLIERS: Record<string, { label: string; factor: number }> = {
  hcm: { label: 'TP. Hồ Chí Minh', factor: 1.0 },
  hn: { label: 'Hà Nội', factor: 0.96 },
  dn: { label: 'Đà Nẵng', factor: 0.84 },
  remote: { label: 'Remote Global (USD)', factor: 1.24 },
};

const LEVELS: Array<'Junior' | 'Mid-level' | 'Senior' | 'Lead/Manager'> = [
  'Junior',
  'Mid-level',
  'Senior',
  'Lead/Manager',
];

function quickEstimateNetM(grossM: number): number {
  const gross = grossM * 1_000_000;
  const ins = Math.min(gross, 46_800_000) * 0.095 + Math.min(gross, 99_200_000) * 0.01;
  const beforeTax = Math.max(0, gross - ins);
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
  let tax = 0;
  let prev = 0;
  for (const [cap, rate] of brackets) {
    if (taxable <= prev) break;
    tax += (Math.min(taxable, cap) - prev) * rate;
    prev = cap;
  }
  return Math.round(((beforeTax - tax) / 1_000_000) * 10) / 10;
}

interface SalaryRadarViewProps {
  jobs?: Job[];
  onGoToJobs: () => void;
}

export const SalaryRadarView: React.FC<SalaryRadarViewProps> = ({ jobs = [], onGoToJobs }) => {
  const [roleFamily, setRoleFamily] = useState<string>('frontend');
  const [level, setLevel] = useState<'Junior' | 'Mid-level' | 'Senior' | 'Lead/Manager'>('Senior');
  const [city, setCity] = useState<string>('hcm');
  const [myGrossM, setMyGrossM] = useState<number>(48);

  const selectedBench = useMemo(
    () => SALARY_BENCHMARKS.find((b) => b.roleFamily === roleFamily) || SALARY_BENCHMARKS[0],
    [roleFamily]
  );

  const factor = CITY_MULTIPLIERS[city]?.factor ?? 1.0;

  const currentBand = useMemo(() => {
    const raw = selectedBench.bands[level];
    return {
      p25: Math.round(raw.p25 * factor),
      p50: Math.round(raw.p50 * factor),
      p75: Math.round(raw.p75 * factor),
      p90: Math.round(raw.p90 * factor),
    };
  }, [selectedBench, level, factor]);

  // Compute user's market percentile linearly across P25 -> P50 -> P75 -> P90
  const percentile = useMemo(() => {
    const { p25, p50, p75, p90 } = currentBand;
    if (myGrossM <= p25 * 0.6) return 8;
    if (myGrossM <= p25) return Math.round(10 + ((myGrossM - p25 * 0.6) / Math.max(1, p25 * 0.4)) * 15);
    if (myGrossM <= p50) return Math.round(25 + ((myGrossM - p25) / Math.max(1, p50 - p25)) * 25);
    if (myGrossM <= p75) return Math.round(50 + ((myGrossM - p50) / Math.max(1, p75 - p50)) * 25);
    if (myGrossM <= p90) return Math.round(75 + ((myGrossM - p75) / Math.max(1, p90 - p75)) * 15);
    return Math.min(99, Math.round(90 + ((myGrossM - p90) / Math.max(1, p90 * 0.3)) * 9));
  }, [myGrossM, currentBand]);

  const chartData = useMemo(
    () => [
      { band: 'P25 (Khởi điểm)', gross: currentBand.p25, color: '#64748B' },
      { band: 'P50 (Trung vị)', gross: currentBand.p50, color: '#2563EB' },
      { band: 'P75 (Cạnh tranh)', gross: currentBand.p75, color: '#059669' },
      { band: 'P90 (Top 10%)', gross: currentBand.p90, color: '#D97706' },
    ],
    [currentBand]
  );

  const cityComparisonData = useMemo(() => {
    const raw = selectedBench.bands[level];
    return Object.entries(CITY_MULTIPLIERS).map(([, meta]) => ({
      city: meta.label.replace('TP. Hồ Chí Minh', 'TP.HCM').replace('Remote Global (USD)', 'Remote'),
      p50: Math.round(raw.p50 * meta.factor),
      p90: Math.round(raw.p90 * meta.factor),
    }));
  }, [selectedBench, level]);

  const liveJobAvgM = useMemo(() => {
    const active = jobs.filter((j) => j.status === 'active' && j.salaryMax > 0);
    if (active.length === 0) return null;
    const avg = active.reduce((sum, j) => sum + (j.salaryMin + j.salaryMax) / 2, 0) / active.length;
    return Math.round(avg);
  }, [jobs]);

  const gapToP75 = Math.max(0, currentBand.p75 - myGrossM);

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Executive Radar Hero */}
      <div className="viecai-hero-surface rounded-2xl p-4 sm:p-6 border border-slate-800 text-white space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-400">
              <TrendingUp className="w-3.5 h-3.5" />
              Salary Radar Vietnam 2026 · Dữ liệu phân vị P25 – P50 – P75 – P90
            </div>
            <h2 className="text-lg sm:text-2xl font-extrabold tracking-tight mt-0.5">
              Bản đồ Lương Thị trường & Định vị Phân vị Cá nhân
            </h2>
          </div>
          {liveJobAvgM && (
            <div className="px-3 py-1.5 rounded-xl bg-white/10 border border-white/15 text-xs font-mono">
              TB sàn ViecAi.asia: <strong className="text-emerald-400">{liveJobAvgM} Tr/tháng</strong>
            </div>
          )}
        </div>

        {/* Interactive Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              <Briefcase className="w-3 h-3 inline mr-1" />
              Nhóm ngành nghề
            </label>
            <select
              value={roleFamily}
              onChange={(e) => setRoleFamily(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold bg-slate-900/90 border border-white/15 rounded-xl text-white focus:outline-none focus:border-blue-400"
            >
              {SALARY_BENCHMARKS.map((b) => (
                <option key={b.roleFamily} value={b.roleFamily}>
                  {b.label} (+{b.growthPct}% YoY)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              <Award className="w-3 h-3 inline mr-1" />
              Cấp bậc kinh nghiệm
            </label>
            <div className="grid grid-cols-4 gap-1 p-0.5 bg-white/10 border border-white/15 rounded-xl">
              {LEVELS.map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setLevel(lv)}
                  className={`py-1.5 text-[10px] sm:text-[11px] font-bold rounded-lg transition-colors cursor-pointer truncate px-1 ${
                    level === lv ? 'bg-blue-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {lv.replace('Lead/Manager', 'Lead').replace('Mid-level', 'Mid')}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-300 mb-1">
              <MapPin className="w-3 h-3 inline mr-1" />
              Thị trường / Thành phố
            </label>
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="w-full px-3 py-2 text-xs font-semibold bg-slate-900/90 border border-white/15 rounded-xl text-white focus:outline-none focus:border-blue-400"
            >
              {Object.entries(CITY_MULTIPLIERS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Percentile Calculator + Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        {/* Left: Personal Position Gauge */}
        <div className="lg:col-span-5 bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="space-y-1">
            <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center justify-between">
              <span>Lương Gross hiện tại của bạn</span>
              <span className="font-mono text-base font-extrabold text-blue-700 dark:text-blue-400">
                {myGrossM} Triệu ₫/tháng
              </span>
            </div>
            <input
              type="range"
              min={8}
              max={180}
              step={1}
              value={myGrossM}
              onChange={(e) => setMyGrossM(Number(e.target.value))}
              className="w-full accent-blue-700 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-400">
              <span>8 Tr</span>
              <span>Net ước tính: ~{quickEstimateNetM(myGrossM)} Tr</span>
              <span>180 Tr</span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-500 dark:text-slate-400">Vị thế thị trường của bạn</span>
              <span className="px-2.5 py-0.5 rounded-lg bg-blue-700 text-white font-mono text-xs font-extrabold">
                Phân vị P{percentile}
              </span>
            </div>
            <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-600 via-emerald-500 to-amber-500 transition-all duration-300"
                style={{ width: `${percentile}%` }}
              />
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {percentile >= 75 ? (
                <>
                  Thu nhập của bạn đang nằm trong <strong className="text-emerald-700 dark:text-emerald-400">Top {100 - percentile}%</strong> cho vị trí {selectedBench.label} ({level}) tại {CITY_MULTIPLIERS[city].label}.
                </>
              ) : (
                <>
                  Bạn đang cao hơn <strong>{percentile}%</strong> thị trường. Để đạt chuẩn cạnh tranh P75 ({currentBand.p75} Tr), bạn có dư địa tăng thêm <strong className="text-blue-700 dark:text-blue-400">+{gapToP75} Triệu/tháng</strong> khi chuyển việc.
                </>
              )}
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-bold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              Kỹ năng giúp đẩy lương lên mốc P90 ({currentBand.p90} Tr)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {selectedBench.hotSkills.map((sk) => (
                <span
                  key={sk}
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/70"
                >
                  {sk}
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={onGoToJobs}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-[#090E1A] dark:bg-blue-600 hover:bg-slate-800 dark:hover:bg-blue-500 text-white text-xs font-bold cursor-pointer"
          >
            Xem việc làm lương P75–P90 đang mở
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right: P25-P90 Bar Chart + City Comparison */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white">
                Dải lương Gross (Triệu ₫/tháng) · {selectedBench.label} ({level})
              </h3>
              <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400 font-semibold">
                Tăng trưởng +{selectedBench.growthPct}% / năm
              </span>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b825" />
                  <XAxis dataKey="band" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit=" Tr" />
                  <Tooltip
                    formatter={(val: unknown) => {
                      const num = Number(val ?? 0);
                      return [`${num} Triệu ₫ (Net ~${quickEstimateNetM(num)} Tr)`, 'Lương Gross'];
                    }}
                  />
                  <ReferenceLine
                    y={myGrossM}
                    stroke="#EF4444"
                    strokeDasharray="4 4"
                    label={{ value: `Bạn (${myGrossM} Tr)`, position: 'insideTopRight', fill: '#EF4444', fontSize: 11 }}
                  />
                  <Bar dataKey="gross" radius={[8, 8, 0, 0]} maxBarSize={54}>
                    {chartData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 space-y-2.5">
            <h3 className="text-xs sm:text-sm font-bold text-slate-950 dark:text-white">
              So sánh P50 & P90 theo Thành phố / Remote
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {cityComparisonData.map((c) => (
                <div
                  key={c.city}
                  className="p-2.5 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800 space-y-0.5"
                >
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{c.city}</div>
                  <div className="text-xs font-extrabold font-mono text-blue-700 dark:text-blue-400">
                    P50: {c.p50} Tr
                  </div>
                  <div className="text-[11px] font-mono text-amber-600 dark:text-amber-400">
                    P90: {c.p90} Tr
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
