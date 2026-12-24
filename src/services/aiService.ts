import { AIJobRecommendation, CVDocument, Job, TalentProfile } from '../types';
import { auth } from '../firebase';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

function resolveApiUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_BASE_URL}${url.startsWith('/') ? url : `/${url}`}`;
}

async function buildAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  try {
    const user = auth.currentUser;
    if (user) {
      const token = await user.getIdToken();
      if (token) headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Public routes continue without token; protected routes return 401 server-side
  }
  return headers;
}

async function parseApiResponse<T>(url: string, res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson ? await res.json().catch(() => ({})) : {};
  if (!res.ok) {
    if (res.status === 404 && !isJson) {
      throw new Error(
        `Không tìm thấy backend AI (${url}) trên tên miền hiện tại (HTTP 404). Hãy triển khai kèm serverless API (/api/index) hoặc cấu hình biến môi trường VITE_API_BASE_URL trỏ về máy chủ Express rồi build lại.`
      );
    }
    if (res.status >= 500 && !isJson) {
      throw new Error(
        `Máy chủ AI gặp lỗi khởi chạy (${url}, HTTP ${res.status}). Hãy kiểm tra Vercel Logs và trạng thái ${resolveApiUrl('/api/health')}.`
      );
    }
    throw new Error(data.error || `Yêu cầu AI thất bại (HTTP ${res.status})`);
  }
  return data as T;
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const endpoint = resolveApiUrl(url);
  const headers = await buildAuthHeaders();
  const res = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
  return parseApiResponse<T>(url, res);
}

async function getJson<T>(url: string): Promise<T> {
  const endpoint = resolveApiUrl(url);
  const headers = await buildAuthHeaders();
  const res = await fetch(endpoint, { method: 'GET', headers });
  return parseApiResponse<T>(url, res);
}

export interface MatchAnalysisResult {
  score: number;
  verdict: string;
  reasons: string[];
  missingSkills: string[];
  advice: string;
}

export async function analyzeCandidateJobMatch(
  candidateProfile: {
    roleTitle?: string;
    headline?: string;
    experienceYears?: number;
    skills?: string[];
    summary?: string;
  },
  job: Job
): Promise<MatchAnalysisResult> {
  return postJson<MatchAnalysisResult>('/api/ai/match-candidate', {
    candidateProfile,
    job,
  });
}

export async function getAIJobRecommendations(
  profile: {
    headline?: string;
    skills?: string[];
    location?: string;
    experienceYears?: number;
    desiredSalary?: string;
  },
  jobs: Job[]
): Promise<{ recommendations: AIJobRecommendation[] }> {
  return postJson<{ recommendations: AIJobRecommendation[] }>('/api/ai/recommend-jobs', {
    profile,
    jobs,
  });
}

export interface EnhancedCVResult {
  improvedSummary: string;
  suggestedSkills: string[];
  improvedExperiences: {
    company: string;
    role: string;
    period: string;
    highlights: string;
  }[];
  atsScore: number;
  feedback: string;
}

export async function enhanceCVWithAI(
  cv: Partial<CVDocument>,
  targetRole: string
): Promise<EnhancedCVResult> {
  return postJson<EnhancedCVResult>('/api/ai/enhance-cv', { cv, targetRole });
}

export interface ParsedCVResult {
  fullName: string;
  roleTitle: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  skills: string[];
  experiences: {
    company: string;
    role: string;
    period: string;
    highlights: string;
  }[];
  education: {
    school: string;
    degree: string;
    period: string;
  }[];
  projects: {
    name: string;
    role: string;
    impact: string;
  }[];
  atsScore: number;
  aiFeedback: string;
}

export async function parseCVFile(payload: {
  fileName: string;
  mimeType: string;
  base64Data?: string;
  rawText?: string;
}): Promise<ParsedCVResult> {
  return postJson<ParsedCVResult>('/api/ai/parse-cv', payload);
}

export async function sendCareerAdvisorMessage(
  messages: { role: 'user' | 'assistant'; text: string }[],
  userContext: string
): Promise<{ reply: string }> {
  return postJson<{ reply: string }>('/api/ai/career-chat', {
    messages,
    userContext,
  });
}

export interface InterviewEvaluationResult {
  score: number;
  levelBadge: string;
  summaryFeedback: string;
  strengths: string[];
  improvements: string[];
  sampleBetterAnswer: string;
}

export async function evaluateMockInterview(payload: {
  role: string;
  question: string;
  answerTranscript: string;
  durationSeconds: number;
}): Promise<InterviewEvaluationResult> {
  return postJson<InterviewEvaluationResult>('/api/ai/evaluate-interview', payload);
}

export interface GeneratedJDResult {
  description: string;
  requirements: string[];
  benefits: string[];
  skills: string[];
}

export async function generateJobDescriptionWithAI(payload: {
  title: string;
  companyName: string;
  level: string;
  salaryLabel: string;
  location: string;
}): Promise<GeneratedJDResult> {
  return postJson<GeneratedJDResult>('/api/ai/generate-jd', payload);
}

export interface SalaryNegotiationResult {
  marketAssessment: string;
  recommendedAskGross: string;
  negotiationScript: string;
  tactics: string[];
}

export async function negotiateSalaryWithAI(payload: {
  role: string;
  experienceYears: number;
  city: string;
  currentGross: number;
  offeredGross: number;
  skills: string;
}): Promise<SalaryNegotiationResult> {
  return postJson<SalaryNegotiationResult>('/api/ai/negotiate-salary', payload);
}

export interface CareerRoadmapResult {
  readinessScore: number;
  missingSkills: string[];
  estimatedMonths: number;
  phases: {
    title: string;
    duration: string;
    focus: string;
    deliverable: string;
  }[];
  salaryUpside: string;
}

export async function generateCareerRoadmap(payload: {
  currentRole: string;
  targetRole: string;
  currentSkills: string[];
  experienceYears: number;
}): Promise<CareerRoadmapResult> {
  return postJson<CareerRoadmapResult>('/api/ai/career-roadmap', payload);
}

export interface HeadhuntSearchResult {
  summary: string;
  matches: {
    talentId: string;
    matchScore: number;
    reason: string;
  }[];
}

export async function headhuntTalentSearch(
  query: string,
  talents: TalentProfile[]
): Promise<HeadhuntSearchResult> {
  return postJson<HeadhuntSearchResult>('/api/ai/headhunt-search', {
    query,
    talents: talents.map((t) => ({
      id: t.id,
      roleTitle: t.roleTitle,
      location: t.location,
      experienceYears: t.experienceYears,
      expectedSalary: t.expectedSalary,
      skills: t.skills,
      summary: t.summary,
    })),
  });
}

export interface TailoredCVResult {
  atsScore: number;
  missingKeywords: string[];
  tailoredSummary: string;
  bulletSuggestions: string[];
  coverLetter: string;
  hrIntroMessage: string;
}

export async function tailorCVForJob(
  cv: Partial<CVDocument> | { fullName?: string; roleTitle?: string; summary?: string; skills?: string[] },
  job: Job
): Promise<TailoredCVResult> {
  return postJson<TailoredCVResult>('/api/ai/tailor-cv', { cv, job });
}

export interface ContractReviewResult {
  safetyScore: number;
  overallVerdict: string;
  redFlags: {
    clause: string;
    risk: string;
    lawReference: string;
    suggestion: string;
  }[];
  positivePoints: string[];
  negotiationChecklist: string[];
}

export async function reviewLaborContractWithAI(payload: {
  contractText: string;
  role: string;
  grossSalaryM: number;
}): Promise<ContractReviewResult> {
  return postJson<ContractReviewResult>('/api/ai/review-contract', payload);
}

export interface CompanyInterviewCoachResult {
  interviewerPersona: string;
  openingRemark: string;
  questions: {
    question: string;
    focusArea: string;
    weakSpotTarget: string;
    hint: string;
  }[];
}

export async function generateCompanyInterviewCoach(payload: {
  companyName: string;
  jobTitle: string;
  jobSkills: string[];
  candidateSummary: string;
  candidateSkills: string[];
}): Promise<CompanyInterviewCoachResult> {
  return postJson<CompanyInterviewCoachResult>('/api/ai/company-interview-coach', payload);
}

export interface HRCopilotScreenResult {
  recommendation: string;
  score: number;
  strengths: string[];
  risks: string[];
  customInterviewQuestions: string[];
  politeRejectionDraft: string;
}

export async function runHRCopilotScreen(payload: {
  application: {
    candidateName: string;
    jobTitle: string;
    companyName: string;
    cvSummary?: string;
    candidateSkills?: string[];
    coverLetter?: string;
    aiMatchScore: number;
  };
  job?: Partial<Job>;
}): Promise<HRCopilotScreenResult> {
  return postJson<HRCopilotScreenResult>('/api/ai/hr-copilot-screen', payload);
}

export interface JDRedFlagResult {
  trustScore: number;
  verdict: string;
  salaryRealismNote: string;
  redFlags: {
    severity: 'high' | 'medium' | 'low' | string;
    issue: string;
    evidence: string;
    questionToAskHR: string;
  }[];
  greenFlags: string[];
}

export async function detectJDRedFlags(job: Job): Promise<JDRedFlagResult> {
  return postJson<JDRedFlagResult>('/api/ai/detect-jd-redflags', { job });
}

export interface OfferLetterResult {
  subject: string;
  greeting: string;
  bodyParagraphs: string[];
  compensationSummary: string[];
  closingNote: string;
  fullText: string;
}

export async function generateOfferLetterWithAI(payload: {
  candidateName: string;
  jobTitle: string;
  companyName: string;
  grossSalaryM: number;
  netEstimateM: number;
  probationDays: number;
  probationSalaryPct: number;
  startDate: string;
  workLocation: string;
  benefitsSummary: string;
  responseDeadline: string;
}): Promise<OfferLetterResult> {
  return postJson<OfferLetterResult>('/api/ai/generate-offer-letter', payload);
}

export interface VoiceInterviewEvalResult {
  overallScore: number;
  confidenceScore: number;
  paceClarityScore: number;
  contentScore: number;
  levelBadge: string;
  paceAssessment: string;
  summaryFeedback: string;
  strengths: string[];
  improvements: string[];
  salaryNegotiationTip: string;
  sampleBetterAnswer: string;
}

export async function evaluateVoiceInterviewWithAI(payload: {
  role: string;
  question: string;
  transcript: string;
  language: 'vi-VN' | 'en-US';
  durationSeconds: number;
  wordCount: number;
  wpm: number;
  fillerCount: number;
}): Promise<VoiceInterviewEvalResult> {
  return postJson<VoiceInterviewEvalResult>('/api/ai/evaluate-voice-interview', payload);
}

export interface SkillGapRoadmapResult {
  currentMatchPct: number;
  projectedMatchPct: number;
  badgeName: string;
  missingSkills: {
    skill: string;
    priority: string;
    whyItMatters: string;
  }[];
  sprint14Days: {
    dayRange: string;
    title: string;
    dailyDrill: string;
    deliverable: string;
  }[];
  miniQuiz: {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
  }[];
}

export async function generateSkillGapRoadmapWithAI(payload: {
  jobTitle: string;
  companyName: string;
  jobSkills: string[];
  jobRequirements: string[];
  candidateSkills: string[];
  candidateSummary: string;
}): Promise<SkillGapRoadmapResult> {
  return postJson<SkillGapRoadmapResult>('/api/ai/skill-gap-roadmap', payload);
}

export interface BotAlertDispatchResult {
  delivered: boolean;
  mode: string;
  channel: 'telegram' | 'zalo';
  formattedText: string;
  notice: string;
  messageId?: number;
}

export async function sendBotAlertNotification(payload: {
  channel: 'telegram' | 'zalo';
  telegramChatId?: string;
  telegramBotToken?: string;
  zaloWebhookUrl?: string;
  zaloPhone?: string;
  title: string;
  message: string;
}): Promise<BotAlertDispatchResult> {
  return postJson<BotAlertDispatchResult>('/api/alerts/send-bot', payload);
}

// ==================== V3.2 PAYOS, QUOTA, MONITORING & AUDIT APIs ====================
export interface PayOSOrderDTO {
  orderCode: number;
  userId: string;
  packageId: string;
  packageName: string;
  amountVnd: number;
  voucherCode?: string;
  status: 'pending' | 'paid' | 'cancelled';
  checkoutUrl?: string;
  qrCode?: string;
  mode: 'live_payos' | 'payos_unconfigured';
  createdAt: string;
  paidAt?: string;
}

export async function createPayOSOrder(payload: {
  packageId: string;
  voucherCode?: string;
}): Promise<{ order: PayOSOrderDTO; notice?: string }> {
  return postJson<{ order: PayOSOrderDTO; notice?: string }>('/api/payments/payos/create-order', payload);
}

export async function getPayOSOrderStatus(orderCode: number): Promise<{ order: PayOSOrderDTO }> {
  return getJson<{ order: PayOSOrderDTO }>(`/api/payments/payos/status/${encodeURIComponent(String(orderCode))}`);
}

export interface MyAiUsageResult {
  uid: string;
  isAdmin: boolean;
  usedToday: number;
  dailyLimit: number;
  usedMonth: number;
  resetDate: string;
}

export async function getMyAiUsage(): Promise<MyAiUsageResult> {
  return getJson<MyAiUsageResult>('/api/usage/me');
}

export interface AdminMonitoringResult {
  version: string;
  env: string;
  counters: {
    aiRequestsTotal: number;
    aiErrorsTotal: number;
    rateLimitedTotal: number;
    quotaBlockedTotal: number;
    payosOrdersCreated: number;
    payosWebhooksVerified: number;
    payosWebhooksRejected: number;
    payosWebhooksDuplicate: number;
    estimatedAiCostUsd: number;
  };
  activeOrdersCount: number;
  processedWebhooksCount: number;
  auditLogCount: number;
  memoryRssMb: number;
  uptimeSec: number;
}

export async function getAdminMonitoring(): Promise<AdminMonitoringResult> {
  return getJson<AdminMonitoringResult>('/api/admin/monitoring');
}

export interface AuditLogEntryDTO {
  id: string;
  ts: string;
  actor: string;
  action: string;
  target: string;
  status: 'ok' | 'denied' | 'error';
  detail?: string;
}

export async function getAdminAuditLogs(limit = 50): Promise<{ total: number; logs: AuditLogEntryDTO[] }> {
  return getJson<{ total: number; logs: AuditLogEntryDTO[] }>(`/api/admin/audit-logs?limit=${limit}`);
}


