export type UserRole = 'candidate' | 'employer' | 'admin';

export type AppView =
  | 'jobs'
  | 'companies'
  | 'cv-builder'
  | 'assessments'
  | 'tools'
  | 'ecosystem'
  | 'messages'
  | 'employer'
  | 'admin';

export type EmployerApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  phone?: string;
  role: UserRole;
  headline?: string;
  location?: string;
  experienceYears?: number;
  skills?: string[];
  desiredSalary?: string;
  companyName?: string;
  onboardingCompleted: boolean;
  emailAlertsEnabled?: boolean;
  pushAlertsEnabled?: boolean;
  alertCategories?: string[];
  plan?: 'free' | 'pro' | 'enterprise';
  employerApprovalStatus?: EmployerApprovalStatus;
  approvalRequestedAtMs?: number;
  packageId?: string;
  packageName?: string;
  maxJobSlots?: number;
  packageStartsAtMs?: number;
  packageExpiresAtMs?: number;
  graceExtensionsUsed?: number;
  expiryNotified?: boolean;
  autoMatchEnabled?: boolean;
  subRole?: string;
  profileVisibility?: 'public' | 'employers_only' | 'private';
  ecosystemConsents?: Record<string, boolean>;
  createdAt?: any;
  updatedAt?: any;
}

export interface AutoMatchedCandidate {
  id: string;
  talent: TalentProfile;
  matchedJobId: string;
  matchedJobTitle: string;
  matchScore: number;
  matchedSkills: string[];
  matchReason: string;
  distributedAtLabel: string;
}

export interface AdminRecord {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  adminLevel: 'super_admin' | 'moderator' | 'analyst';
  grantedBy: string;
  createdAt?: any;
}

