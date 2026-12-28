import React, { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  Compass,
  KanbanSquare,
  Sparkles,
  Loader2,
  ArrowLeftRight,
  CalendarClock,
  CheckCircle2,
  MapPin,
  Video,
  Coins,
  FileWarning,
  BadgeCheck,
  ShieldAlert,
  Copy,
  Check,
  Printer,
  Clock,
  FileText,
  Scale,
  EyeOff,
  ShieldCheck,
  Plus,
  Trash2,
  Download,
  Award,
  TrendingUp,
  QrCode,
  ExternalLink,
} from 'lucide-react';
import {
  ApplicationRecord,
  AssessmentRecord,
  CVDocument,
  Company,
  InterviewSchedule,
  Job,
  UserProfile,
} from '../types';
import {
  CareerRoadmapResult,
  ContractReviewResult,
  generateCareerRoadmap,
  negotiateSalaryWithAI,
  reviewLaborContractWithAI,
  SalaryNegotiationResult,
} from '../services/aiService';
import { SAMPLE_VIETNAM_CONTRACT } from '../data/seedData';
import { buildGoogleCalendarUrl, downloadInterviewIcs } from '../utils/calendarIcs';
import { SalaryRadarView } from './SalaryRadarView';
import { PublicPortfolioQRCard } from './PublicPortfolioQRCard';

export type CareerToolsTab =
  | 'salary'
  | 'radar'
  | 'qr-portfolio'
  | 'offers'
  | 'incognito'
  | 'labor-finance'
  | 'contract'
  | 'passport'
  | 'roadmap'
  | 'kanban';

interface OfferJournalItem {
  id: string;
  companyName: string;
  roleTitle: string;
  monthlyGrossM: number;
  salaryMonths: number;
  annualBonusM: number;
  monthlyAllowanceM: number;
  annualEsopM: number;
  remoteDaysPerWeek: number;
  cultureScore: number;
  notes: string;
}

interface IncognitoSettings {
  enabled: boolean;
  hideRealName: boolean;
  hideCurrentCompany: boolean;
  onlyVerifiedMst: boolean;
  blockedCompanies: string[];
  aliasLabel: string;
}

const DEFAULT_OFFER_JOURNAL: OfferJournalItem[] = [
  {
    id: 'offer_1',
    companyName: 'VNG Cloud / ZaloPay',
    roleTitle: 'Senior Product Engineer',
    monthlyGrossM: 48,
    salaryMonths: 13.5,
    annualBonusM: 35,
    monthlyAllowanceM: 2.5,
    annualEsopM: 40,
    remoteDaysPerWeek: 2,
    cultureScore: 4.5,
    notes: 'BHXH full lương, PVI cho gia đình, MacBook Pro M4.',
  },
  {
    id: 'offer_2',
    companyName: 'Fintech Startup (Series B)',
    roleTitle: 'Tech Lead Frontend',
    monthlyGrossM: 55,
    salaryMonths: 13,
    annualBonusM: 20,
    monthlyAllowanceM: 1.5,
    annualEsopM: 80,
    remoteDaysPerWeek: 3,
    cultureScore: 4.2,
    notes: 'Lương cứng cao, ESOP vesting 4 năm, linh hoạt Hybrid.',
  },
];

const DEFAULT_INCOGNITO: IncognitoSettings = {
  enabled: true,
  hideRealName: true,
  hideCurrentCompany: true,
  onlyVerifiedMst: true,
  blockedCompanies: ['Công ty Hiện tại của tôi (Ví dụ)'],
  aliasLabel: 'Ứng viên Senior · Ẩn danh #VN2026',
};

interface CareerToolsViewProps {
  companies?: Company[];
  userProfile: UserProfile | null;
  candidateApplications: ApplicationRecord[];
  interviewSchedules: InterviewSchedule[];
  userCVs?: CVDocument[];
  assessments?: AssessmentRecord[];
  jobs?: Job[];
  initialTab?: CareerToolsTab;
  onRequireAuth: () => void;
  onGoToJobs: () => void;
}

const REGION_MIN_WAGE: Record<number, { label: string; minWage: number }> = {
  1: { label: 'Vùng I (TP.HCM, Hà Nội, Hải Phòng)', minWage: 4_960_000 },
  2: { label: 'Vùng II (Đà Nẵng, Cần Thơ, Bắc Ninh)', minWage: 4_410_000 },
  3: { label: 'Vùng III (TP trực thuộc tỉnh)', minWage: 3_860_000 },
  4: { label: 'Vùng IV (Khu vực còn lại)', minWage: 3_450_000 },
};

const BASE_SALARY_CAP = 46_800_000; // 20 x 2.340.000 VNĐ (BHXH & BHYT cap)
const PERSONAL_DEDUCTION = 11_000_000;
const DEPENDENT_DEDUCTION = 4_400_000;

function calcPIT(taxableIncome: number): number {
  if (taxableIncome <= 0) return 0;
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
    if (taxableIncome <= prev) break;
    const chunk = Math.min(taxableIncome, cap) - prev;
    tax += chunk * rate;
    prev = cap;
  }
  return Math.round(tax);
}

function calculateGrossToNet(gross: number, region: number, dependents: number) {
  const bhtnCap = 20 * (REGION_MIN_WAGE[region]?.minWage || 4_960_000);
  const bhxhBase = Math.min(gross, BASE_SALARY_CAP);
  const bhtnBase = Math.min(gross, bhtnCap);

  const bhxh = Math.round(bhxhBase * 0.08);
  const bhyt = Math.round(bhxhBase * 0.015);
  const bhtn = Math.round(bhtnBase * 0.01);
  const totalInsurance = bhxh + bhyt + bhtn;

  const incomeBeforeTax = Math.max(0, gross - totalInsurance);
  const totalDeduction = PERSONAL_DEDUCTION + dependents * DEPENDENT_DEDUCTION;
  const taxableIncome = Math.max(0, incomeBeforeTax - totalDeduction);
  const pit = calcPIT(taxableIncome);
  const net = Math.max(0, incomeBeforeTax - pit);

  return {
    gross,
    net,
    bhxh,
    bhyt,
    bhtn,
    totalInsurance,
    incomeBeforeTax,
    taxableIncome,
    pit,
  };
}

function calculateNetToGross(targetNet: number, region: number, dependents: number) {
  let low = targetNet;
  let high = Math.max(targetNet * 1.8, targetNet + 50_000_000);
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2;
    const res = calculateGrossToNet(mid, region, dependents);
    if (res.net < targetNet) low = mid;
    else high = mid;
  }
  return calculateGrossToNet(Math.round(high), region, dependents);
}

const fmtVnd = (n: number) => `${Math.round(n).toLocaleString('vi-VN')} ₫`;

function toSlug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'ung-vien-viecai';
}