export interface Company {
  id: string;
  ownerId: string;
  name: string;
  industry: string;
  size: string;
  location: string;
  website?: string;
  description: string;
  culture?: string;
  videoUrl?: string;
  coverImage: string;
  galleryImages: string[];
  benefits: string[];
  rating: number;
  verified: boolean;
  openJobsCount: number;
  taxCode?: string;
  businessLicense?: string;
  taxVerified?: boolean;
  hrContactName?: string;
  hrContactRole?: string;
  hrContactAvatar?: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface Job {
  id: string;
  employerId: string;
  companyId: string;
  companyName: string;
  title: string;
  category: string;
  location: string;
  district?: string;
  lat?: number;
  lng?: number;
  referralBonusVnd?: number;
  workMode: 'onsite' | 'hybrid' | 'remote';
  level: string;
  salaryMin: number;
  salaryMax: number;
  salaryLabel: string;
  description: string;
  requirements: string[];
  benefits: string[];
  skills: string[];
  status: 'active' | 'pending' | 'closed' | 'rejected';
  isUrgent?: boolean;
  isFeatured?: boolean;
  applicantsCount?: number;
  viewsCount?: number;
  deadline?: string;
  responseRatePct?: number;
  avgResponseHours?: number;
  postedDaysAgo?: number;
  marketSalaryDeltaPct?: number;
  taxVerifiedCompany?: boolean;
  createdAt?: any;
  updatedAt?: any;
}

export interface CVExperience {
  company: string;
  role: string;
  period: string;
  highlights: string;
}

export interface CVEducation {
  school: string;
  degree: string;
  period: string;
}

export interface CVProject {
  name: string;
  role: string;
  impact: string;
}

export interface CVDocument {
  id?: string;
  userId: string;
  title: string;
  template: 'executive' | 'modern' | 'minimal';
  fullName: string;
  roleTitle: string;
  email: string;
  phone: string;
  location: string;
  summary: string;
  skills: string[];
  experiences: CVExperience[];
  education: CVEducation[];
  projects: CVProject[];
  atsScore: number;
  aiFeedback: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface ApplicationRecord {
  id: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  employerId: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  cvTitle: string;
  cvSummary?: string;
  candidateSkills?: string[];
  coverLetter?: string;
  aiMatchScore: number;
  aiMatchReasons?: string[];
  aiMissingSkills?: string[];
  status: 'pending' | 'reviewing' | 'interview' | 'offered' | 'rejected';
  createdAt?: any;
  updatedAt?: any;
}

export interface ChatThread {
  id: string;
  candidateId: string;
  candidateName: string;
  employerId: string;
  employerName: string;
  companyName: string;
  jobId: string;
  jobTitle: string;
  lastMessage: string;
  unreadByCandidate?: number;
  unreadByEmployer?: number;
  createdAt?: any;
  updatedAt?: any;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: 'candidate' | 'employer';
  text: string;
  createdAt?: any;
}

export interface NotificationItem {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'application' | 'message' | 'job_alert' | 'payment' | 'system';
  read: boolean;
  linkTab?: string;
  createdAt?: any;
}

export interface AssessmentRecord {
  id: string;
  userId: string;
  kind: 'skill_test' | 'video_interview';
  topic: string;
  score: number;
  levelBadge: string;
  summaryFeedback: string;
  strengths?: string[];
  improvements?: string[];
  createdAt?: any;
}

export interface PaymentRecord {
  id: string;
  userId: string;
  userName: string;
  companyName: string;
  packageId: string;
  packageName: string;
  amountVnd: number;
  method: 'vnpay' | 'momo' | 'vietqr' | 'card';
  status: 'paid' | 'pending' | 'refunded';
  transactionRef: string;
  createdAt?: any;
  updatedAt?: any;
}

export interface AnalyticsDay {
  id?: string;
  dateLabel: string;
  visits: number;
  uniqueVisitors: number;
  applications: number;
  revenueVnd: number;
  conversionRate: number;
}

export interface AIJobRecommendation {
  jobId: string;
  matchScore: number;
  reason: string;
}

export interface TalentProfile {
  id: string;
  fullName: string;
  maskedName: string;
  avatar: string;
  roleTitle: string;
  location: string;
  experienceYears: number;
  expectedSalary: string;
  skills: string[];
  summary: string;
  email: string;
  phone: string;
  availability: string;
  verifiedScore: number;
}

export interface CompanyReview {
  id: string;
  companyId: string;
  companyName: string;
  authorId: string;
  roleTitle: string;
  tenure: string;
  rating: number;
  salaryRating: number;
  cultureRating: number;
  pros: string;
  cons: string;
  recommend: boolean;
  createdAt?: any;
}

export interface ReferralRecord {
  id: string;
  referrerId: string;
  referrerName: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  candidateName: string;
  candidateContact: string;
  note?: string;
  bountyVnd: number;
  status: 'submitted' | 'interviewing' | 'hired' | 'paid';
  createdAt?: any;
}

export interface TalentUnlockRecord {
  id: string;
  employerId: string;
  talentId: string;
  talentName: string;
  createdAt?: any;
}

export interface InterviewSchedule {
  id: string;
  applicationId: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  employerId: string;
  candidateId: string;
  candidateName: string;
  scheduledAt: string;
  mode: 'online_meet' | 'onsite';
  meetingLinkOrAddress: string;
  notes?: string;
  status: 'scheduled' | 'completed' | 'cancelled';
  createdAt?: any;
}

export interface VideoScreeningSet {
  id: string;
  employerId: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  questions: string[];
  timeLimitSeconds: number;
  submissionsCount: number;
  aiRubricSummary?: string;
  createdAt?: any;
}

export interface InterviewVaultEntry {
  id: string;
  companyId: string;
  companyName: string;
  authorId: string;
  roleTitle: string;
  roundType: 'HR Screening' | 'Technical' | 'System Design' | 'Hiring Manager' | 'Culture Fit';
  difficulty: 'Dễ' | 'Trung bình' | 'Khó';
  outcome: 'Nhận Offer' | 'Đang chờ' | 'Chưa đạt';
  questionText: string;
  insiderTip: string;
  helpfulCount?: number;
  createdAt?: any;
}

export interface JobSearchFilterPreset {
  keyword?: string;
  location?: string;
  category?: string;
  workMode?: 'all' | Job['workMode'];
  minSalary?: number;
  onlyUrgent?: boolean;
  onlySaved?: boolean;
  selectedJobId?: string;
}

export const BOOTSTRAPPED_ADMIN_EMAIL = 'taminhnghia.com@gmail.com';