export const CareerToolsView: React.FC<CareerToolsViewProps> = ({
  companies = [],
  userProfile,
  candidateApplications,
  interviewSchedules,
  userCVs = [],
  assessments = [],
  jobs = [],
  initialTab,
  onRequireAuth,
  onGoToJobs,
}) => {
  const [tab, setTab] = useState<CareerToolsTab>(initialTab || 'salary');

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  // Salary Calculator State
  const [calcMode, setCalcMode] = useState<'gross_to_net' | 'net_to_gross'>('gross_to_net');
  const [salaryInputM, setSalaryInputM] = useState<number>(45);
  const [region, setRegion] = useState<number>(1);
  const [dependents, setDependents] = useState<number>(0);

  // Dual Offer Comparator State
  const [offerA, setOfferA] = useState({ name: 'Offer A (SaigonCloud)', grossM: 48, bonusMonths: 14, allowanceM: 1.5 });
  const [offerB, setOfferB] = useState({ name: 'Offer B (VietPay)', grossM: 52, bonusMonths: 13, allowanceM: 1.0 });

  // AI Salary Negotiation Coach State
  const [negRole, setNegRole] = useState(userProfile?.headline || 'Senior Frontend Engineer');
  const [negExp, setNegExp] = useState(userProfile?.experienceYears || 4);
  const [negCurrentM, setNegCurrentM] = useState(38);
  const [negOfferedM, setNegOfferedM] = useState(48);
  const [negLoading, setNegLoading] = useState(false);
  const [negResult, setNegResult] = useState<SalaryNegotiationResult | null>(null);
  const [negError, setNegError] = useState<string | null>(null);

  // Vietnam Labor Finance Suite State (OT, BHTN, 13th Month)
  const [otBaseGrossM, setOtBaseGrossM] = useState<number>(35);
  const [workDaysMonth, setWorkDaysMonth] = useState<number>(22);
  const [otWeekdayHrs, setOtWeekdayHrs] = useState<number>(10);
  const [otWeekendHrs, setOtWeekendHrs] = useState<number>(6);
  const [otHolidayHrs, setOtHolidayHrs] = useState<number>(0);
  const [otNightExtraHrs, setOtNightExtraHrs] = useState<number>(4);

  const [bhtnAvgSalaryM, setBhtnAvgSalaryM] = useState<number>(28);
  const [bhtnMonthsPaid, setBhtnMonthsPaid] = useState<number>(48);
  const [bhtnRegion, setBhtnRegion] = useState<number>(1);

  const [bonusGrossM, setBonusGrossM] = useState<number>(40);
  const [bonusMonthsWorked, setBonusMonthsWorked] = useState<number>(9);
  const [bonusMultiplier, setBonusMultiplier] = useState<number>(1.0);

  // AI Labor Contract Auditor State
  const [contractText, setContractText] = useState<string>('');
  const [contractLoading, setContractLoading] = useState(false);
  const [contractResult, setContractResult] = useState<ContractReviewResult | null>(null);
  const [contractError, setContractError] = useState<string | null>(null);

  // Skill Passport State
  const [copiedPassport, setCopiedPassport] = useState(false);
  const [openToWorkPublic, setOpenToWorkPublic] = useState(true);

  // Career Roadmap State
  const [currentRole, setCurrentRole] = useState(userProfile?.headline || 'Middle Frontend Developer');
  const [targetRole, setTargetRole] = useState('Staff / Lead Frontend Architect');
  const [skillsInput, setSkillsInput] = useState(
    (userProfile?.skills?.length ? userProfile.skills : ['React', 'TypeScript', 'Tailwind CSS', 'REST API']).join(', ')
  );
  const [expYears, setExpYears] = useState(userProfile?.experienceYears || 3);
  const [roadmapLoading, setRoadmapLoading] = useState(false);
  const [roadmap, setRoadmap] = useState<CareerRoadmapResult | null>(null);
  const [roadmapError, setRoadmapError] = useState<string | null>(null);

  // Offer Journal & Total Comp Comparator (persisted in localStorage)
  const [offerJournal, setOfferJournal] = useState<OfferJournalItem[]>(() => {
    try {
      const raw = localStorage.getItem('viecai-offer-journal');
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_OFFER_JOURNAL;
    } catch {
      return DEFAULT_OFFER_JOURNAL;
    }
  });
  const [newOfferCompany, setNewOfferCompany] = useState('');
  const [newOfferRole, setNewOfferRole] = useState('');
  const [newOfferGross, setNewOfferGross] = useState(45);
  const [newOfferMonths, setNewOfferMonths] = useState(13);
  const [newOfferBonus, setNewOfferBonus] = useState(25);
  const [newOfferAllowance, setNewOfferAllowance] = useState(2);
  const [newOfferEsop, setNewOfferEsop] = useState(0);
  const [newOfferRemote, setNewOfferRemote] = useState(2);
  const [newOfferCulture, setNewOfferCulture] = useState(4.3);

  useEffect(() => {
    try {
      localStorage.setItem('viecai-offer-journal', JSON.stringify(offerJournal));
    } catch {
      // ignore storage quota errors
    }
  }, [offerJournal]);

  // Incognito Job Search Privacy State (persisted in localStorage)
  const [incognito, setIncognito] = useState<IncognitoSettings>(() => {
    try {
      const raw = localStorage.getItem('viecai-incognito-settings');
      const parsed = raw ? JSON.parse(raw) : null;
      return parsed && typeof parsed === 'object' ? { ...DEFAULT_INCOGNITO, ...parsed } : DEFAULT_INCOGNITO;
    } catch {
      return DEFAULT_INCOGNITO;
    }
  });
  const [blockInput, setBlockInput] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem('viecai-incognito-settings', JSON.stringify(incognito));
    } catch {
      // ignore storage quota errors
    }
  }, [incognito]);

  const evaluatedOffers = useMemo(() => {
    return offerJournal.map((o) => {
      const monthlyCalc = calculateGrossToNet(o.monthlyGrossM * 1_000_000, region, dependents);
      const baseAnnualGross = o.monthlyGrossM * 1_000_000 * o.salaryMonths;
      const annualAllowances = o.monthlyAllowanceM * 1_000_000 * 12;
      const annualBonusVnd = o.annualBonusM * 1_000_000;
      const annualEsopVnd = o.annualEsopM * 1_000_000;
      const totalAnnualGross = baseAnnualGross + annualBonusVnd + annualAllowances + annualEsopVnd;
      // Marginal PIT estimate on extra months + bonus
      const extraTaxableCash = Math.max(0, o.salaryMonths - 12) * o.monthlyGrossM * 1_000_000 + annualBonusVnd;
      const extraPit = Math.round(extraTaxableCash * 0.2);
      const totalAnnualNetCash = Math.round(
        monthlyCalc.net * 12 + Math.max(0, extraTaxableCash - extraPit) + annualAllowances
      );
      const totalCompWithEsop = totalAnnualNetCash + annualEsopVnd;
      return {
        ...o,
        monthlyNet: monthlyCalc.net,
        totalAnnualGross,
        totalAnnualNetCash,
        totalCompWithEsop,
        avgMonthlyNetCash: Math.round(totalAnnualNetCash / 12),
      };
    });
  }, [offerJournal, region, dependents]);

  const bestOfferId = useMemo(() => {
    if (evaluatedOffers.length === 0) return null;
    return [...evaluatedOffers].sort((a, b) => b.totalCompWithEsop - a.totalCompWithEsop)[0].id;
  }, [evaluatedOffers]);

  const handleAddOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOfferCompany.trim() || !newOfferRole.trim()) return;
    const item: OfferJournalItem = {
      id: `offer_${Date.now()}`,
      companyName: newOfferCompany.trim(),
      roleTitle: newOfferRole.trim(),
      monthlyGrossM: Math.max(5, Number(newOfferGross) || 30),
      salaryMonths: Math.max(12, Number(newOfferMonths) || 13),
      annualBonusM: Math.max(0, Number(newOfferBonus) || 0),
      monthlyAllowanceM: Math.max(0, Number(newOfferAllowance) || 0),
      annualEsopM: Math.max(0, Number(newOfferEsop) || 0),
      remoteDaysPerWeek: Math.min(5, Math.max(0, Number(newOfferRemote) || 0)),
      cultureScore: Math.min(5, Math.max(1, Number(newOfferCulture) || 4)),
      notes: 'Vừa thêm vào Nhật ký Offer ViecAi.asia',
    };
    setOfferJournal((prev) => [...prev.slice(0, 3), item]);
    setNewOfferCompany('');
    setNewOfferRole('');
  };

  const handleAddBlockedCompany = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setIncognito((prev) => {
      if (prev.blockedCompanies.some((c) => c.toLowerCase() === clean.toLowerCase())) return prev;
      return { ...prev, blockedCompanies: [...prev.blockedCompanies, clean] };
    });
    setBlockInput('');
  };

  const salaryBreakdown = useMemo(() => {
    const vnd = Math.max(0, Number(salaryInputM) || 0) * 1_000_000;
    return calcMode === 'gross_to_net'
      ? calculateGrossToNet(vnd, region, dependents)
      : calculateNetToGross(vnd, region, dependents);
  }, [calcMode, salaryInputM, region, dependents]);

  const offerComparison = useMemo(() => {
    const netA = calculateGrossToNet(offerA.grossM * 1_000_000, region, dependents).net;
    const netB = calculateGrossToNet(offerB.grossM * 1_000_000, region, dependents).net;
    const annualA = netA * offerA.bonusMonths + offerA.allowanceM * 1_000_000 * 12;
    const annualB = netB * offerB.bonusMonths + offerB.allowanceM * 1_000_000 * 12;
    return { netA, netB, annualA, annualB, diff: annualB - annualA };
  }, [offerA, offerB, region, dependents]);

  // OT Calculation per Vietnam Labor Code 2019 (Art. 98) & PIT exemption (Art. 3 Circular 111)
  const otCalc = useMemo(() => {
    const hourlyRate = (Math.max(0, otBaseGrossM) * 1_000_000) / Math.max(1, workDaysMonth * 8);
    const weekdayPay = otWeekdayHrs * hourlyRate * 1.5;
    const weekendPay = otWeekendHrs * hourlyRate * 2.0;
    const holidayPay = otHolidayHrs * hourlyRate * 3.0;
    const nightBonus = otNightExtraHrs * hourlyRate * 0.5; // +30% night +20% OT night differential
    const totalOT = weekdayPay + weekendPay + holidayPay + nightBonus;
    const basePartTaxable = (otWeekdayHrs + otWeekendHrs + otHolidayHrs) * hourlyRate;
    const taxExemptPart = Math.max(0, totalOT - basePartTaxable);
    return { hourlyRate, weekdayPay, weekendPay, holidayPay, nightBonus, totalOT, basePartTaxable, taxExemptPart };
  }, [otBaseGrossM, workDaysMonth, otWeekdayHrs, otWeekendHrs, otHolidayHrs, otNightExtraHrs]);

  // BHTN Calculation (Vietnam Employment Law)
  const bhtnCalc = useMemo(() => {
    const minWage = REGION_MIN_WAGE[bhtnRegion]?.minWage || 4_960_000;
    const monthlyCap = minWage * 5;
    const rawMonthly = Math.max(0, bhtnAvgSalaryM) * 1_000_000 * 0.6;
    const monthlyBenefit = Math.min(rawMonthly, monthlyCap);
    let eligibleMonths = 0;
    if (bhtnMonthsPaid >= 12) {
      if (bhtnMonthsPaid <= 36) eligibleMonths = 3;
      else eligibleMonths = Math.min(12, 3 + Math.floor((bhtnMonthsPaid - 36) / 12));
    }
    const totalBenefit = monthlyBenefit * eligibleMonths;
    return { monthlyCap, monthlyBenefit, eligibleMonths, totalBenefit };
  }, [bhtnAvgSalaryM, bhtnMonthsPaid, bhtnRegion]);

  // 13th Month Bonus Prorata & Marginal PIT estimate
  const bonusCalc = useMemo(() => {
    const clampedMonths = Math.min(12, Math.max(0, bonusMonthsWorked));
    const grossBonus = Math.round(
      Math.max(0, bonusGrossM) * 1_000_000 * (clampedMonths / 12) * Math.max(0, bonusMultiplier)
    );
    const normalMonth = calculateGrossToNet(Math.max(0, bonusGrossM) * 1_000_000, region, dependents);
    const bonusMonthTax = calcPIT(normalMonth.taxableIncome + grossBonus);
    const extraPit = Math.max(0, bonusMonthTax - normalMonth.pit);
    const netBonus = Math.max(0, grossBonus - extraPit);
    return { grossBonus, extraPit, netBonus };
  }, [bonusGrossM, bonusMonthsWorked, bonusMultiplier, region, dependents]);

  const handleNegotiateAI = async () => {
    setNegError(null);
    setNegLoading(true);
    try {
      const res = await negotiateSalaryWithAI({
        role: negRole,
        experienceYears: negExp,
        city: region === 1 ? 'TP. Hồ Chí Minh / Hà Nội' : 'Đà Nẵng / Tỉnh thành khác',
        currentGross: negCurrentM,
        offeredGross: negOfferedM,
        skills: skillsInput,
      });
      setNegResult(res);
    } catch (err) {
      setNegError(err instanceof Error ? err.message : 'Không thể phân tích chiến lược đàm phán.');
    } finally {
      setNegLoading(false);
    }
  };

  const handleAuditContract = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contractText.trim()) {
      setContractError('Vui lòng dán nội dung Hợp đồng hoặc nhấn "Dùng mẫu hợp đồng thử việc" để kiểm tra.');
      return;
    }
    setContractError(null);
    setContractLoading(true);
    try {
      const res = await reviewLaborContractWithAI({
        contractText: contractText.trim(),
        role: userProfile?.headline || 'Chuyên viên / Kỹ sư',
        grossSalaryM: Math.max(10, Number(salaryInputM) || 45),
      });
      setContractResult(res);
    } catch (err) {
      setContractError(err instanceof Error ? err.message : 'Không thể phân tích hợp đồng lúc này.');
    } finally {
      setContractLoading(false);
    }
  };

  const handleGenerateRoadmap = async (e: React.FormEvent) => {
    e.preventDefault();
    setRoadmapError(null);
    setRoadmapLoading(true);
    try {
      const skills = skillsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await generateCareerRoadmap({
        currentRole,
        targetRole,
        currentSkills: skills,
        experienceYears: expYears,
      });
      setRoadmap(res);
    } catch (err) {
      setRoadmapError(err instanceof Error ? err.message : 'Không thể lập lộ trình sự nghiệp AI.');
    } finally {
      setRoadmapLoading(false);
    }
  };

  const passportSlug = toSlug(userProfile?.displayName || 'nguyen-minh-khoi');
  const passportUrl = `https://viecai.asia/u/${passportSlug}`;
  const latestCV = userCVs[0];
  const passportSkills =
    userProfile?.skills?.length
      ? userProfile.skills
      : latestCV?.skills?.length
        ? latestCV.skills
        : ['React', 'TypeScript', 'Node.js', 'System Design', 'Tailwind CSS'];

  const handleCopyPassportLink = () => {
    navigator.clipboard?.writeText(passportUrl).catch(() => {});
    setCopiedPassport(true);
    window.setTimeout(() => setCopiedPassport(false), 2000);
  };

  const kanbanColumns: {
    key: string;
    title: string;
    statuses: ApplicationRecord['status'][];
  }[] = [
    { key: 'pending', title: 'Đã nộp hồ sơ', statuses: ['pending'] },
    { key: 'reviewing', title: 'HR đang xem xét', statuses: ['reviewing'] },
    { key: 'interview', title: 'Vòng phỏng vấn', statuses: ['interview'] },
    { key: 'final', title: 'Offer / Kết quả', statuses: ['offered', 'rejected'] },
  ];

  const tabs: { id: CareerToolsTab; label: string; icon: React.ReactNode }[] = [
    { id: 'salary', label: 'Gross ↔ Net', icon: <Calculator className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" /> },
    { id: 'radar', label: 'Radar Lương P90', icon: <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> },
    { id: 'qr-portfolio', label: 'Thẻ QR & Portfolio', icon: <QrCode className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" /> },
    { id: 'offers', label: `So sánh Offer (${offerJournal.length})`, icon: <Scale className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" /> },
    { id: 'incognito', label: incognito.enabled ? 'Ẩn danh (Bật)' : 'Ẩn danh', icon: <EyeOff className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" /> },
    { id: 'labor-finance', label: 'OT · BHTN · Tháng 13', icon: <Coins className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" /> },
    { id: 'contract', label: 'Soi Hợp đồng AI', icon: <FileWarning className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" /> },
    { id: 'passport', label: 'Skill Passport', icon: <BadgeCheck className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" /> },
    { id: 'roadmap', label: 'Lộ trình AI', icon: <Compass className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" /> },
    { id: 'kanban', label: `Kanban (${candidateApplications.length})`, icon: <KanbanSquare className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400" /> },
  ];

  return (
    <div className="space-y-8">
      {/* Header & Segmented Switch */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-100">
            Bộ Công cụ Sự nghiệp, Pháp lý & Tài chính AI
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Quy đổi Gross ↔ Net, tính OT/BHTN/Thưởng tháng 13 chuẩn luật VN, soi điều khoản Hợp đồng lao động bằng AI và chia sẻ Skill Passport xác thực.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg self-start">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'bg-white dark:bg-[#0D1424] text-blue-700 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Gross <-> Net + Dual Offer + AI Negotiation */}
      {tab === 'salary' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Calculator Inputs */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Quy đổi lương chuẩn Việt Nam</h2>
                <button
                  type="button"
                  onClick={() =>
                    setCalcMode((m) => (m === 'gross_to_net' ? 'net_to_gross' : 'gross_to_net'))
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  {calcMode === 'gross_to_net' ? 'Gross → Net' : 'Net → Gross'}
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    {calcMode === 'gross_to_net' ? 'Thu nhập Gross (Triệu VNĐ / tháng)' : 'Lương thực nhận Net mong muốn (Triệu VNĐ)'}
                  </label>
                  <input
                    type="number"
                    min={5}
                    max={500}
                    step={0.5}
                    value={salaryInputM}
                    onChange={(e) => setSalaryInputM(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-lg font-bold font-mono tabular-nums bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-600"
                  />
                  <div className="flex items-center gap-2 mt-2">
                    {[20, 35, 50, 75].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setSalaryInputM(preset)}
                        className="px-2.5 py-1 text-xs font-mono bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-md cursor-pointer"
                      >
                        {preset} Tr
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Vùng lương tối thiểu</label>
                    <select
                      value={region}
                      onChange={(e) => setRegion(Number(e.target.value))}
                      className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      {Object.entries(REGION_MIN_WAGE).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Số người phụ thuộc</label>
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={dependents}
                      onChange={(e) => setDependents(Math.max(0, Number(e.target.value)))}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Áp dụng mức giảm trừ bản thân 11 triệu VNĐ, mỗi người phụ thuộc 4,4 triệu VNĐ, trần đóng BHXH/BHYT 46,8 triệu VNĐ và biểu thuế TNCN lũy tiến 7 bậc.
              </div>
            </div>

            {/* Calculation Breakdown */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Lương Gross hàng tháng</div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {fmtVnd(salaryBreakdown.gross)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Lương thực nhận (Net)</div>
                  <div className="text-2xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-0.5">
                    {fmtVnd(salaryBreakdown.net)}
                  </div>
                </div>
              </div>

              <table className="w-full text-sm">
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr>
                    <td className="py-2 text-slate-600 dark:text-slate-300">Bảo hiểm xã hội (8%)</td>
                    <td className="py-2 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">-{fmtVnd(salaryBreakdown.bhxh)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-600 dark:text-slate-300">Bảo hiểm y tế (1,5%)</td>
                    <td className="py-2 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">-{fmtVnd(salaryBreakdown.bhyt)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-600 dark:text-slate-300">Bảo hiểm thất nghiệp (1%)</td>
                    <td className="py-2 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">-{fmtVnd(salaryBreakdown.bhtn)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 text-slate-600 dark:text-slate-300">Thu nhập tính thuế TNCN</td>
                    <td className="py-2 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">{fmtVnd(salaryBreakdown.taxableIncome)}</td>
                  </tr>
                  <tr>
                    <td className="py-2 font-semibold text-slate-800 dark:text-slate-100">Thuế thu nhập cá nhân (TNCN)</td>
                    <td className="py-2 text-right font-mono tabular-nums font-bold text-red-700 dark:text-red-400">-{fmtVnd(salaryBreakdown.pit)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Dual Offer Comparator + AI Negotiation Coach */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">So sánh tổng thu nhập năm (Offer A vs Offer B)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg space-y-2.5">
                  <input
                    type="text"
                    value={offerA.name}
                    onChange={(e) => setOfferA((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-2.5 py-1.5 text-xs font-bold bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-md"
                  />
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <label className="space-y-1">
                      <span className="text-slate-500 dark:text-slate-400">Gross (Tr)</span>
                      <input
                        type="number"
                        value={offerA.grossM}
                        onChange={(e) => setOfferA((p) => ({ ...p, grossM: Number(e.target.value) }))}
                        className="w-full px-2 py-1.5 font-mono bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-500 dark:text-slate-400">Số tháng/năm</span>
                      <input
                        type="number"
                        value={offerA.bonusMonths}
                        onChange={(e) => setOfferA((p) => ({ ...p, bonusMonths: Number(e.target.value) }))}
                        className="w-full px-2 py-1.5 font-mono bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-md"
                      />
                    </label>
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
                    <div className="text-slate-500 dark:text-slate-400">Tổng thực nhận / năm</div>
                    <div className="text-base font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                      {fmtVnd(offerComparison.annualA)}
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg space-y-2.5">
                  <input
                    type="text"
                    value={offerB.name}
                    onChange={(e) => setOfferB((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-2.5 py-1.5 text-xs font-bold bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-md"
                  />
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <label className="space-y-1">
                      <span className="text-slate-500 dark:text-slate-400">Gross (Tr)</span>
                      <input
                        type="number"
                        value={offerB.grossM}
                        onChange={(e) => setOfferB((p) => ({ ...p, grossM: Number(e.target.value) }))}
                        className="w-full px-2 py-1.5 font-mono bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-md"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-slate-500 dark:text-slate-400">Số tháng/năm</span>
                      <input
                        type="number"
                        value={offerB.bonusMonths}
                        onChange={(e) => setOfferB((p) => ({ ...p, bonusMonths: Number(e.target.value) }))}
                        className="w-full px-2 py-1.5 font-mono bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-md"
                      />
                    </label>
                  </div>
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-xs">
                    <div className="text-slate-500 dark:text-slate-400">Tổng thực nhận / năm</div>
                    <div className="text-base font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {fmtVnd(offerComparison.annualB)}
                    </div>
                  </div>
                </div>
              </div>
              <div className="text-xs font-medium text-slate-700 dark:text-slate-200 bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/70 dark:border-emerald-800/60 rounded-lg px-3.5 py-2.5">
                Chênh lệch thực nhận mỗi năm:{' '}
                <strong className="font-mono text-emerald-800 dark:text-emerald-300">
                  {offerComparison.diff >= 0
                    ? `${offerB.name} cao hơn ${fmtVnd(offerComparison.diff)}`
                    : `${offerA.name} cao hơn ${fmtVnd(Math.abs(offerComparison.diff))}`}
                </strong>
              </div>
            </div>

            {/* AI Salary Negotiation Coach */}
            <div className="lg:col-span-6 viecai-hero-surface text-white border border-slate-800 rounded-xl p-6 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold">Trợ lý AI Đàm phán lương (Negotiation Coach)</h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Nhận định mặt bằng lương thị trường VN và soạn sẵn mẫu phản hồi đàm phán khéo léo với HR.
                  </p>
                </div>
                <Sparkles className="w-5 h-5 text-amber-400 shrink-0" />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                <input
                  type="text"
                  value={negRole}
                  onChange={(e) => setNegRole(e.target.value)}
                  placeholder="Vị trí"
                  className="col-span-2 px-3 py-2 bg-slate-900/90 border border-slate-700 rounded-lg text-white"
                />
                <input
                  type="number"
                  value={negCurrentM}
                  onChange={(e) => setNegCurrentM(Number(e.target.value))}
                  placeholder="Hiện tại (Tr)"
                  className="px-3 py-2 font-mono bg-slate-900/90 border border-slate-700 rounded-lg text-white"
                />
                <input
                  type="number"
                  value={negOfferedM}
                  onChange={(e) => setNegOfferedM(Number(e.target.value))}
                  placeholder="Offer (Tr)"
                  className="px-3 py-2 font-mono bg-slate-900/90 border border-slate-700 rounded-lg text-white"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <label className="text-xs text-slate-300 flex items-center gap-2">
                  Kinh nghiệm:
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={negExp}
                    onChange={(e) => setNegExp(Number(e.target.value))}
                    className="w-16 px-2 py-1 font-mono bg-slate-900/90 border border-slate-700 rounded text-white"
                  />
                  năm
                </label>
                <button
                  type="button"
                  onClick={handleNegotiateAI}
                  disabled={negLoading}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-lg disabled:opacity-60 cursor-pointer"
                >
                  {negLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5 text-amber-300" />}
                  {negLoading ? 'Đang tư vấn...' : 'Lập chiến lược đàm phán AI'}
                </button>
              </div>

              {negError && <div className="text-xs text-red-300">{negError}</div>}

              {negResult && (
                <div className="bg-slate-900/90 border border-slate-700 rounded-lg p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-300">Mức đề xuất hợp lý:</span>
                    <span className="font-mono font-bold text-amber-300">{negResult.recommendedAskGross}</span>
                  </div>
                  <p className="text-slate-200 leading-relaxed">{negResult.marketAssessment}</p>
                  <div className="p-3 bg-slate-950 rounded-md text-slate-200 italic leading-relaxed">
                    “{negResult.negotiationScript}”
                  </div>
                  <ul className="space-y-1 text-slate-300">
                    {negResult.tactics.map((t, i) => (
                      <li key={i}>• {t}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Vietnam Labor Finance Suite (OT + BHTN + 13th Month Bonus) */}
      {tab === 'labor-finance' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Card 1: OT Calculator */}
          <div className="lg:col-span-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Tính lương làm thêm giờ (OT) & Miễn thuế TNCN
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Theo Điều 98 Bộ luật Lao động 2019: 150% ngày thường, 200% cuối tuần, 300% lễ Tết. Phần chênh lệch OT được miễn thuế TNCN.
                </p>
              </div>
              <Clock className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Lương Gross (Tr)</span>
                <input
                  type="number"
                  min={5}
                  value={otBaseGrossM}
                  onChange={(e) => setOtBaseGrossM(Number(e.target.value))}
                  className="w-full px-3 py-2 font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">Ngày công chuẩn</span>
                <input
                  type="number"
                  min={18}
                  max={28}
                  value={workDaysMonth}
                  onChange={(e) => setWorkDaysMonth(Number(e.target.value))}
                  className="w-full px-3 py-2 font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">OT ngày thường (h)</span>
                <input
                  type="number"
                  min={0}
                  value={otWeekdayHrs}
                  onChange={(e) => setOtWeekdayHrs(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">OT cuối tuần (h)</span>
                <input
                  type="number"
                  min={0}
                  value={otWeekendHrs}
                  onChange={(e) => setOtWeekendHrs(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">OT Lễ / Tết (h)</span>
                <input
                  type="number"
                  min={0}
                  value={otHolidayHrs}
                  onChange={(e) => setOtHolidayHrs(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </label>
              <label className="space-y-1">
                <span className="font-semibold text-slate-700 dark:text-slate-300">OT ban đêm 22h-6h (h)</span>
                <input
                  type="number"
                  min={0}
                  value={otNightExtraHrs}
                  onChange={(e) => setOtNightExtraHrs(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </label>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Đơn giá 1 giờ công chuẩn:</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white">{fmtVnd(otCalc.hourlyRate)}/h</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Tổng tiền OT nhận được:</span>
                <span className="font-mono text-base font-extrabold text-emerald-700 dark:text-emerald-400">
                  {fmtVnd(otCalc.totalOT)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700">
                <span className="text-slate-600 dark:text-slate-300">Phần chênh lệch OT miễn thuế TNCN:</span>
                <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">{fmtVnd(otCalc.taxExemptPart)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 dark:text-slate-300">Phần tính vào thu nhập chịu thuế:</span>
                <span className="font-mono text-slate-700 dark:text-slate-300">{fmtVnd(otCalc.basePartTaxable)}</span>
              </div>
            </div>
          </div>

          {/* Card 2: BHTN + 13th Month Bonus */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Tính Bảo hiểm Thất nghiệp (BHTN)
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Lương đóng BHTN 6T cuối (Tr)</span>
                  <input
                    type="number"
                    min={4}
                    value={bhtnAvgSalaryM}
                    onChange={(e) => setBhtnAvgSalaryM(Number(e.target.value))}
                    className="w-full px-3 py-2 font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Tổng số tháng đã đóng</span>
                  <input
                    type="number"
                    min={0}
                    max={240}
                    value={bhtnMonthsPaid}
                    onChange={(e) => setBhtnMonthsPaid(Math.max(0, Number(e.target.value)))}
                    className="w-full px-3 py-2 font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Vùng lương tối thiểu</span>
                  <select
                    value={bhtnRegion}
                    onChange={(e) => setBhtnRegion(Number(e.target.value))}
                    className="w-full px-2.5 py-2 bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    {[1, 2, 3, 4].map((r) => (
                      <option key={r} value={r}>Vùng {r}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-3 gap-3 p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs">
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Hưởng mỗi tháng (60%)</div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">{fmtVnd(bhtnCalc.monthlyBenefit)}</div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Số tháng được hưởng</div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">{bhtnCalc.eligibleMonths} tháng</div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400">Tổng trợ cấp nhận</div>
                  <div className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400 mt-0.5">{fmtVnd(bhtnCalc.totalBenefit)}</div>
                </div>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Trần hưởng tối đa bằng 5 lần lương tối thiểu vùng ({fmtVnd(bhtnCalc.monthlyCap)}/tháng). Nộp hồ sơ trong vòng 03 tháng kể từ ngày chấm dứt HĐLĐ.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Tính Thưởng tháng 13 (Prorata) & Thuế phát sinh
              </h2>
              <div className="grid grid-cols-3 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Lương Gross (Tr)</span>
                  <input
                    type="number"
                    min={5}
                    value={bonusGrossM}
                    onChange={(e) => setBonusGrossM(Number(e.target.value))}
                    className="w-full px-3 py-2 font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Số tháng làm/năm</span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={bonusMonthsWorked}
                    onChange={(e) => setBonusMonthsWorked(Math.min(12, Math.max(1, Number(e.target.value))))}
                    className="w-full px-3 py-2 font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Hệ số thưởng</span>
                  <input
                    type="number"
                    step={0.1}
                    min={0.5}
                    max={6}
                    value={bonusMultiplier}
                    onChange={(e) => setBonusMultiplier(Number(e.target.value))}
                    className="w-full px-3 py-2 font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-3 p-4 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/80 dark:border-emerald-800/60 rounded-xl text-xs">
                <div>
                  <div className="text-slate-600 dark:text-slate-400">Thưởng Gross</div>
                  <div className="font-mono font-bold text-slate-900 dark:text-white mt-0.5">{fmtVnd(bonusCalc.grossBonus)}</div>
                </div>
                <div>
                  <div className="text-slate-600 dark:text-slate-400">Thuế TNCN tạm khấu trừ</div>
                  <div className="font-mono font-bold text-red-700 dark:text-red-400 mt-0.5">-{fmtVnd(bonusCalc.extraPit)}</div>
                </div>
                <div>
                  <div className="text-slate-600 dark:text-slate-400">Thưởng thực nhận (Net)</div>
                  <div className="font-mono font-extrabold text-emerald-700 dark:text-emerald-400 mt-0.5">{fmtVnd(bonusCalc.netBonus)}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: AI Vietnam Labor Contract & Offer Letter Auditor */}
      {tab === 'contract' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleAuditContract}
            className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Soi Hợp đồng Lao động & Offer bằng AI
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Phát hiện ngay điều khoản bất lợi (lương thử việc &lt;85%, phạt bồi hoàn đào tạo, non-compete quá rộng, đóng BHXH lương tối thiểu) theo Bộ luật Lao động 2019.
                </p>
              </div>
              <ShieldAlert className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
            </div>

            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nội dung Offer Letter / Hợp đồng
              </label>
              <button
                type="button"
                onClick={() => {
                  setContractText(SAMPLE_VIETNAM_CONTRACT);
                  setContractError(null);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                Dùng mẫu hợp đồng thử việc
              </button>
            </div>

            <textarea
              rows={11}
              value={contractText}
              onChange={(e) => setContractText(e.target.value)}
              placeholder="Dán các điều khoản về lương thử việc, mức đóng BHXH, thời gian báo trước, điều khoản không cạnh tranh (Non-compete), phạt hợp đồng..."
              className="w-full px-3.5 py-2.5 text-xs leading-relaxed bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-600"
            />

            {contractError && (
              <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300">
                {contractError}
              </div>
            )}

            <button
              type="submit"
              disabled={contractLoading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              {contractLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-300" />}
              {contractLoading ? 'AI đang đối chiếu Bộ luật Lao động 2019...' : 'Soi điều khoản rủi ro bằng AI'}
            </button>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Lưu ý: Kết quả mang tính tham khảo nhanh trước khi đàm phán với HR và không thay thế tư vấn luật sư chuyên biệt.
            </p>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            {!contractResult ? (
              <div className="py-16 text-center space-y-3">
                <FileWarning className="w-10 h-10 text-emerald-700 dark:text-emerald-400 mx-auto" />
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Bảo vệ quyền lợi trước khi đặt bút ký Offer
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                  Nhấn “Dùng mẫu hợp đồng thử việc” hoặc dán Offer Letter của bạn vào cột trái để AI chỉ rõ từng điều khoản có nguy cơ trái Luật Lao động 2019 và cách hỏi lại HR khéo léo.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Chỉ số an toàn pháp lý</div>
                    <div
                      className={`text-3xl font-extrabold font-mono tabular-nums mt-0.5 ${
                        contractResult.safetyScore >= 75
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : contractResult.safetyScore >= 50
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {contractResult.safetyScore}/100
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-300 max-w-md leading-relaxed">
                    {contractResult.overallVerdict}
                  </p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                    Cảnh báo điều khoản rủi ro ({contractResult.redFlags.length})
                  </h3>
                  {contractResult.redFlags.map((flag, idx) => (
                    <div
                      key={idx}
                      className="p-4 bg-red-50/60 dark:bg-red-950/25 border border-red-200 dark:border-red-900/60 rounded-xl space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-slate-900 dark:text-white">{flag.clause}</span>
                        <span
                          className={`font-mono font-bold uppercase text-[10px] ${
                            flag.risk === 'high'
                              ? 'text-red-700 dark:text-red-400'
                              : flag.risk === 'medium'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          Mức rủi ro: {flag.risk === 'high' ? 'Cao' : flag.risk === 'medium' ? 'Trung bình' : 'Thấp'}
                        </span>
                      </div>
                      <div className="text-slate-600 dark:text-slate-400 font-medium">
                        Căn cứ: {flag.lawReference}
                      </div>
                      <p className="text-slate-800 dark:text-slate-200 leading-relaxed">
                        <strong>Gợi ý trao đổi HR:</strong> {flag.suggestion}
                      </p>
                    </div>
                  ))}
                </div>

                {contractResult.positivePoints.length > 0 && (
                  <div className="space-y-1.5 text-xs">
                    <h3 className="font-bold text-emerald-800 dark:text-emerald-400">Điểm minh bạch & có lợi cho ứng viên</h3>
                    <ul className="space-y-1 text-slate-700 dark:text-slate-300">
                      {contractResult.positivePoints.map((pt, i) => (
                        <li key={i} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {contractResult.negotiationChecklist.length > 0 && (
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1.5 text-xs">
                    <h3 className="font-bold text-slate-900 dark:text-white">Checklist cần xác nhận bằng văn bản trước khi ký</h3>
                    <ul className="list-disc pl-4 space-y-1 text-slate-700 dark:text-slate-300">
                      {contractResult.negotiationChecklist.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: Verified Skill Passport (viecai.asia/u/slug) */}
      {tab === 'passport' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Liên kết Hồ sơ Năng lực Xác thực (ViecAi.asia Skill Passport)
              </div>
              <div className="text-xs font-mono text-blue-700 dark:text-blue-400">{passportUrl}</div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 mr-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={openToWorkPublic}
                  onChange={(e) => setOpenToWorkPublic(e.target.checked)}
                  className="accent-blue-700"
                />
                Sẵn sàng nhận Offer
              </label>
              <button
                type="button"
                onClick={handleCopyPassportLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                {copiedPassport ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedPassport ? 'Đã sao chép liên kết' : 'Sao chép link Passport'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                In / Xuất PDF
              </button>
            </div>
          </div>

          {/* Notion/Bento Skill Passport Preview Card */}
          <div className="viecai-card rounded-2xl overflow-hidden">
            <div className="viecai-hero-surface text-white p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-blue-600/25 border border-blue-400/40 flex items-center justify-center text-2xl font-extrabold text-amber-300">
                  {(userProfile?.displayName || 'MK').slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-extrabold tracking-tight">
                      {userProfile?.displayName || 'Nguyễn Minh Khôi'}
                    </h2>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                      <BadgeCheck className="w-4 h-4" />
                      Hồ sơ xác thực ViecAi.asia
                    </span>
                  </div>
                  <p className="text-sm text-slate-300 mt-0.5">
                    {userProfile?.headline || latestCV?.title || 'Senior Frontend & AI Product Engineer'}
                  </p>
                  <p className="text-xs text-slate-400 mt-1">
                    {userProfile?.location || 'TP. Hồ Chí Minh'} · {userProfile?.experienceYears || 4} năm kinh nghiệm ·{' '}
                    {openToWorkPublic ? 'Đang mở cơ hội phỏng vấn' : 'Chế độ riêng tư'}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 text-right border-t md:border-t-0 md:border-l border-slate-800 pt-4 md:pt-0 md:pl-6">
                <div>
                  <div className="text-[11px] text-slate-400">Chứng nhận năng lực</div>
                  <div className="text-2xl font-extrabold font-mono text-amber-300">
                    {assessments.length || 2}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Điểm CV ATS trung bình</div>
                  <div className="text-2xl font-extrabold font-mono text-white">
                    {latestCV?.atsScore || 91}/100
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 space-y-5">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Tóm tắt năng lực nổi bật
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {latestCV?.summary ||
                      'Kỹ sư sản phẩm có kinh nghiệm xây dựng hệ thống web hiệu năng cao bằng React, TypeScript và tích hợp AI thực chiến. Tập trung vào trải nghiệm người dùng mượt mà, kiến trúc sạch và kết quả kinh doanh đo lường được.'}
                  </p>
                </div>

                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                    Năng lực & Công nghệ cốt lõi
                  </h3>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    {passportSkills.join(' · ')}
                  </p>
                </div>

                {latestCV?.experiences && latestCV.experiences.length > 0 && (
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                      Kinh nghiệm thực chiến (trích từ CV chính)
                    </h3>
                    <div className="space-y-2.5">
                      {latestCV.experiences.slice(0, 3).map((exp, idx) => (
                        <div
                          key={idx}
                          className="text-xs text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 dark:text-white">
                              {exp.role} — {exp.company}
                            </span>
                            <span className="font-mono text-[11px] text-slate-500">{exp.period}</span>
                          </div>
                          <p className="leading-relaxed">{exp.highlights}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 space-y-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Kết quả kiểm chứng năng lực & Phỏng vấn AI
                </h3>
                {assessments.length > 0 ? (
                  <div className="space-y-2.5">
                    {assessments.slice(0, 4).map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">{item.topic}</div>
                          <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-0.5">
                            {item.levelBadge}
                          </div>
                        </div>
                        <div className="font-mono font-extrabold text-base text-slate-900 dark:text-white">
                          {item.score}/100
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">React & TypeScript Architecture</div>
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-0.5">
                          Mẫu minh họa · Hoàn thành bài test để gắn dấu xác thực
                        </div>
                      </div>
                      <div className="font-mono font-extrabold text-base text-slate-900 dark:text-white">92/100</div>
                    </div>
                    <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white">Phỏng vấn Video AI chuẩn STAR</div>
                        <div className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium mt-0.5">
                          Chưa thực hiện · Vào mục Đánh giá & Phỏng vấn
                        </div>
                      </div>
                      <div className="font-mono font-extrabold text-base text-slate-400">--/100</div>
                    </div>
                  </div>
                )}

                {!userProfile && (
                  <button
                    type="button"
                    onClick={onRequireAuth}
                    className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Đăng nhập để kích hoạt Skill Passport cá nhân
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: AI Skill Gap & Career Roadmap */}
      {tab === 'roadmap' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleGenerateRoadmap}
            className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
          >
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">Phân tích Skill Gap & Lộ trình thăng tiến AI</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Vị trí hiện tại</label>
              <input
                type="text"
                required
                value={currentRole}
                onChange={(e) => setCurrentRole(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Vị trí mục tiêu (6-12 tháng tới)</label>
              <input
                type="text"
                required
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Kỹ năng hiện có (cách nhau dấu phẩy)</label>
              <textarea
                rows={3}
                value={skillsInput}
                onChange={(e) => setSkillsInput(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Số năm kinh nghiệm</label>
              <input
                type="number"
                min={0}
                max={30}
                value={expYears}
                onChange={(e) => setExpYears(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>

            {roadmapError && (
              <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-lg text-xs text-red-700 dark:text-red-300">
                {roadmapError}
              </div>
            )}

            <button
              type="submit"
              disabled={roadmapLoading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              {roadmapLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              {roadmapLoading ? 'AI đang xây dựng lộ trình...' : 'Tạo lộ trình cá nhân hóa bằng AI'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            {!roadmap ? (
              <div className="py-12 text-center space-y-3">
                <Compass className="w-10 h-10 text-emerald-700 dark:text-emerald-400 mx-auto" />
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Sẵn sàng thiết kế lộ trình thăng tiến của bạn</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
                  Điền vai trò hiện tại, kỹ năng và mục tiêu ở cột trái — Gemini AI sẽ chấm mức độ sẵn sàng, chỉ ra kỹ năng còn thiếu và lập kế hoạch học tập kèm dự án thực tế.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="grid grid-cols-3 gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Độ sẵn sàng</div>
                    <div className="text-2xl font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {roadmap.readinessScore}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Thời gian dự kiến</div>
                    <div className="text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                      {roadmap.estimatedMonths} tháng
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Tiềm năng thu nhập</div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white mt-1">{roadmap.salaryUpside}</div>
                  </div>
                </div>

                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 mb-1.5">Kỹ năng trọng yếu cần bổ sung (Skill Gap)</h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300">{roadmap.missingSkills.join(' · ')}</p>
                </div>

                <div className="space-y-3">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">Lộ trình hành động theo giai đoạn</h3>
                  {roadmap.phases.map((phase, idx) => (
                    <div key={idx} className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{phase.title}</span>
                        <span className="text-xs font-mono text-emerald-700 dark:text-emerald-400 font-semibold">{phase.duration}</span>
                      </div>
                      <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">{phase.focus}</p>
                      <div className="text-xs text-slate-600 dark:text-slate-400 flex items-start gap-1.5 pt-1">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                        <span>
                          <strong>Sản phẩm / Portfolio mục tiêu:</strong> {phase.deliverable}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: Candidate Application Kanban Tracker */}
      {tab === 'kanban' && (
        <div className="space-y-6">
          {!userProfile ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-12 text-center space-y-4">
              <KanbanSquare className="w-10 h-10 text-emerald-700 dark:text-emerald-400 mx-auto" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Theo dõi hành trình ứng tuyển trực quan</h2>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                Đăng nhập 1 chạm để quản lý toàn bộ đơn ứng tuyển, điểm tương thích AI và lịch hẹn phỏng vấn theo bảng Kanban thời gian thực.
              </p>
              <button
                type="button"
                onClick={onRequireAuth}
                className="px-5 py-2.5 bg-blue-700 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 cursor-pointer"
              >
                Đăng nhập xem Kanban của bạn
              </button>
            </div>
          ) : (
            <>
              {/* Upcoming Scheduled Interviews Banner */}
              {interviewSchedules.length > 0 && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                    <CalendarClock className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    Lịch hẹn phỏng vấn sắp tới ({interviewSchedules.length})
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {interviewSchedules.map((sch) => (
                      <div key={sch.id} className="p-3.5 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 rounded-lg space-y-2 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white">{sch.jobTitle} — {sch.companyName}</div>
                            <div className="font-mono tabular-nums text-emerald-800 dark:text-emerald-300 font-semibold mt-0.5">{sch.scheduledAt}</div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <a
                              href={buildGoogleCalendarUrl({
                                title: sch.jobTitle,
                                companyName: sch.companyName,
                                candidateName: sch.candidateName,
                                scheduledAtText: sch.scheduledAt,
                                locationOrLink: sch.meetingLinkOrAddress,
                                notes: sch.notes,
                              })}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-1 bg-blue-700 hover:bg-blue-800 text-white font-semibold rounded-lg whitespace-nowrap"
                            >
                              <ExternalLink className="w-3 h-3" />
                              Google Cal
                            </a>
                            <button
                              type="button"
                              onClick={() =>
                                downloadInterviewIcs({
                                  title: sch.jobTitle,
                                  companyName: sch.companyName,
                                  candidateName: sch.candidateName,
                                  scheduledAtText: sch.scheduledAt,
                                  locationOrLink: sch.meetingLinkOrAddress,
                                  notes: sch.notes,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 bg-white dark:bg-[#0D1424] border border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300 font-semibold rounded-lg hover:bg-emerald-100/70 whitespace-nowrap cursor-pointer"
                            >
                              <Download className="w-3 h-3" />
                              .ics
                            </button>
                          </div>
                        </div>
                        <div className="text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                          {sch.mode === 'online_meet' ? <Video className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" /> : <MapPin className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />}
                          <span className="truncate">{sch.meetingLinkOrAddress}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 4-Column Kanban Board */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {kanbanColumns.map((col) => {
                  const items = candidateApplications.filter((a) => col.statuses.includes(a.status));
                  return (
                    <div key={col.key} className="bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 space-y-3 min-h-[260px]">
                      <div className="flex items-center justify-between px-1">
                        <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">{col.title}</h3>
                        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">{items.length}</span>
                      </div>
                      {items.length === 0 ? (
                        <div className="text-xs text-slate-400 text-center py-8">Chưa có hồ sơ ở bước này</div>
                      ) : (
                        <div className="space-y-2.5">
                          {items.map((app) => (
                            <div key={app.id} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-1.5">
                              <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">{app.jobTitle}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">{app.companyName}</div>
                              <div className="flex items-center justify-between pt-1.5 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                                <span className="font-mono tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                                  AI Match {app.aiMatchScore}%
                                </span>
                                <span className="text-slate-500 dark:text-slate-400">
                                  {app.status === 'offered'
                                    ? 'Nhận Offer'
                                    : app.status === 'rejected'
                                      ? 'Chưa phù hợp'
                                      : app.cvTitle}
                                </span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {candidateApplications.length === 0 && (
                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={onGoToJobs}
                    className="px-4 py-2 bg-blue-700 text-white text-xs font-semibold rounded-lg hover:bg-blue-800 cursor-pointer"
                  >
                    Khám phá & Ứng tuyển việc làm ngay
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* TAB: Offer Journal & Total Comp Comparator */}
      {tab === 'offers' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Add New Offer Form */}
            <form
              onSubmit={handleAddOffer}
              className="lg:col-span-4 viecai-card bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4"
            >
              <div>
                <h2 className="text-base font-bold text-slate-950 dark:text-white flex items-center gap-2">
                  <Scale className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  Thêm Offer vào Nhật ký so sánh
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Tự quy đổi lương Net + tháng 13 + thưởng KPI + ESOP để tính tổng thu nhập thực nhận cả năm (Total Comp).
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Công ty *</label>
                  <input
                    type="text"
                    required
                    value={newOfferCompany}
                    onChange={(e) => setNewOfferCompany(e.target.value)}
                    placeholder="VD: MoMo, Grab, Shopee..."
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Vị trí nhận việc *</label>
                  <input
                    type="text"
                    required
                    value={newOfferRole}
                    onChange={(e) => setNewOfferRole(e.target.value)}
                    placeholder="VD: Senior Backend Engineer"
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Lương Gross/tháng (Tr)</label>
                    <input
                      type="number"
                      min={5}
                      step={1}
                      value={newOfferGross}
                      onChange={(e) => setNewOfferGross(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Số tháng lương/năm</label>
                    <input
                      type="number"
                      min={12}
                      max={18}
                      step={0.5}
                      value={newOfferMonths}
                      onChange={(e) => setNewOfferMonths(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Thưởng KPI/Signing (Tr/năm)</label>
                    <input
                      type="number"
                      min={0}
                      step={5}
                      value={newOfferBonus}
                      onChange={(e) => setNewOfferBonus(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Phụ cấp/tháng (Tr)</label>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={newOfferAllowance}
                      onChange={(e) => setNewOfferAllowance(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">ESOP/năm (Tr)</label>
                    <input
                      type="number"
                      min={0}
                      step={10}
                      value={newOfferEsop}
                      onChange={(e) => setNewOfferEsop(Number(e.target.value))}
                      className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">WFH (ngày/tuần)</label>
                    <input
                      type="number"
                      min={0}
                      max={5}
                      value={newOfferRemote}
                      onChange={(e) => setNewOfferRemote(Number(e.target.value))}
                      className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">Văn hóa (1–5)</label>
                    <input
                      type="number"
                      min={1}
                      max={5}
                      step={0.1}
                      value={newOfferCulture}
                      onChange={(e) => setNewOfferCulture(Number(e.target.value))}
                      className="w-full px-2.5 py-2 text-xs font-mono tabular-nums bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-xl cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Thêm vào bảng so sánh (tối đa 4)
              </button>
            </form>

            {/* Total Comp Comparison Matrix */}
            <div className="lg:col-span-8 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {evaluatedOffers.map((item) => {
                  const isBest = item.id === bestOfferId && evaluatedOffers.length > 1;
                  return (
                    <div
                      key={item.id}
                      className={`viecai-card rounded-2xl p-5 border space-y-3 ${
                        isBest
                          ? 'bg-blue-50/40 dark:bg-blue-950/25 border-blue-600 dark:border-blue-500'
                          : 'bg-white dark:bg-[#0D1424] border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          {isBest && (
                            <div className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 mb-0.5">
                              <Award className="w-3.5 h-3.5" />
                              Tối ưu Tổng thu nhập năm (Total Comp)
                            </div>
                          )}
                          <h3 className="text-base font-bold text-slate-950 dark:text-white">{item.companyName}</h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{item.roleTitle}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setOfferJournal((prev) => prev.filter((o) => o.id !== item.id))}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                          aria-label="Xóa offer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">Tổng thực nhận/năm (Cash)</div>
                          <div className="text-lg font-extrabold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                            {Math.round(item.totalAnnualNetCash / 1_000_000).toLocaleString('vi-VN')} Tr
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            ≈ {Math.round(item.avgMonthlyNetCash / 1_000_000)} Tr Net/tháng
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">Total Comp (+ ESOP)</div>
                          <div className="text-lg font-extrabold font-mono tabular-nums text-blue-700 dark:text-blue-400">
                            {Math.round(item.totalCompWithEsop / 1_000_000).toLocaleString('vi-VN')} Tr
                          </div>
                          <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            Gross: {item.monthlyGrossM}Tr × {item.salaryMonths}T
                          </div>
                        </div>
                      </div>

                      <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono tabular-nums">
                          <span>Thưởng: {item.annualBonusM}Tr</span>
                          <span aria-hidden="true">·</span>
                          <span>Phụ cấp: {item.monthlyAllowanceM}Tr/T</span>
                          <span aria-hidden="true">·</span>
                          <span>ESOP: {item.annualEsopM}Tr/N</span>
                        </div>
                        <div className="text-slate-500 dark:text-slate-400">
                          Remote {item.remoteDaysPerWeek} ngày/tuần · Văn hóa {item.cultureScore}/5 ★
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: Incognito Job Search (Anti-Current-Boss Privacy Mode) */}
      {tab === 'incognito' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 viecai-card bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-950 dark:text-white flex items-center gap-2">
                  <EyeOff className="w-5 h-5 text-emerald-700 dark:text-emerald-400" />
                  Chế độ Tìm việc Ẩn danh (Chống sếp & HR công ty hiện tại thấy)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Tự động ẩn hồ sơ của bạn khỏi danh sách doanh nghiệp bị chặn, đồng thời vẫn nhận lời mời phỏng vấn từ HR đã xác thực MST.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIncognito((prev) => ({ ...prev, enabled: !prev.enabled }))}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  incognito.enabled
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                {incognito.enabled ? 'Đang BẬT Ẩn danh' : 'Đang TẮT'}
              </button>
            </div>

            {/* Granular Privacy Switches */}
            <div className="space-y-3 text-xs">
              {[
                {
                  key: 'hideRealName' as const,
                  title: 'Ẩn họ tên thật & ảnh đại diện khi HR tìm kiếm Headhunt',
                  desc: `Hiển thị bí danh "${incognito.aliasLabel}" cho tới khi bạn chấp nhận lời mời phỏng vấn.`,
                },
                {
                  key: 'hideCurrentCompany' as const,
                  title: 'Che tên công ty đang làm việc hiện tại trên bản xem trước CV',
                  desc: 'Tự thay bằng mô tả ngành (VD: "Công ty Công nghệ Quy mô 500+ nhân sự").',
                },
                {
                  key: 'onlyVerifiedMst' as const,
                  title: 'Chỉ cho phép Doanh nghiệp Pro đã xác thực MST gửi lời mời',
                  desc: 'Chặn tài khoản tuyển dụng chưa định danh hoặc trung gian môi giới spam.',
                },
              ].map((opt) => (
                <label
                  key={opt.key}
                  className="flex items-start justify-between gap-4 p-3.5 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800 cursor-pointer"
                >
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{opt.title}</div>
                    <div className="text-slate-500 dark:text-slate-400 mt-0.5">{opt.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={incognito[opt.key]}
                    onChange={(e) =>
                      setIncognito((prev) => ({ ...prev, [opt.key]: e.target.checked }))
                    }
                    className="mt-1 w-4 h-4 accent-emerald-600 shrink-0"
                  />
                </label>
              ))}
            </div>

            {/* Company Blocklist Manager */}
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                Danh sách Doanh nghiệp bị chặn xem hồ sơ ({incognito.blockedCompanies.length})
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleAddBlockedCompany(blockInput);
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={blockInput}
                  onChange={(e) => setBlockInput(e.target.value)}
                  placeholder="Nhập tên công ty hiện tại, tên miền hoặc MST..."
                  className="flex-1 px-3 py-2 text-sm bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-xl"
                />
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#090E1A] dark:bg-blue-600 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 dark:hover:bg-blue-500 cursor-pointer"
                >
                  Chặn ngay
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                <span>Chặn nhanh doanh nghiệp trên sàn:</span>
                {companies.slice(0, 4).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleAddBlockedCompany(c.name)}
                    className="px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 hover:border-blue-600 text-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    + {c.name}
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                {incognito.blockedCompanies.map((comp) => (
                  <div
                    key={comp}
                    className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-red-50/50 dark:bg-red-950/25 border border-red-200/70 dark:border-red-900/50 text-xs"
                  >
                    <span className="font-semibold text-slate-900 dark:text-white">{comp}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setIncognito((prev) => ({
                          ...prev,
                          blockedCompanies: prev.blockedCompanies.filter((x) => x !== comp),
                        }))
                      }
                      className="text-red-700 dark:text-red-400 hover:underline font-semibold cursor-pointer"
                    >
                      Bỏ chặn
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Live Visibility Preview */}
          <div className="lg:col-span-5 space-y-4">
            <div className="viecai-card bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-red-700 dark:text-red-400">
                Góc nhìn của Sếp / Công ty bị chặn
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-1.5">
                <EyeOff className="w-6 h-6 text-slate-400 mx-auto" />
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  {incognito.enabled
                    ? 'Hồ sơ hoàn toàn vô hình trước danh sách chặn'
                    : 'Cảnh báo: Chế độ Ẩn danh đang TẮT'}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {incognito.enabled
                    ? `${incognito.blockedCompanies.length} công ty bị chặn sẽ không thấy CV, Skill Passport hay trạng thái tìm việc của bạn.`
                    : 'Bật chế độ Ẩn danh để ngăn công ty hiện tại thấy bạn đang mở tìm việc.'}
                </p>
              </div>
            </div>

            <div className="viecai-card bg-white dark:bg-[#0D1424] border border-emerald-200/80 dark:border-emerald-800/70 rounded-2xl p-5 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                Góc nhìn của HR Pro đã xác thực MST
              </div>
              <div className="p-4 rounded-xl bg-emerald-50/40 dark:bg-emerald-950/20 border border-emerald-200/70 dark:border-emerald-800/60 space-y-2 text-xs">
                <div className="font-bold text-sm text-slate-950 dark:text-white">
                  {incognito.enabled && incognito.hideRealName
                    ? incognito.aliasLabel
                    : userProfile?.displayName || 'Ứng viên ViecAi.asia'}
                </div>
                <div className="text-slate-600 dark:text-slate-300">
                  {userProfile?.headline || 'Senior Fullstack Engineer'} ·{' '}
                  {incognito.enabled && incognito.hideCurrentCompany
                    ? 'Đang làm tại Doanh nghiệp Công nghệ (Đã ẩn tên)'
                    : 'Hiển thị công ty hiện tại'}
                </div>
                <div className="text-slate-500 dark:text-slate-400">
                  Kỹ năng nổi bật: {passportSkills.slice(0, 5).join(' · ')}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {tab === 'radar' && <SalaryRadarView jobs={jobs} onGoToJobs={onGoToJobs} />}

      {tab === 'qr-portfolio' && (
        <PublicPortfolioQRCard
          userProfile={userProfile}
          userCVs={userCVs}
          assessments={assessments}
          onRequireAuth={onRequireAuth}
        />
      )}
    </div>
  );
};
