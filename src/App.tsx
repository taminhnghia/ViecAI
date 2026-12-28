import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { APP_BUILD_DATE, APP_RELEASE_LABEL, APP_VERSION } from './version';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  DocumentData,
  documentId,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  QueryDocumentSnapshot,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  X,
  Briefcase,
  ShieldCheck,
  Settings,
  CheckCheck,
  Building2,
  Award,
  Sun,
  Moon,
  Command,
  FileText,
  Wrench,
  Compass,
  MessageSquare,
  Star,
  ArrowUpRight,
  Clock,
  Sparkles,
} from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from './firebase';
import {
  AdminRecord,
  AnalyticsDay,
  ApplicationRecord,
  AppView,
  AssessmentRecord,
  BOOTSTRAPPED_ADMIN_EMAIL,
  CVDocument,
  ChatThread,
  Company,
  CompanyReview,
  EmployerApprovalStatus,
  InterviewSchedule,
  InterviewVaultEntry,
  Job,
  JobSearchFilterPreset,
  NotificationItem,
  PaymentRecord,
  ReferralRecord,
  TalentProfile,
  TalentUnlockRecord,
  UserProfile,
  VideoScreeningSet,
} from './types';
import {
  DAY_MS,
  evaluateEmployerPackage,
  getPackageSpecById,
  GRACE_EXTENSION_DAYS,
  MAX_GRACE_EXTENSIONS,
} from './utils/employerPackages';
import {
  GENERATED_IMAGES,
  INITIAL_ANALYTICS_SERIES,
  INITIAL_COMPANY_REVIEWS,
  INITIAL_INTERVIEW_VAULT,
  SEED_COMPANIES,
  SEED_JOBS,
} from './data/seedData';
import { JobsPortalView } from './components/JobsPortalView';
import { CompanyBoothsView } from './components/CompanyBoothsView';
import { CVBuilderView } from './components/CVBuilderView';
import { AssessmentsInterviewView } from './components/AssessmentsInterviewView';
import { CareerToolsTab, CareerToolsView } from './components/CareerToolsView';
import { EcosystemHubView, EcosystemTab } from './components/EcosystemHubView';
import { DirectMessagesView } from './components/DirectMessagesView';
import { EmployerPortalView } from './components/EmployerPortalView';
import { AdminCMSView } from './components/AdminCMSView';
import { AuthOnboardingModal } from './components/AuthOnboardingModal';
import { CareerChatbot } from './components/CareerChatbot';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { SafeImage } from './components/SafeImage';
import { CompanyVisualCover } from './components/CompanyVisual';
import { V32HubTab, V32PlatformHubModal } from './components/V32PlatformHubModal';
import { createPayOSOrder } from './services/aiService';
import { applyJobSeoMetadata } from './utils/seo';
import { createCatalogTrust, hasVerifiedJobSeoDates, isCatalogDemoMode, isFixtureActor } from './utils/catalogTrust';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

const catalogTrust = createCatalogTrust({
  jobs: SEED_JOBS,
  companies: SEED_COMPANIES,
  reviews: INITIAL_COMPANY_REVIEWS,
  vault: INITIAL_INTERVIEW_VAULT,
  analytics: INITIAL_ANALYTICS_SERIES,
});

export default function App() {
  const demoCatalog = isCatalogDemoMode();
  const [catalogStatus, setCatalogStatus] = useState<'loading' | 'ready' | 'error'>(demoCatalog ? 'ready' : 'loading');
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [view, setView] = useState<AppView>('jobs');
  const [selectedCompanyId, setSelectedCompanyId] = useState<string | null>(null);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [toolsSubTab, setToolsSubTab] = useState<CareerToolsTab>('salary');
  const [ecosystemSubTab, setEcosystemSubTab] = useState<EcosystemTab>('map');
  const [employerSubSection, setEmployerSubSection] = useState<
    'applicants' | 'headhunt' | 'video-screen' | 'post' | 'billing'
  >('applicants');
  const [jobFilterPreset, setJobFilterPreset] = useState<JobSearchFilterPreset | null>(null);
  const [interviewTargetJob, setInterviewTargetJob] = useState<Job | null>(null);
  const [jobsCursor, setJobsCursor] = useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMoreJobs, setHasMoreJobs] = useState(false);
  const [loadingMoreJobs, setLoadingMoreJobs] = useState(false);

  // Support shareable deep-link URLs: /?job=<id> and /?company=<id>
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const jobParam = params.get('job');
      const companyParam = params.get('company');
      if (jobParam) {
        setView('jobs');
        setJobFilterPreset({ selectedJobId: jobParam });
      } else if (companyParam) {
        setSelectedCompanyId(companyParam);
        setView('companies');
      }
    } catch {
      // ignore invalid URLs
    }
  }, []);

  const activePersona: 'candidate' | 'employer' = view === 'employer' ? 'employer' : 'candidate';

  // Theme (Light / Dark) & Global Ctrl+K Command Palette
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem('viecai-theme') === 'dark';
    } catch {
      return false;
    }
  });
  const [commandOpen, setCommandOpen] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('viecai-theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage quota errors
    }
  }, [isDark]);

  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, []);

  // Modals & Menus
  const [modalMode, setModalMode] = useState<'auth' | 'onboarding' | 'alerts' | null>(null);
  const [v32HubTab, setV32HubTab] = useState<V32HubTab | null>(null);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [companyMenuOpen, setCompanyMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [pendingRole, setPendingRole] = useState<'candidate' | 'employer'>('candidate');

  // Toast push notification banner
  const [toast, setToast] = useState<{ title: string; body: string } | null>(null);

  // Application Data
  const [jobs, setJobs] = useState<Job[]>(demoCatalog ? SEED_JOBS : []);
  const [companies, setCompanies] = useState<Company[]>(demoCatalog ? SEED_COMPANIES : []);
  const [companyReviews, setCompanyReviews] = useState<CompanyReview[]>(demoCatalog ? INITIAL_COMPANY_REVIEWS : []);
  const [interviewVault, setInterviewVault] = useState<InterviewVaultEntry[]>(demoCatalog ? INITIAL_INTERVIEW_VAULT : []);
  const [userCVs, setUserCVs] = useState<CVDocument[]>([]);
  const [candidateApplications, setCandidateApplications] = useState<ApplicationRecord[]>([]);
  const [employerApplications, setEmployerApplications] = useState<ApplicationRecord[]>([]);
  const [employerJobs, setEmployerJobs] = useState<Job[]>([]);

  // Dynamic Google JobPosting JSON-LD & OpenGraph metadata for shareable job deep-links
  useEffect(() => {
    const targetId = jobFilterPreset?.selectedJobId;
    if (!demoCatalog && view === 'jobs' && targetId) {
      const found = jobs.find((j) => j.id === targetId && hasVerifiedJobSeoDates(j)) || null;
      applyJobSeoMetadata(found);
      return;
    }
    applyJobSeoMetadata(null);
  }, [view, jobFilterPreset?.selectedJobId, jobs, demoCatalog]);
  const [chatThreads, setChatThreads] = useState<ChatThread[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [assessments, setAssessments] = useState<AssessmentRecord[]>([]);
  const [userPayments, setUserPayments] = useState<PaymentRecord[]>([]);
  const [referrals, setReferrals] = useState<ReferralRecord[]>([]);
  const [talentUnlocks, setTalentUnlocks] = useState<TalentUnlockRecord[]>([]);
  const [candidateInterviews, setCandidateInterviews] = useState<InterviewSchedule[]>([]);
  const [employerInterviews, setEmployerInterviews] = useState<InterviewSchedule[]>([]);
  const [videoScreenings, setVideoScreenings] = useState<VideoScreeningSet[]>([]);

  // Admin CMS Data
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [adminRecords, setAdminRecords] = useState<AdminRecord[]>([]);
  const [adminAllJobs, setAdminAllJobs] = useState<Job[]>(demoCatalog ? SEED_JOBS : []);
  const [adminAllCompanies, setAdminAllCompanies] = useState<Company[]>(demoCatalog ? SEED_COMPANIES : []);
  const [adminAllApps, setAdminAllApps] = useState<ApplicationRecord[]>([]);
  const [adminAllPayments, setAdminAllPayments] = useState<PaymentRecord[]>([]);
  const [analyticsSeries, setAnalyticsSeries] = useState<AnalyticsDay[]>(demoCatalog ? INITIAL_ANALYTICS_SERIES : []);

  const showToast = useCallback((title: string, body: string) => {
    setToast({ title, body });
    window.setTimeout(() => {
      setToast((curr) => (curr?.title === title && curr?.body === body ? null : curr));
    }, 4500);
  }, []);

  // Load public catalog (active jobs, verified companies, published reviews, interview vault)
  const loadPublicCatalog = useCallback(async () => {
    // Demo data is local only; do not mix it with shared Firestore records.
    if (demoCatalog) return;
    setCatalogStatus('loading');
    try {
      const [jobsSnap, compsSnap, revSnap, vaultSnap] = await Promise.all([
        getDocs(query(collection(db, 'jobs'), where('status', '==', 'active'), orderBy(documentId()), limit(600))),
        getDocs(query(collection(db, 'companies'), where('verified', '==', true), limit(200))),
        getDocs(query(collection(db, 'companyReviews'), where('rating', '>=', 1), limit(40))).catch(() => null),
        getDocs(query(collection(db, 'interviewQuestions'), where('helpfulCount', '>=', 0), limit(40))).catch(() => null),
      ]);

      const dbJobs: Job[] = jobsSnap.docs.map((d) => ({
        ...(d.data() as Omit<Job, 'id'>),
        id: d.id,
      }));
      setJobsCursor(jobsSnap.docs.length > 0 ? jobsSnap.docs[jobsSnap.docs.length - 1] : null);
      setHasMoreJobs(jobsSnap.docs.length === 600);
      const dbComps: Company[] = compsSnap.docs.map((d) => ({
        ...(d.data() as Omit<Company, 'id'>),
        id: d.id,
      }));
      const dbReviews: CompanyReview[] = (revSnap?.docs || []).map((d) => ({
        ...(d.data() as Omit<CompanyReview, 'id'>),
        id: d.id,
      })).filter((review) => !catalogTrust.isFixtureReview(review));
      const liveCompanies = catalogTrust.publicCompanies(dbComps).map(company => {
        // Rating is calculated from available genuine user reviews, not a fixture
        // or an employer-provided score. zero means no visible review.
        const reviews = dbReviews.filter(review => review.companyId === company.id);
        return { ...company, rating: reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0 };
      });
      const liveJobs = catalogTrust.publicJobs(dbJobs, liveCompanies);
      setJobs(liveJobs);
      setCompanies(liveCompanies);
      setCompanyReviews(dbReviews);
      const dbVault: InterviewVaultEntry[] = (vaultSnap?.docs || []).map((d) => ({
        ...(d.data() as Omit<InterviewVaultEntry, 'id'>),
        id: d.id,
      })).filter((entry) => !catalogTrust.isFixtureVault(entry));
      setInterviewVault(dbVault);
      setCatalogStatus('ready');
    } catch (err) {
      // Fail closed; never restore bundled fixtures when the public query fails.
      setJobs([]);
      setCompanies([]);
      setCompanyReviews([]);
      setInterviewVault([]);
      setJobsCursor(null);
      setHasMoreJobs(false);
      setCatalogStatus('error');
      console.error('Public catalog load note:', err);
    }
  }, [demoCatalog]);

  const handleLoadMoreJobsFromServer = useCallback(async () => {
    if (demoCatalog || !jobsCursor || loadingMoreJobs) return;
    setLoadingMoreJobs(true);
    try {
      const nextSnap = await getDocs(
        query(
          collection(db, 'jobs'),
          where('status', '==', 'active'),
          orderBy(documentId()),
          startAfter(jobsCursor),
          limit(200)
        )
      );
      if (nextSnap.docs.length > 0) {
        const extra: Job[] = catalogTrust.publicJobs(nextSnap.docs.map((d) => ({
          ...(d.data() as Omit<Job, 'id'>),
          id: d.id,
        })), companies);
        setJobs((prev) => {
          const map = new Map<string, Job>();
          prev.forEach((j) => map.set(j.id, j));
          extra.forEach((j) => map.set(j.id, j));
          return Array.from(map.values());
        });
        setJobsCursor(nextSnap.docs[nextSnap.docs.length - 1]);
      }
      setHasMoreJobs(nextSnap.docs.length === 200);
    } catch (err) {
      console.error('Load more jobs error:', err);
    } finally {
      setLoadingMoreJobs(false);
    }
  }, [jobsCursor, loadingMoreJobs, demoCatalog, companies]);

  const handleExtendJobDeadline = useCallback(
    async (job: Job, nextDeadline: string) => {
      if (demoCatalog || catalogTrust.isFixtureJob(job)) {
        showToast('Dữ liệu minh hoạ', 'Không cập nhật hạn tin mẫu trên máy chủ.');
        return;
      }
      try {
        await updateDoc(doc(db, 'jobs', job.id), {
          deadline: nextDeadline,
          updatedAt: serverTimestamp(),
        });
        setJobs((prev) =>
          prev.map((j) => (j.id === job.id ? { ...j, deadline: nextDeadline } : j))
        );
        showToast('Đã gia hạn tin tuyển dụng', `${job.title} hiệu lực mới đến ${nextDeadline}.`);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `jobs/${job.id}`);
      }
    },
    [showToast, demoCatalog]
  );

  useEffect(() => {
    loadPublicCatalog();
  }, [loadPublicCatalog]);

  // Auth listener & profile sync
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setUserProfile(null);
        setIsAdmin(false);
        setUserCVs([]);
        setCandidateApplications([]);
        setEmployerApplications([]);
        setEmployerJobs([]);
        setChatThreads([]);
        setNotifications([]);
        setAssessments([]);
        setUserPayments([]);
        setReferrals([]);
        setTalentUnlocks([]);
        setCandidateInterviews([]);
        setEmployerInterviews([]);
        setVideoScreenings([]);
        setAuthReady(true);
        return;
      }

      try {
        let adminFlag =
          Boolean(user.emailVerified) &&
          user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

        if (!adminFlag) {
          try {
            const adminSnap = await getDoc(doc(db, 'admins', user.uid));
            if (adminSnap.exists()) adminFlag = true;
          } catch {
            // not an admin
          }
        }
        setIsAdmin(adminFlag);

        const userRef = doc(db, 'users', user.uid);
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          setUserProfile(snap.data() as UserProfile);
        } else {
          const initialRole = adminFlag ? 'employer' : pendingRole;
          const newProfile: UserProfile = {
            uid: user.uid,
            email: user.email || '',
            displayName: (user.displayName || user.email?.split('@')[0] || 'Thành viên').slice(0, 120),
            photoURL: (user.photoURL || '').slice(0, 500),
            phone: '',
            role: initialRole,
            headline: '',
            location: 'TP. Hồ Chí Minh',
            experienceYears: 1,
            skills: [],
            desiredSalary: '25 - 45 triệu VNĐ',
            companyName: '',
            onboardingCompleted: false,
            emailAlertsEnabled: true,
            pushAlertsEnabled: true,
            alertCategories: ['Công nghệ thông tin', 'Trí tuệ nhân tạo & Dữ liệu'],
            plan: 'free',
            employerApprovalStatus: adminFlag ? 'approved' : 'pending',
            packageId: 'pkg_trial',
            packageName: 'Gói Khởi Động (Dùng thử)',
            maxJobSlots: 2,
            packageStartsAtMs: Date.now(),
            packageExpiresAtMs: Date.now() + 14 * DAY_MS,
            graceExtensionsUsed: 0,
            expiryNotified: false,
            autoMatchEnabled: true,
          };
          await setDoc(userRef, {
            ...newProfile,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setUserProfile(newProfile);
          setModalMode('onboarding');
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, [pendingRole]);

  // Load authenticated user's private collections
  const loadUserWorkspaceData = useCallback(async (uid: string) => {
    try {
      const [
        cvsSnap,
        candAppsSnap,
        empAppsSnap,
        empJobsSnap,
        assessSnap,
        paySnap,
        refSnap,
        unlockSnap,
        candIntSnap,
        empIntSnap,
        vsSnap,
      ] = await Promise.all([
        getDocs(query(collection(db, 'cvs'), where('userId', '==', uid), limit(20))),
        getDocs(query(collection(db, 'applications'), where('candidateId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'applications'), where('employerId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'jobs'), where('employerId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'assessments'), where('userId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'payments'), where('userId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'referrals'), where('referrerId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'talentUnlocks'), where('employerId', '==', uid), limit(50))),
        getDocs(query(collection(db, 'interviewSchedules'), where('candidateId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'interviewSchedules'), where('employerId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'videoScreenings'), where('employerId', '==', uid), limit(30))),
      ]);

      setUserCVs(cvsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CVDocument, 'id'>) })));
      setCandidateApplications(
        candAppsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ApplicationRecord, 'id'>) }))
      );
      setEmployerApplications(
        empAppsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ApplicationRecord, 'id'>) }))
      );
      setEmployerJobs(empJobsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Job, 'id'>) })));
      setAssessments(
        assessSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AssessmentRecord, 'id'>) }))
      );
      setUserPayments(
        paySnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) }))
      );
      setReferrals(
        refSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ReferralRecord, 'id'>) }))
      );
      setTalentUnlocks(
        unlockSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TalentUnlockRecord, 'id'>) }))
      );
      setCandidateInterviews(
        candIntSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InterviewSchedule, 'id'>) }))
      );
      setEmployerInterviews(
        empIntSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InterviewSchedule, 'id'>) }))
      );
      setVideoScreenings(
        vsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VideoScreeningSet, 'id'>) }))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'user-workspace');
    }
  }, []);

  useEffect(() => {
    if (!authReady || !firebaseUser?.uid) return;
    loadUserWorkspaceData(firebaseUser.uid);
  }, [authReady, firebaseUser?.uid, loadUserWorkspaceData]);

  // Real-time listeners for Notifications & Direct Chat Threads
  useEffect(() => {
    if (!authReady || !firebaseUser?.uid) return;
    const uid = firebaseUser.uid;

    const notifQuery = query(
      collection(db, 'notifications'),
      where('userId', '==', uid),
      limit(30)
    );
    const unsubNotif = onSnapshot(
      notifQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) }))
          .sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setNotifications(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
    );

    const candThreadQ = query(
      collection(db, 'chatThreads'),
      where('candidateId', '==', uid),
      limit(30)
    );
    const empThreadQ = query(
      collection(db, 'chatThreads'),
      where('employerId', '==', uid),
      limit(30)
    );

    let candList: ChatThread[] = [];
    let empList: ChatThread[] = [];

    const mergeThreads = () => {
      const map = new Map<string, ChatThread>();
      candList.forEach((t) => map.set(t.id, t));
      empList.forEach((t) => map.set(t.id, t));
      const merged = Array.from(map.values()).sort(
        (a, b) => (b.updatedAt?.seconds || 0) - (a.updatedAt?.seconds || 0)
      );
      setChatThreads(merged);
    };

    const unsubCandThreads = onSnapshot(
      candThreadQ,
      (snap) => {
        candList = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatThread, 'id'>) }));
        mergeThreads();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'chatThreads')
    );

    const unsubEmpThreads = onSnapshot(
      empThreadQ,
      (snap) => {
        empList = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ChatThread, 'id'>) }));
        mergeThreads();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'chatThreads')
    );

    return () => {
      unsubNotif();
      unsubCandThreads();
      unsubEmpThreads();
    };
  }, [authReady, firebaseUser?.uid]);

  // Admin CMS data loader (strictly gated on isAdmin)
  const loadAdminData = useCallback(async () => {
    if (demoCatalog || !isAdmin || !firebaseUser?.uid) return;
    try {
      const [uSnap, admSnap, jSnap, cSnap, appSnap, paySnap, anSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(100))),
        getDocs(query(collection(db, 'admins'), limit(50))),
        getDocs(query(collection(db, 'jobs'), limit(600))),
        getDocs(query(collection(db, 'companies'), limit(200))),
        getDocs(query(collection(db, 'applications'), limit(100))),
        getDocs(query(collection(db, 'payments'), limit(100))),
        getDocs(query(collection(db, 'siteAnalytics'), limit(30))),
      ]);

      setAdminUsers(uSnap.docs.map((d) => d.data() as UserProfile));
      setAdminRecords(
        admSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminRecord, 'id'>) }))
      );

      // Keep genuine DB records and legacy imports visible for moderation.
      // Do not introduce fixtures; legacy imports are marked for review in CMS.
      setAdminAllJobs(jSnap.docs.map(d => ({ ...(d.data() as Omit<Job, 'id'>), id: d.id })));
      setAdminAllCompanies(cSnap.docs.map(d => ({ ...(d.data() as Omit<Company, 'id'>), id: d.id })));

      setAdminAllApps(
        appSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ApplicationRecord, 'id'>) }))
      );
      setAdminAllPayments(
        paySnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PaymentRecord, 'id'>) }))
      );

      setAnalyticsSeries(
        anSnap.docs.map((d) => ({ ...(d.data() as Omit<AnalyticsDay, 'id'>), id: d.id }))
          .filter(day => !catalogTrust.isFixtureAnalytics(day))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin-cms');
    }
  }, [isAdmin, firebaseUser?.uid, demoCatalog]);

  useEffect(() => {
    if (isAdmin && view === 'admin') {
      loadAdminData();
    }
  }, [isAdmin, view, loadAdminData]);

  // ==================== ACTIONS ====================

  const handleGoogleSignIn = async (desiredRole: 'candidate' | 'employer') => {
    setAuthError(null);
    setPendingRole(desiredRole);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setModalMode(null);
      showToast('Đăng nhập 1 chạm thành công', 'Chào mừng bạn đến với nền tảng tuyển dụng ViecAi.asia.');
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? `Không thể hoàn tất đăng nhập Google: ${err.message}`
          : 'Đăng nhập thất bại, vui lòng thử lại.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setAccountMenuOpen(false);
    setView('jobs');
    showToast('Đã đăng xuất', 'Hẹn gặp lại bạn trên ViecAi.asia.');
  };

  const handleSaveProfile = async (updates: Partial<UserProfile>) => {
    if (!firebaseUser) return;
    const path = `users/${firebaseUser.uid}`;
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      setUserProfile((prev) => (prev ? { ...prev, ...updates } : prev));
      showToast('Đã cập nhật hồ sơ', 'Hệ thống AI đã đồng bộ tiêu chí gợi ý việc làm của bạn.');
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const pushNotification = async (payload: {
    userId: string;
    title: string;
    message: string;
    type: NotificationItem['type'];
    linkTab?: string;
  }) => {
    if (!firebaseUser) return;
    const id = makeSafeId('notif');
    try {
      await setDoc(doc(db, 'notifications', id), {
        userId: payload.userId,
        title: payload.title.slice(0, 150),
        message: payload.message.slice(0, 600),
        type: payload.type,
        read: false,
        linkTab: payload.linkTab || 'jobs',
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `notifications/${id}`);
    }
  };

  const handleApplyJob = async (
    job: Job,
    payload: {
      cvTitle: string;
      cvSummary: string;
      candidateSkills: string[];
      coverLetter: string;
      aiMatchScore: number;
      aiMatchReasons: string[];
      aiMissingSkills: string[];
    }
  ) => {
    if (demoCatalog || catalogTrust.isFixtureJob(job)) throw new Error('Tin minh hoạ không nhận hồ sơ thật.');
    if (!firebaseUser || !userProfile) throw new Error('Đăng nhập để gửi hồ sơ chính thức.');
    const appId = makeSafeId('app');
    const docData = {
      jobId: job.id,
      jobTitle: job.title.slice(0, 180),
      companyName: job.companyName.slice(0, 150),
      employerId: job.employerId,
      candidateId: firebaseUser.uid,
      candidateName: userProfile.displayName.slice(0, 120),
      candidateEmail: userProfile.email.slice(0, 200),
      cvTitle: payload.cvTitle.slice(0, 150),
      cvSummary: payload.cvSummary.slice(0, 2000),
      candidateSkills: payload.candidateSkills.slice(0, 20),
      coverLetter: payload.coverLetter.slice(0, 2500),
      aiMatchScore: payload.aiMatchScore,
      aiMatchReasons: payload.aiMatchReasons.slice(0, 6),
      aiMissingSkills: payload.aiMissingSkills.slice(0, 6),
      status: 'pending' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'applications', appId), docData);
      setCandidateApplications((prev) => [{ id: appId, ...docData }, ...prev]);
      if (job.employerId === firebaseUser.uid) {
        setEmployerApplications((prev) => [{ id: appId, ...docData }, ...prev]);
      }
      await pushNotification({
        userId: firebaseUser.uid,
        title: `Đã nộp hồ sơ: ${job.title}`,
        message: `Hồ sơ của bạn đã gửi đến ${job.companyName} (Điểm tương thích AI: ${payload.aiMatchScore}%).`,
        type: 'application',
        linkTab: 'tools',
      });
      showToast('Ứng tuyển thành công', `Đã gửi hồ sơ kèm điểm AI ${payload.aiMatchScore}% đến ${job.companyName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `applications/${appId}`);
    }
  };

  const handleSaveCV = async (cv: CVDocument) => {
    if (!firebaseUser) return;
    const isUpdate = Boolean(cv.id);
    const cvId = cv.id || makeSafeId('cv');
    const payload = {
      userId: firebaseUser.uid,
      title: cv.title.slice(0, 150),
      template: cv.template,
      fullName: cv.fullName.slice(0, 120),
      roleTitle: cv.roleTitle.slice(0, 120),
      email: (cv.email || '').slice(0, 200),
      phone: (cv.phone || '').slice(0, 30),
      location: (cv.location || '').slice(0, 100),
      summary: (cv.summary || '').slice(0, 2000),
      skills: (cv.skills || []).slice(0, 25),
      experiences: (cv.experiences || []).slice(0, 10),
      education: (cv.education || []).slice(0, 6),
      projects: (cv.projects || []).slice(0, 8),
      atsScore: Math.max(0, Math.min(100, Number(cv.atsScore) || 80)),
      aiFeedback: (cv.aiFeedback || '').slice(0, 3000),
    };
    try {
      if (isUpdate) {
        await updateDoc(doc(db, 'cvs', cvId), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(doc(db, 'cvs', cvId), {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await loadUserWorkspaceData(firebaseUser.uid);
      showToast('Đã lưu CV thành công', `Hồ sơ "${payload.title}" đã sẵn sàng để ứng tuyển.`);
    } catch (err) {
      handleFirestoreError(err, isUpdate ? OperationType.UPDATE : OperationType.CREATE, `cvs/${cvId}`);
    }
  };

  const handleDeleteCV = async (cvId: string) => {
    if (!firebaseUser) return;
    try {
      await deleteDoc(doc(db, 'cvs', cvId));
      setUserCVs((prev) => prev.filter((c) => c.id !== cvId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `cvs/${cvId}`);
    }
  };

  const handleSaveAssessment = async (record: Omit<AssessmentRecord, 'id' | 'createdAt'>) => {
    if (!firebaseUser) return;
    const id = makeSafeId('assess');
    try {
      await setDoc(doc(db, 'assessments', id), {
        userId: firebaseUser.uid,
        kind: record.kind,
        topic: record.topic.slice(0, 150),
        score: Math.max(0, Math.min(100, Math.round(record.score))),
        levelBadge: record.levelBadge.slice(0, 80),
        summaryFeedback: record.summaryFeedback.slice(0, 2500),
        strengths: (record.strengths || []).slice(0, 6),
        improvements: (record.improvements || []).slice(0, 6),
        createdAt: serverTimestamp(),
      });
      setAssessments((prev) => [{ id, ...record }, ...prev]);
      showToast('Đã lưu kết quả đánh giá', `${record.topic} — ${record.score}/100 (${record.levelBadge})`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `assessments/${id}`);
    }
  };

  const handleStartChat = async (job: Job) => {
    if (demoCatalog || catalogTrust.isFixtureJob(job)) {
      showToast('Tin minh hoạ', 'Không mở cuộc trò chuyện thật với doanh nghiệp mẫu.');
      return;
    }
    if (!firebaseUser || !userProfile) {
      setModalMode('auth');
      return;
    }
    const rawId = `thread_${job.id}_${firebaseUser.uid}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
    const threadRef = doc(db, 'chatThreads', rawId);
    try {
      const existing = await getDoc(threadRef);
      if (!existing.exists()) {
        await setDoc(threadRef, {
          candidateId: firebaseUser.uid,
          candidateName: userProfile.displayName.slice(0, 120),
          employerId: job.employerId,
          employerName: `HR ${job.companyName}`.slice(0, 120),
          companyName: job.companyName.slice(0, 150),
          jobId: job.id,
          jobTitle: job.title.slice(0, 180),
          lastMessage: `Bắt đầu trao đổi về vị trí ${job.title}`.slice(0, 1000),
          unreadByCandidate: 0,
          unreadByEmployer: 1,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setActiveThreadId(rawId);
      setView('messages');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `chatThreads/${rawId}`);
    }
  };

  const handleStartChatFromApplication = async (app: ApplicationRecord) => {
    if (demoCatalog || isFixtureActor(app.employerId) || SEED_JOBS.some(job => job.id === app.jobId)) return;
    if (!firebaseUser || !userProfile) return;
    const rawId = `thread_${app.jobId}_${app.candidateId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
    const threadRef = doc(db, 'chatThreads', rawId);
    try {
      const existing = await getDoc(threadRef);
      if (!existing.exists()) {
        await setDoc(threadRef, {
          candidateId: app.candidateId,
          candidateName: app.candidateName.slice(0, 120),
          employerId: firebaseUser.uid,
          employerName: userProfile.displayName.slice(0, 120),
          companyName: app.companyName.slice(0, 150),
          jobId: app.jobId,
          jobTitle: app.jobTitle.slice(0, 180),
          lastMessage: `Nhà tuyển dụng đã mở cuộc trò chuyện về vị trí ${app.jobTitle}`.slice(0, 1000),
          unreadByCandidate: 1,
          unreadByEmployer: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      setActiveThreadId(rawId);
      setView('messages');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `chatThreads/${rawId}`);
    }
  };

  const handleSendMessage = async (thread: ChatThread, text: string) => {
    if (demoCatalog || isFixtureActor(thread.employerId) || SEED_JOBS.some(job => job.id === thread.jobId)) {
      showToast('Tin minh hoạ', 'Không gửi tin nhắn thật cho dữ liệu mẫu.');
      return;
    }
    if (!firebaseUser || !userProfile) return;
    const msgId = makeSafeId('msg');
    const isCandidate = thread.candidateId === firebaseUser.uid;
    try {
      await setDoc(doc(db, 'chatThreads', thread.id, 'messages', msgId), {
        senderId: firebaseUser.uid,
        senderName: userProfile.displayName.slice(0, 120),
        senderRole: isCandidate ? 'candidate' : 'employer',
        text: text.slice(0, 2000),
        createdAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'chatThreads', thread.id), {
        lastMessage: text.slice(0, 1000),
        unreadByCandidate: isCandidate ? 0 : (thread.unreadByCandidate || 0) + 1,
        unreadByEmployer: isCandidate ? (thread.unreadByEmployer || 0) + 1 : 0,
        updatedAt: serverTimestamp(),
      });

      const recipientId = isCandidate ? thread.employerId : thread.candidateId;
      if (recipientId && !recipientId.startsWith('seed_')) {
        await pushNotification({
          userId: recipientId,
          title: `Tin nhắn mới từ ${userProfile.displayName}`,
          message: text.slice(0, 160),
          type: 'message',
          linkTab: 'messages',
        });
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `chatThreads/${thread.id}/messages/${msgId}`);
    }
  };

  const handlePostJob = async (jobData: Omit<Job, 'id' | 'createdAt' | 'updatedAt'>) => {
    if (demoCatalog || SEED_COMPANIES.some(company => company.id === jobData.companyId)) throw new Error('Không đăng tin thật từ danh mục minh hoạ.');
    if (!firebaseUser) return;
    const activeCount = employerJobs.filter((j) => j.status === 'active').length;
    const snap = evaluateEmployerPackage(userProfile, activeCount, isAdmin);
    if (!snap.canPostJob) {
      throw new Error(
        snap.blockReason ||
          'Tài khoản chưa được Admin duyệt 1 chạm hoặc gói đăng tin đã hết hạn/hết vị trí.'
      );
    }
    const jobId = makeSafeId('job');
    try {
      await setDoc(doc(db, 'jobs', jobId), {
        ...jobData,
        employerId: firebaseUser.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await Promise.all([loadPublicCatalog(), loadUserWorkspaceData(firebaseUser.uid)]);
      showToast('Tin tuyển dụng đã xuất bản', `"${jobData.title}" đã sẵn sàng tiếp nhận ứng viên.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `jobs/${jobId}`);
    }
  };

  const handleUpdateApplicationStatus = async (
    app: ApplicationRecord,
    status: ApplicationRecord['status']
  ) => {
    try {
      await updateDoc(doc(db, 'applications', app.id), {
        status,
        updatedAt: serverTimestamp(),
      });
      setEmployerApplications((prev) =>
        prev.map((a) => (a.id === app.id ? { ...a, status } : a))
      );
      await pushNotification({
        userId: app.candidateId,
        title: `Cập nhật hồ sơ tại ${app.companyName}`,
        message: `Hồ sơ vị trí ${app.jobTitle} đã chuyển sang trạng thái: ${status}.`,
        type: 'application',
        linkTab: 'tools',
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `applications/${app.id}`);
    }
  };

  const handleCheckoutPackage = async (payload: {
    packageId: string;
    packageName: string;
    amountVnd: number;
    method: PaymentRecord['method'];
  }): Promise<PaymentRecord> => {
    if (!firebaseUser || !userProfile) {
      throw new Error('Cần đăng nhập để thanh toán.');
    }
    // P0: Orders are created server-side via PayOS API and start strictly as 'pending'.
    // Client never self-activates paid plans or writes status: 'paid' directly to Firestore.
    const apiOrderRes = await createPayOSOrder({ packageId: payload.packageId });
    const serverOrder = apiOrderRes.order;
    const payId = makeSafeId('pay');
    const transactionRef = `PAYOS-${serverOrder.orderCode}`;
    const record: PaymentRecord = {
      id: payId,
      userId: firebaseUser.uid,
      userName: userProfile.displayName.slice(0, 120),
      companyName: (userProfile.companyName || userProfile.displayName).slice(0, 150),
      packageId: serverOrder.packageId,
      packageName: serverOrder.packageName,
      amountVnd: serverOrder.amountVnd,
      method: payload.method,
      status: 'pending',
      transactionRef,
    };
    try {
      await setDoc(doc(db, 'payments', payId), {
        userId: record.userId,
        userName: record.userName,
        companyName: record.companyName,
        packageId: record.packageId,
        packageName: record.packageName,
        amountVnd: record.amountVnd,
        method: record.method,
        status: 'pending',
        transactionRef: record.transactionRef,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setUserPayments((prev) => [record, ...prev]);
      await pushNotification({
        userId: firebaseUser.uid,
        title: `Đã tạo đơn chờ thanh toán: ${record.packageName}`,
        message: `Mã đơn ${transactionRef} · ${record.amountVnd.toLocaleString('vi-VN')} ₫. Gói sẽ tự động kích hoạt sau khi xác minh webhook PayOS hoặc Admin đối soát.`,
        type: 'payment',
        linkTab: 'employer',
      });
      showToast(
        'Đã tạo đơn chờ thanh toán (Pending)',
        apiOrderRes.notice || `Mã đơn ${transactionRef} · Vui lòng hoàn tất qua cổng PayOS.`
      );
      if (serverOrder.checkoutUrl) {
        setV32HubTab('billing');
      }
      return record;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `payments/${payId}`);
    }
  };

  const handleRequestAccountDeletion = async (reason: string) => {
    if (!firebaseUser || !userProfile) {
      throw new Error('Cần đăng nhập để gửi yêu cầu xóa tài khoản.');
    }
    const reqId = makeSafeId('delreq');
    await setDoc(doc(db, 'accountDeletionRequests', reqId), {
      userId: firebaseUser.uid,
      email: userProfile.email.slice(0, 200),
      reason: reason.slice(0, 500),
      status: 'requested',
      createdAt: serverTimestamp(),
    });
    showToast('Đã ghi nhận yêu cầu', 'Yêu cầu xóa dữ liệu cá nhân đã được chuyển tới bộ phận quản trị.');
  };

  // ==================== PHASE 2 NEW FIRESTORE ACTIONS ====================

  const handleSubmitReview = async (
    payload: Omit<CompanyReview, 'id' | 'authorId' | 'createdAt'>
  ) => {
    if (demoCatalog || SEED_COMPANIES.some(company => company.id === payload.companyId)) throw new Error('Không gửi đánh giá thật cho dữ liệu minh hoạ.');
    if (!firebaseUser) return;
    const revId = makeSafeId('rev');
    const docData = {
      ...payload,
      authorId: firebaseUser.uid,
      createdAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'companyReviews', revId), docData);
      setCompanyReviews((prev) => [{ id: revId, ...payload, authorId: firebaseUser.uid }, ...prev]);
      showToast('Đã đăng đánh giá ẩn danh', `Đánh giá cho ${payload.companyName} đã được lưu minh bạch.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `companyReviews/${revId}`);
    }
  };

  const handleSubmitInterviewVault = async (
    payload: Omit<InterviewVaultEntry, 'id' | 'authorId' | 'createdAt'>
  ) => {
    if (demoCatalog || SEED_COMPANIES.some(company => company.id === payload.companyId)) throw new Error('Không gửi dữ liệu thật cho danh mục minh hoạ.');
    if (!firebaseUser) return;
    const entryId = makeSafeId('ivault');
    const docData = {
      ...payload,
      authorId: firebaseUser.uid,
      createdAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'interviewQuestions', entryId), docData);
      setInterviewVault((prev) => [{ id: entryId, ...payload, authorId: firebaseUser.uid }, ...prev]);
      showToast('Đã đóng góp Kho đề Phỏng vấn', `Đề thi ${payload.roleTitle} tại ${payload.companyName} đã được chia sẻ.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `interviewQuestions/${entryId}`);
    }
  };

  const handleSubmitReferral = async (payload: {
    job: Job;
    candidateName: string;
    candidateContact: string;
    note: string;
  }) => {
    if (demoCatalog || catalogTrust.isFixtureJob(payload.job)) throw new Error('Không gửi giới thiệu thật cho tin minh hoạ.');
    if (!firebaseUser || !userProfile) return;
    const refId = makeSafeId('ref');
    const record: Omit<ReferralRecord, 'id' | 'createdAt'> = {
      referrerId: firebaseUser.uid,
      referrerName: userProfile.displayName.slice(0, 120),
      jobId: payload.job.id,
      jobTitle: payload.job.title.slice(0, 180),
      companyName: payload.job.companyName.slice(0, 150),
      candidateName: payload.candidateName.slice(0, 120),
      candidateContact: payload.candidateContact.slice(0, 160),
      note: payload.note.slice(0, 600),
      bountyVnd: payload.job.referralBonusVnd || 5_000_000,
      status: 'submitted',
    };
    try {
      await setDoc(doc(db, 'referrals', refId), {
        ...record,
        createdAt: serverTimestamp(),
      });
      setReferrals((prev) => [{ id: refId, ...record }, ...prev]);
      showToast(
        'Đã ghi nhận tiến cử',
        `Bạn đã giới thiệu ${record.candidateName} · Thưởng dự kiến ${record.bountyVnd.toLocaleString('vi-VN')} ₫.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `referrals/${refId}`);
    }
  };

  const handleUnlockTalent = async (talent: TalentProfile) => {
    if (!firebaseUser) return;
    const unlockId = `unlock_${firebaseUser.uid.slice(0, 16)}_${talent.id}`.replace(/[^a-zA-Z0-9_-]/g, '');
    try {
      await setDoc(doc(db, 'talentUnlocks', unlockId), {
        employerId: firebaseUser.uid,
        talentId: talent.id,
        talentName: talent.fullName.slice(0, 120),
        createdAt: serverTimestamp(),
      });
      setTalentUnlocks((prev) => [
        { id: unlockId, employerId: firebaseUser.uid, talentId: talent.id, talentName: talent.fullName },
        ...prev,
      ]);
      showToast('Đã mở khóa hồ sơ nhân tài', `Bạn có thể liên hệ trực tiếp với ${talent.fullName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `talentUnlocks/${unlockId}`);
    }
  };

  const handleScheduleInterview = async (payload: {
    app: ApplicationRecord;
    scheduledAt: string;
    mode: 'online_meet' | 'onsite';
    meetingLinkOrAddress: string;
    notes: string;
  }) => {
    if (!firebaseUser) return;
    const schId = makeSafeId('int');
    const record: Omit<InterviewSchedule, 'id' | 'createdAt'> = {
      applicationId: payload.app.id,
      jobId: payload.app.jobId,
      jobTitle: payload.app.jobTitle.slice(0, 180),
      companyName: payload.app.companyName.slice(0, 150),
      employerId: firebaseUser.uid,
      candidateId: payload.app.candidateId,
      candidateName: payload.app.candidateName.slice(0, 120),
      scheduledAt: payload.scheduledAt.slice(0, 120),
      mode: payload.mode,
      meetingLinkOrAddress: payload.meetingLinkOrAddress.slice(0, 400),
      notes: payload.notes.slice(0, 600),
      status: 'scheduled',
    };
    try {
      await setDoc(doc(db, 'interviewSchedules', schId), {
        ...record,
        createdAt: serverTimestamp(),
      });
      setEmployerInterviews((prev) => [{ id: schId, ...record }, ...prev]);
      if (payload.app.candidateId === firebaseUser.uid) {
        setCandidateInterviews((prev) => [{ id: schId, ...record }, ...prev]);
      }
      if (payload.app.status !== 'interview' && payload.app.status !== 'offered' && payload.app.status !== 'rejected') {
        await handleUpdateApplicationStatus(payload.app, 'interview');
      }
      await pushNotification({
        userId: payload.app.candidateId,
        title: `Thư mời phỏng vấn — ${payload.app.companyName}`,
        message: `Lịch hẹn ${payload.scheduledAt} cho vị trí ${payload.app.jobTitle}. Địa điểm/Link: ${payload.meetingLinkOrAddress}`,
        type: 'application',
        linkTab: 'tools',
      });
      showToast('Đã gửi lịch phỏng vấn', `Thông báo lịch hẹn đã gửi đến ${payload.app.candidateName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `interviewSchedules/${schId}`);
    }
  };

  const handleCreateVideoScreening = async (payload: {
    jobId: string;
    jobTitle: string;
    companyName: string;
    questions: string[];
    timeLimitSeconds: number;
  }) => {
    if (!firebaseUser) return;
    const vsId = makeSafeId('vscreen');
    const record: Omit<VideoScreeningSet, 'id' | 'createdAt'> = {
      employerId: firebaseUser.uid,
      jobId: payload.jobId.slice(0, 120),
      jobTitle: payload.jobTitle.slice(0, 180),
      companyName: payload.companyName.slice(0, 150),
      questions: payload.questions.slice(0, 5),
      timeLimitSeconds: Math.max(30, Math.min(300, payload.timeLimitSeconds)),
      submissionsCount: 0,
      aiRubricSummary: 'Đánh giá tự động độ rõ ràng, tư duy giải quyết vấn đề và sự phù hợp văn hóa.',
    };
    try {
      await setDoc(doc(db, 'videoScreenings', vsId), {
        ...record,
        createdAt: serverTimestamp(),
      });
      setVideoScreenings((prev) => [{ id: vsId, ...record }, ...prev]);
      showToast('Đã tạo bộ Video Screening', `Bộ câu hỏi cho "${record.jobTitle}" đã sẵn sàng gửi ứng viên.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `videoScreenings/${vsId}`);
    }
  };

  const handleSubmitTaxVerification = async (payload: {
    companyName: string;
    taxCode: string;
    businessLicense: string;
    industry: string;
    location: string;
  }) => {
    if (!firebaseUser) return;
    const compId = `comp_${firebaseUser.uid.slice(0, 16)}`.replace(/[^a-zA-Z0-9_-]/g, '');
    const ref = doc(db, 'companies', compId);
    try {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          name: payload.companyName.slice(0, 150),
          taxCode: payload.taxCode.slice(0, 40),
          businessLicense: payload.businessLicense.slice(0, 80),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ownerId: firebaseUser.uid,
          name: payload.companyName.slice(0, 150),
          industry: payload.industry.slice(0, 100),
          size: '50 - 200 nhân sự',
          location: payload.location.slice(0, 120),
          description: `Gian hàng tuyển dụng chính thức của ${payload.companyName}, đã nộp hồ sơ xác thực pháp nhân MST ${payload.taxCode}.`,
          coverImage: GENERATED_IMAGES.techCampus,
          galleryImages: [GENERATED_IMAGES.techCampus],
          benefits: ['Chế độ bảo hiểm đầy đủ theo luật lao động', 'Môi trường làm việc chuyên nghiệp'],
          rating: 4.8,
          verified: false,
          taxCode: payload.taxCode.slice(0, 40),
          businessLicense: payload.businessLicense.slice(0, 80),
          taxVerified: false,
          openJobsCount: employerJobs.length,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      showToast('Đã gửi hồ sơ xác thực MST', `Mã số thuế ${payload.taxCode} đang chờ Admin CMS phê duyệt.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `companies/${compId}`);
    }
  };

  // ==================== ADMIN CMS ACTIONS ====================

  const handleResetDemoCatalog = async () => {
    if (!demoCatalog || !isAdmin) return;
    // Only reset local demo state; never write bundled data to Firestore.
    setJobs(SEED_JOBS);
    setCompanies(SEED_COMPANIES);
    setCompanyReviews(INITIAL_COMPANY_REVIEWS);
    setInterviewVault(INITIAL_INTERVIEW_VAULT);
    setAdminAllJobs(SEED_JOBS);
    setAdminAllCompanies(SEED_COMPANIES);
    setAnalyticsSeries(INITIAL_ANALYTICS_SERIES);
    showToast('Đã đặt lại bảng minh hoạ', 'Chỉ dữ liệu mẫu trong bộ nhớ, không đồng bộ Firestore.');
  };

  const handleUpdateJobStatus = async (job: Job, status: Job['status']) => {
    if (!isAdmin) return;
    if (demoCatalog) {
      setAdminAllJobs(prev => prev.map(j => j.id === job.id ? { ...j, status } : j));
      setJobs(prev => prev.map(j => j.id === job.id ? { ...j, status } : j));
      return;
    }
    if (catalogTrust.isFixtureJob(job)) {
      showToast('Cần rà soát nguồn', 'Tin mẫu cũ vẫn được lưu để rà soát; không tự công bố lại.');
      return;
    }
    try {
      // Moderation updates only existing DB documents; no seed fallback create.
      const ref = doc(db, 'jobs', job.id);
      if (!(await getDoc(ref)).exists()) throw new Error('Không tìm thấy tin tuyển dụng trong cơ sở dữ liệu.');
      await updateDoc(ref, { status, updatedAt: serverTimestamp() });
      setAdminAllJobs(prev => prev.map(j => j.id === job.id ? { ...j, status } : j));
      await loadPublicCatalog();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `jobs/${job.id}`);
    }
  };

  const handleToggleCompanyVerified = async (company: Company) => {
    if (!isAdmin) return;
    const nextVerified = !company.verified;
    if (demoCatalog) {
      const update = (prev: Company[]) => prev.map(c => c.id === company.id ? { ...c, verified: nextVerified, taxVerified: nextVerified } : c);
      setAdminAllCompanies(update);
      setCompanies(update);
      return;
    }
    if (catalogTrust.isFixtureCompany(company)) {
      showToast('Cần rà soát nguồn', 'Hồ sơ mẫu cũ được giữ lại; cần xác minh độc lập trước khi công bố.');
      return;
    }
    try {
      const ref = doc(db, 'companies', company.id);
      if (!(await getDoc(ref)).exists()) throw new Error('Không tìm thấy doanh nghiệp trong cơ sở dữ liệu.');
      await updateDoc(ref, {
        verified: nextVerified, taxVerified: nextVerified, updatedAt: serverTimestamp(),
      });
      setAdminAllCompanies(prev => prev.map(c => c.id === company.id ? { ...c, verified: nextVerified, taxVerified: nextVerified } : c));
      await loadPublicCatalog();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `companies/${company.id}`);
    }
  };

  const handleGrantAdmin = async (payload: {
    uid: string;
    email: string;
    displayName: string;
    adminLevel: AdminRecord['adminLevel'];
  }) => {
    if (!isAdmin || !firebaseUser) return;
    try {
      await setDoc(doc(db, 'admins', payload.uid), {
        uid: payload.uid,
        email: payload.email.slice(0, 200),
        displayName: payload.displayName.slice(0, 120),
        adminLevel: payload.adminLevel,
        grantedBy: firebaseUser.uid,
        createdAt: serverTimestamp(),
      });
      await loadAdminData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `admins/${payload.uid}`);
    }
  };

  const handleRevokeAdmin = async (uid: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'admins', uid));
      setAdminRecords((prev) => prev.filter((a) => a.uid !== uid));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `admins/${uid}`);
    }
  };

  const handleRefundPayment = async (payment: PaymentRecord) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'payments', payment.id), {
        status: 'refunded',
        updatedAt: serverTimestamp(),
      });
      setAdminAllPayments((prev) =>
        prev.map((p) => (p.id === payment.id ? { ...p, status: 'refunded' } : p))
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `payments/${payment.id}`);
    }
  };

  // ==================== EMPLOYER 1-CLICK APPROVAL, PACKAGES & 2x3-DAY GRACE ====================

  const handleRequestEmployerApproval = async () => {
    if (!firebaseUser || !userProfile) return;
    const nowMs = Date.now();
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        approvalRequestedAtMs: nowMs,
        updatedAt: serverTimestamp(),
      });
      setUserProfile((prev) => (prev ? { ...prev, approvalRequestedAtMs: nowMs } : prev));
      showToast(
        'Đã gửi yêu cầu duyệt nhanh 1 chạm',
        'Admin CMS đã nhận yêu cầu mở quyền đăng tuyển cho tài khoản của bạn.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    }
  };

  const handleToggleCandidateAutoMatch = async (enabled: boolean) => {
    if (!firebaseUser) return;
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        autoMatchEnabled: enabled,
        updatedAt: serverTimestamp(),
      });
      setUserProfile((prev) => (prev ? { ...prev, autoMatchEnabled: enabled } : prev));
      showToast(
        enabled ? 'Đã bật tự động Matching & phân bổ hồ sơ' : 'Đã tạm dừng tự phân bổ hồ sơ',
        enabled
          ? 'Hồ sơ của bạn sẽ tự động khớp và đề xuất tới các Nhà tuyển dụng Pro phù hợp.'
          : 'Nhà tuyển dụng sẽ không nhận tự động đề xuất hồ sơ của bạn cho đến khi bật lại.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${firebaseUser.uid}`);
    }
  };

  const handleApproveEmployer = async (
    targetUser: UserProfile,
    status: EmployerApprovalStatus
  ) => {
    if (!isAdmin) return;
    const nowMs = Date.now();
    const spec = getPackageSpecById(targetUser.packageId);
    const patch: Partial<UserProfile> = {
      employerApprovalStatus: status,
      ...(status === 'approved' && !targetUser.packageExpiresAtMs
        ? {
            packageId: spec.id,
            packageName: spec.name,
            maxJobSlots: targetUser.maxJobSlots ?? spec.maxJobSlots,
            packageStartsAtMs: nowMs,
            packageExpiresAtMs: nowMs + spec.durationDays * DAY_MS,
            graceExtensionsUsed: targetUser.graceExtensionsUsed ?? 0,
            expiryNotified: false,
          }
        : {}),
    };
    try {
      await updateDoc(doc(db, 'users', targetUser.uid), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      setAdminUsers((prev) =>
        prev.map((u) => (u.uid === targetUser.uid ? { ...u, ...patch } : u))
      );
      if (firebaseUser?.uid === targetUser.uid) {
        setUserProfile((prev) => (prev ? { ...prev, ...patch } : prev));
      }
      await pushNotification({
        userId: targetUser.uid,
        title:
          status === 'approved'
            ? 'Tài khoản Nhà tuyển dụng đã được duyệt 1 chạm!'
            : status === 'rejected'
              ? 'Yêu cầu duyệt tài khoản Nhà tuyển dụng cần bổ sung'
              : 'Tài khoản Nhà tuyển dụng chuyển về trạng thái chờ duyệt',
        message:
          status === 'approved'
            ? `Chúc mừng ${targetUser.companyName || targetUser.displayName}! Bạn đã được mở quyền đăng tin tuyển dụng trên ViecAi.asia.`
            : 'Vui lòng cập nhật thông tin doanh nghiệp / MST để Admin xem xét duyệt lại.',
        type: 'system',
        linkTab: 'employer',
      });
      showToast(
        status === 'approved' ? 'Đã duyệt 1 chạm thành công' : 'Đã cập nhật trạng thái NTD',
        `${targetUser.companyName || targetUser.displayName}`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUser.uid}`);
    }
  };

  const handleAssignEmployerPackage = async (targetUser: UserProfile, packageId: string) => {
    if (!isAdmin) return;
    const spec = getPackageSpecById(packageId);
    const nowMs = Date.now();
    const patch: Partial<UserProfile> = {
      plan: spec.planTier,
      packageId: spec.id,
      packageName: spec.name,
      maxJobSlots: spec.maxJobSlots,
      packageStartsAtMs: nowMs,
      packageExpiresAtMs: nowMs + spec.durationDays * DAY_MS,
      graceExtensionsUsed: 0,
      expiryNotified: false,
    };
    try {
      await updateDoc(doc(db, 'users', targetUser.uid), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      setAdminUsers((prev) =>
        prev.map((u) => (u.uid === targetUser.uid ? { ...u, ...patch } : u))
      );
      if (firebaseUser?.uid === targetUser.uid) {
        setUserProfile((prev) => (prev ? { ...prev, ...patch } : prev));
      }
      await pushNotification({
        userId: targetUser.uid,
        title: `Admin đã kích hoạt ${spec.name}`,
        message: `Hạn mức ${spec.maxJobSlots} vị trí tuyển dụng · Thời hạn ${spec.durationDays} ngày (đã làm mới lượt gia hạn 2×3 ngày).`,
        type: 'payment',
        linkTab: 'employer',
      });
      showToast('Đã cập nhật gói tuyển dụng', `${targetUser.companyName || targetUser.displayName} → ${spec.name}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUser.uid}`);
    }
  };

  const handleExtendEmployerGrace = async (targetUser: UserProfile) => {
    if (!isAdmin || !firebaseUser) return;
    const currentUsed = targetUser.graceExtensionsUsed ?? 0;
    if (currentUsed >= MAX_GRACE_EXTENSIONS) {
      await handleNotifyEmployerExpired(targetUser);
      return;
    }
    const nowMs = Date.now();
    const baseMs = Math.max(nowMs, targetUser.packageExpiresAtMs || nowMs);
    const nextUsed = currentUsed + 1;
    const nextExpires = baseMs + GRACE_EXTENSION_DAYS * DAY_MS;
    const patch: Partial<UserProfile> = {
      packageExpiresAtMs: nextExpires,
      graceExtensionsUsed: nextUsed,
      expiryNotified: false,
    };
    try {
      await updateDoc(doc(db, 'users', targetUser.uid), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
      setAdminUsers((prev) =>
        prev.map((u) => (u.uid === targetUser.uid ? { ...u, ...patch } : u))
      );
      if (firebaseUser.uid === targetUser.uid) {
        setUserProfile((prev) => (prev ? { ...prev, ...patch } : prev));
      }
      await pushNotification({
        userId: targetUser.uid,
        title: `Đã gia hạn khẩn cấp +${GRACE_EXTENSION_DAYS} ngày (Lần ${nextUsed}/${MAX_GRACE_EXTENSIONS})`,
        message:
          nextUsed >= MAX_GRACE_EXTENSIONS
            ? `Admin đã gia hạn lần cuối (+3 ngày) cho gói đăng tin của bạn. Sau khi hết 3 ngày này, gói sẽ chuyển sang trạng thái Hết hạn.`
            : `Admin đã gia hạn thêm 3 ngày cho gói đăng tin. Bạn còn ${MAX_GRACE_EXTENSIONS - nextUsed} lần gia hạn dự phòng.`,
        type: 'system',
        linkTab: 'employer',
      });
      showToast(
        `Đã gia hạn +${GRACE_EXTENSION_DAYS} ngày (Lần ${nextUsed}/${MAX_GRACE_EXTENSIONS})`,
        targetUser.companyName || targetUser.displayName
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUser.uid}`);
    }
  };

  const handleNotifyEmployerExpired = async (targetUser: UserProfile) => {
    if (!isAdmin || !firebaseUser) return;
    try {
      await updateDoc(doc(db, 'users', targetUser.uid), {
        expiryNotified: true,
        updatedAt: serverTimestamp(),
      });
      setAdminUsers((prev) =>
        prev.map((u) => (u.uid === targetUser.uid ? { ...u, expiryNotified: true } : u))
      );
      await pushNotification({
        userId: targetUser.uid,
        title: 'Thông báo Hết hạn gói đăng tin tuyển dụng',
        message: `Gói ${targetUser.packageName || 'tuyển dụng'} đã hết hạn sau ${MAX_GRACE_EXTENSIONS} lần gia hạn (mỗi lần 3 ngày). Vui lòng mua gói mới để tiếp tục đăng tin.`,
        type: 'system',
        linkTab: 'employer',
      });
      await pushNotification({
        userId: firebaseUser.uid,
        title: `Đã khóa gói hết hạn: ${targetUser.companyName || targetUser.displayName}`,
        message: 'Tài khoản đã sử dụng hết 2/2 lần gia hạn 3 ngày và đã nhận thông báo hết hạn chính thức.',
        type: 'system',
        linkTab: 'admin',
      });
      showToast('Đã gửi thông báo Hết hạn gói', `${targetUser.companyName || targetUser.displayName}`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${targetUser.uid}`);
    }
  };

  const handlePushExpirySummaryToAdmin = async (summaryText: string) => {
    if (demoCatalog || !isAdmin || !firebaseUser) return;
    await pushNotification({
      userId: firebaseUser.uid,
      title: 'Cảnh báo Gói Nhà tuyển dụng sắp/đã hết hạn',
      message: summaryText.slice(0, 580),
      type: 'system',
      linkTab: 'admin',
    });
    showToast('Đã đẩy thông báo về Admin', summaryText.slice(0, 120));
  };

  // Auto-detect expiring/expired employer packages on Admin login and push alert once per session
  useEffect(() => {
    if (demoCatalog || !isAdmin || !firebaseUser || adminUsers.length === 0) return;
    const sessionKey = `viecai-admin-expiry-checked-${firebaseUser.uid}`;
    try {
      if (sessionStorage.getItem(sessionKey)) return;
    } catch {
      // ignore storage errors
    }

    const alerts: string[] = [];
    for (const u of adminUsers) {
      if (u.role !== 'employer' && !u.companyName) continue;
      const count = adminAllJobs.filter((j) => j.employerId === u.uid && j.status === 'active').length;
      const snap = evaluateEmployerPackage(u, count, false);
      if (
        snap.lifecycleStatus === 'expiring_soon' ||
        snap.lifecycleStatus === 'expired_can_extend' ||
        snap.lifecycleStatus === 'expired_final'
      ) {
        alerts.push(`${u.companyName || u.displayName} (${snap.statusLabel})`);
      }
    }

    if (alerts.length > 0) {
      try {
        sessionStorage.setItem(sessionKey, '1');
      } catch {
        // ignore
      }
      const msg = alerts.slice(0, 3).join(' · ');
      pushNotification({
        userId: firebaseUser.uid,
        title: `Cảnh báo: ${alerts.length} gói NTD sắp/đã hết hạn`,
        message: msg.slice(0, 580),
        type: 'system',
        linkTab: 'admin',
      });
      showToast(`Cảnh báo Admin: ${alerts.length} gói NTD sắp/đã hết hạn`, msg);
    }
  }, [isAdmin, firebaseUser, adminUsers, adminAllJobs, pushNotification, showToast, demoCatalog]);

  const markNotificationRead = async (item: NotificationItem) => {
    if (item.linkTab) {
      setView(item.linkTab as AppView);
      setAccountMenuOpen(false);
    }
    if (item.read) return;
    try {
      await updateDoc(doc(db, 'notifications', item.id), { read: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${item.id}`);
    }
  };

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const appliedJobIds = useMemo(
    () => new Set(candidateApplications.map((a) => a.jobId)),
    [candidateApplications]
  );

  // Strict 3-Zone Top Bar: 5 concise single-line nav links including dedicated Hiring Companies spotlight
  const primaryNav: { id: AppView; label: string; hasCompanyDropdown?: boolean }[] = [
    { id: 'jobs', label: 'Việc làm' },
    { id: 'companies', label: 'Công ty', hasCompanyDropdown: true },
    { id: 'cv-builder', label: 'Tạo CV AI' },
    { id: 'ecosystem', label: 'Bản đồ & Lương' },
    { id: 'tools', label: 'Công cụ AI' },
  ];

  const featuredMenuCompanies = useMemo(() => {
    return companies.slice(0, 4).map((comp) => {
      const compJobs = jobs.filter((j) => j.status === 'active' && j.companyId === comp.id);
      const avgResponse = demoCatalog && compJobs.length
        ? Math.round(compJobs.reduce((acc, j) => acc + (j.responseRatePct ?? 0), 0) / compJobs.length)
        : null;
      const maxSalary = compJobs.length ? Math.max(...compJobs.map((j) => j.salaryMax)) : null;
      return {
        ...comp,
        liveOpenCount: compJobs.length,
        avgResponse,
        maxSalary,
      };
    });
  }, [companies, jobs, demoCatalog]);

  const handleCommandNavigate = (targetView: AppView, subAction?: string) => {
    setView(targetView);
    if (targetView === 'tools' && subAction) {
      setToolsSubTab(subAction as CareerToolsTab);
    }
    if (targetView === 'ecosystem' && subAction) {
      setEcosystemSubTab(subAction as EcosystemTab);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FB] dark:bg-[#060A14] text-slate-900 dark:text-slate-100 transition-colors">
      {/* Strict 3-Zone Top Bar Contract */}
      <header
        className="viecai-header sticky top-0 z-30 h-12 sm:h-16 bg-white/90 dark:bg-[#090E1A]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80"
        onMouseLeave={() => setCompanyMenuOpen(false)}
      >
        <div className="max-w-7xl mx-auto h-full px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-8">
          {/* Zone 1: Brand Icon + Wordmark */}
          <button
            type="button"
            onClick={() => {
              setView('jobs');
              setCompanyMenuOpen(false);
            }}
            className="inline-flex items-center gap-2 sm:gap-2.5 font-display text-lg sm:text-xl font-extrabold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <img src="/icon.svg" alt="" className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg shadow-xs shrink-0" />
            <span>
              Viec<span className="text-blue-700 dark:text-blue-400">Ai</span>
              <span className="text-amber-600 dark:text-amber-400 text-sm sm:text-base font-bold">.asia</span>
            </span>
          </button>

          {/* Zone 2: 5 concise single-line text nav links (with Hiring Companies Spotlight Menu) */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300 h-full">
            {primaryNav.map((item) => {
              const isActive = view === item.id;
              if (item.hasCompanyDropdown) {
                return (
                  <div
                    key={item.id}
                    className="relative h-full flex items-center"
                    onMouseEnter={() => setCompanyMenuOpen(true)}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setView('companies');
                        setCompanyMenuOpen(false);
                      }}
                      className={`inline-flex items-center gap-1 py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                        isActive || companyMenuOpen
                          ? 'text-blue-700 dark:text-blue-400 font-semibold border-blue-700 dark:border-blue-400'
                          : 'border-transparent hover:text-slate-950 dark:hover:text-white'
                      }`}
                    >
                      <span>{item.label}</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform duration-150 ${
                          companyMenuOpen ? 'rotate-180 text-blue-600 dark:text-blue-400' : 'text-slate-400'
                        }`}
                      />
                    </button>

                    {/* ViecAi.asia Hiring Companies Mega-Menu */}
                    {companyMenuOpen && (
                      <div className="absolute left-1/2 -translate-x-1/2 top-16 pt-2 z-50 w-[760px] max-w-[92vw]">
                        <div className="bg-white dark:bg-[#0D1424] border border-slate-200/90 dark:border-slate-800 rounded-2xl shadow-2xl shadow-slate-950/15 dark:shadow-black/50 overflow-hidden">
                          <div className="grid grid-cols-12">
                            {/* Left Column: Structured Directory */}
                            <div className="col-span-5 bg-slate-50/90 dark:bg-[#090E1A] p-5 border-r border-slate-200/80 dark:border-slate-800 flex flex-col justify-between gap-4">
                              <div className="space-y-3">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                                  Khám phá Doanh nghiệp
                                </div>
                                <div className="space-y-1">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSelectedCompanyId(null);
                                      setView('companies');
                                      setCompanyMenuOpen(false);
                                    }}
                                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white dark:hover:bg-slate-800/80 transition-colors cursor-pointer group"
                                  >
                                    <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 flex items-center justify-between">
                                      <span>Danh mục doanh nghiệp đang tuyển</span>
                                      <span className="text-[10px] font-mono font-bold text-amber-600 dark:text-amber-400">PRO</span>
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                      Xem hồ sơ doanh nghiệp và trạng thái MST
                                    </p>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEcosystemSubTab('reviews');
                                      setView('ecosystem');
                                      setCompanyMenuOpen(false);
                                    }}
                                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white dark:hover:bg-slate-800/80 transition-colors cursor-pointer group"
                                  >
                                    <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400">
                                      Review & Lương ẩn danh
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                      Đánh giá thực tế từ nhân sự nội bộ & văn hóa OT
                                    </p>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEcosystemSubTab('map');
                                      setView('ecosystem');
                                      setCompanyMenuOpen(false);
                                    }}
                                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white dark:hover:bg-slate-800/80 transition-colors cursor-pointer group"
                                  >
                                    <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400">
                                      Bản đồ Văn phòng theo Quận
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                      Xem khoảng cách đi làm thực tế TP.HCM · HN · ĐN
                                    </p>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEcosystemSubTab('vault');
                                      setView('ecosystem');
                                      setCompanyMenuOpen(false);
                                    }}
                                    className="w-full text-left px-3 py-2.5 rounded-xl hover:bg-white dark:hover:bg-slate-800/80 transition-colors cursor-pointer group"
                                  >
                                    <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400">
                                      Kho đề Phỏng vấn theo Công ty
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                      Xem trước câu hỏi thực chiến từng doanh nghiệp
                                    </p>
                                  </button>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  setView('employer');
                                  setCompanyMenuOpen(false);
                                }}
                                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#090E1A] dark:bg-blue-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-blue-500 transition-colors cursor-pointer"
                              >
                                <span>Dành cho Nhà tuyển dụng</span>
                                <ArrowUpRight className="w-3.5 h-3.5 text-amber-400 dark:text-white" />
                              </button>
                            </div>

                            {/* Right Column: Live Featured Hiring Companies */}
                            <div className="col-span-7 p-5 space-y-3.5">
                              <div className="flex items-center justify-between">
                                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                  Nhà tuyển dụng nổi bật ({companies.length})
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedCompanyId(null);
                                    setView('companies');
                                    setCompanyMenuOpen(false);
                                  }}
                                  className="text-xs font-semibold text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                >
                                  Xem tất cả
                                  <ArrowUpRight className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <div className="grid grid-cols-1 gap-2.5">
                                {featuredMenuCompanies.map((comp) => (
                                  <button
                                    key={comp.id}
                                    type="button"
                                    onClick={() => {
                                      setSelectedCompanyId(comp.id);
                                      setView('companies');
                                      setCompanyMenuOpen(false);
                                    }}
                                    className="w-full text-left flex items-center gap-3.5 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-blue-600/60 dark:hover:border-blue-500/70 hover:bg-blue-50/40 dark:hover:bg-blue-950/25 transition-all cursor-pointer group"
                                  >
                                    <CompanyVisualCover
                                      company={comp}
                                      className="w-16 h-12 rounded-lg shrink-0"
                                      showBrandOverlay={false}
                                    />
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-blue-700 dark:group-hover:text-blue-400 truncate">
                                          {comp.name}
                                        </span>
                                        <span className="inline-flex items-center gap-0.5 text-[11px] font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 shrink-0">
                                          <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                                          {comp.rating > 0 ? comp.rating.toFixed(1) : "Chưa có đánh giá"}
                                        </span>
                                      </div>
                                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                        {comp.industry} · {comp.size}
                                      </div>
                                      <div className="flex items-center gap-2 mt-1 text-[11px] font-mono tabular-nums">
                                        <span className="font-semibold text-blue-700 dark:text-blue-400">
                                          {comp.liveOpenCount} vị trí mở
                                        </span>
                                        <span className="text-slate-300 dark:text-slate-700">·</span>
                                        <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1">
                                          <Clock className="w-3 h-3" />
                                          {comp.avgResponse === null ? "HR: chưa có số liệu" : `HR ${comp.avgResponse}% (mẫu)`}
                                        </span>
                                        <span className="text-slate-300 dark:text-slate-700">·</span>
                                        <span className="text-slate-600 dark:text-slate-300">
                                          {comp.maxSalary === null ? "Chưa có tin mở" : `tới ${comp.maxSalary}Tr`}
                                        </span>
                                      </div>
                                    </div>
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setView(item.id);
                    setCompanyMenuOpen(false);
                  }}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-blue-700 dark:text-blue-400 font-semibold border-blue-700 dark:border-blue-400'
                      : 'border-transparent hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Pro Compact Account Avatar Trigger */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 relative">
            {userProfile ? (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setAccountMenuOpen((o) => !o);
                }}
                title={`${userProfile.displayName} · Mở menu tài khoản & thông báo`}
                aria-label={`Tài khoản ${userProfile.displayName}${unreadNotifCount > 0 ? ` (${unreadNotifCount} thông báo mới)` : ''}`}
                className="group relative inline-flex items-center gap-2 p-0.5 lg:pr-2.5 rounded-full bg-slate-100/90 dark:bg-slate-800/90 hover:bg-blue-50 dark:hover:bg-slate-700/90 border border-slate-200/90 dark:border-slate-700/90 transition-all cursor-pointer shrink-0 shadow-xs"
              >
                <span
                  className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center overflow-hidden text-[10px] sm:text-[11px] font-extrabold tracking-tight text-white shrink-0 ring-2 ${
                    isAdmin
                      ? 'bg-gradient-to-br from-[#090E1A] via-blue-800 to-amber-500 ring-amber-400/90'
                      : 'bg-gradient-to-br from-[#090E1A] via-[#1E3A8A] to-blue-600 ring-blue-500/40 group-hover:ring-blue-500'
                  }`}
                >
                  {userProfile.photoURL ? (
                    <img
                      src={userProfile.photoURL}
                      alt={userProfile.displayName}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span>
                      {(userProfile.displayName || 'VA')
                        .trim()
                        .split(/\s+/)
                        .slice(-2)
                        .map((part) => part[0])
                        .join('')
                        .toUpperCase()}
                    </span>
                  )}
                </span>
                {unreadNotifCount > 0 ? (
                  <span className="absolute -top-1 -right-1 lg:right-auto lg:left-6 min-w-[16px] h-4 px-1 rounded-full bg-amber-500 text-slate-950 font-mono tabular-nums text-[9px] font-extrabold flex items-center justify-center ring-2 ring-white dark:ring-[#090E1A]">
                    {unreadNotifCount > 9 ? '9+' : unreadNotifCount}
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className={`absolute bottom-0 right-0 lg:right-auto lg:left-6 w-2.5 h-2.5 rounded-full ring-2 ring-white dark:ring-[#090E1A] ${
                      isAdmin ? 'bg-amber-400' : 'bg-emerald-500'
                    }`}
                  />
                )}
                <span className="hidden lg:inline text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[100px] truncate">
                  {userProfile.displayName.split(' ').slice(-2).join(' ')}
                </span>
                <ChevronDown className="hidden lg:inline w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setModalMode('auth')}
                className="px-3 sm:px-4 py-1.5 sm:py-2 bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-semibold rounded-full sm:rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                Đăng nhập
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setAccountMenuOpen(false);
                setMobileMenuOpen((o) => !o);
              }}
              aria-label="Mở menu điều hướng"
              className="md:hidden p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
            </button>

            {/* Compact Pro Account & Real-time Notifications Popover */}
            {accountMenuOpen && userProfile && (
              <div className="viecai-account-menu absolute right-0 top-10 sm:top-12 w-64 sm:w-76 max-w-[calc(100vw-1rem)] max-h-[calc(100dvh-96px)] overflow-y-auto bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-xl sm:rounded-2xl shadow-2xl z-50">
                <div className="px-3 py-2.5 sm:p-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-[#090E1A]">
                  <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">{userProfile.displayName}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{userProfile.email}</div>
                  <div className="text-[11px] font-semibold text-blue-700 dark:text-blue-400 mt-0.5">
                    {isAdmin
                      ? 'Quản trị viên (Admin CMS)'
                      : userProfile.role === 'employer'
                        ? 'Tài khoản Nhà tuyển dụng'
                        : 'Tài khoản Ứng viên'}
                  </div>
                </div>

                <div className="p-1.5 sm:p-2 border-b border-slate-100 dark:border-slate-800 space-y-0.5 text-xs sm:text-[13px]">
                  <button
                    type="button"
                    onClick={() => {
                      setView('companies');
                      setAccountMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 text-left cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                    <span className="truncate">Công ty & Gian hàng Pro</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setView('messages');
                      setAccountMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 text-left cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                    <span className="truncate">Tin nhắn trực tiếp HR</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setView('assessments');
                      setAccountMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 text-left cursor-pointer"
                  >
                    <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                    <span className="truncate">Đánh giá & Voice Interview AI</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setView('employer');
                      setAccountMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 text-left cursor-pointer"
                  >
                    <Briefcase className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span className="truncate">Cổng Nhà tuyển dụng (ATS)</span>
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        setView('admin');
                        setAccountMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg text-blue-800 dark:text-blue-300 font-semibold hover:bg-blue-50 dark:hover:bg-blue-950/50 text-left cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-700 dark:text-blue-400 shrink-0" />
                      <span className="truncate">Admin CMS & Thống kê</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setModalMode('onboarding');
                      setAccountMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-slate-800/80 text-left cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                    <span className="truncate">Hồ sơ & Bot Zalo/Telegram</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setV32HubTab(isAdmin ? 'ops' : 'rbac');
                      setAccountMenuOpen(false);
                    }}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-lg text-blue-800 dark:text-blue-300 hover:bg-blue-50/80 dark:hover:bg-blue-950/40 text-left cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    <span className="truncate">Trung tâm V3.2 · RBAC & PayOS</span>
                  </button>
                </div>

                {/* Live Notifications List */}
                <div className="p-2 sm:p-2.5 border-b border-slate-100 dark:border-slate-800 space-y-1.5 max-h-36 sm:max-h-48 overflow-y-auto">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300 px-1">
                    <span className="inline-flex items-center gap-1.5">
                      <Bell className="w-3 h-3 text-blue-700 dark:text-blue-400" />
                      Thông báo ({unreadNotifCount})
                    </span>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 px-1 py-1">Chưa có thông báo mới.</p>
                  ) : (
                    notifications.slice(0, 6).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => markNotificationRead(item)}
                        className={`w-full text-left p-2 rounded-lg text-[11px] transition-colors cursor-pointer ${
                          item.read
                            ? 'bg-white dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                            : 'bg-blue-50/80 dark:bg-blue-950/40 text-slate-900 dark:text-white'
                        }`}
                      >
                        <div className="font-semibold flex items-center justify-between gap-2">
                          <span className="truncate">{item.title}</span>
                          {item.read && <CheckCheck className="w-3 h-3 text-slate-400 shrink-0" />}
                        </div>
                        <p className="text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2">{item.message}</p>
                      </button>
                    ))
                  )}
                </div>

                <div className="p-1.5">
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Đăng xuất tài khoản
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Ultra-Compact Pro Mobile Grid Drawer */}
        {mobileMenuOpen && (
          <div className="viecai-mobile-menu md:hidden bg-white/98 dark:bg-[#0D1424]/98 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-2.5 py-2.5 shadow-xl max-h-[calc(100dvh-96px)] overflow-y-auto">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {[
                { id: 'jobs' as AppView, label: 'Việc làm', Icon: Briefcase },
                { id: 'companies' as AppView, label: 'Công ty Pro', Icon: Building2 },
                { id: 'cv-builder' as AppView, label: 'Tạo CV AI', Icon: FileText },
                { id: 'ecosystem' as AppView, label: 'Bản đồ & Lương', Icon: Compass },
                { id: 'tools' as AppView, label: 'Công cụ AI', Icon: Wrench },
                { id: 'messages' as AppView, label: 'Tin nhắn HR', Icon: MessageSquare },
                { id: 'assessments' as AppView, label: 'Voice & Roleplay AI', Icon: Award },
                { id: 'employer' as AppView, label: 'Nhà tuyển dụng', Icon: Sparkles },
                ...(isAdmin
                  ? [{ id: 'admin' as AppView, label: 'Admin CMS', Icon: ShieldCheck }]
                  : []),
              ].map(({ id, label, Icon }) => {
                const active = view === id;
                const isAdminItem = id === 'admin';
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setView(id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs transition-colors text-left cursor-pointer border ${
                      active
                        ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 font-bold'
                        : isAdminItem
                          ? 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-200/80 dark:border-amber-800/60 text-amber-800 dark:text-amber-300 font-semibold'
                          : 'bg-slate-50/70 dark:bg-slate-900/60 border-slate-200/60 dark:border-slate-800 text-slate-700 dark:text-slate-200 font-medium hover:border-blue-400'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-blue-700 dark:text-blue-400' : isAdminItem ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`} />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Sleek Dual-Persona Secondary Workspace Ribbon (Always 1 sleek row on phones & landscape) */}
      <div className="bg-white/85 dark:bg-[#0B1222]/95 backdrop-blur-sm border-b border-slate-200/80 dark:border-slate-800/80 text-slate-600 dark:text-slate-300">
        <div className="viecai-ribbon-inner max-w-7xl mx-auto px-2.5 sm:px-6 py-1.5 sm:py-2 flex flex-nowrap lg:flex-wrap items-center justify-between gap-2 sm:gap-3 text-[11px] sm:text-xs">
          <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto no-scrollbar min-w-0">
            {/* Dual-Persona Switcher: Job Seeker vs Employer */}
            <div
              role="group"
              aria-label="Chuyển đổi vai trò không gian làm việc"
              className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200/90 dark:border-slate-700/80 rounded-lg shrink-0"
            >
              <button
                type="button"
                onClick={() => {
                  if (view === 'employer') setView('jobs');
                }}
                className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  activePersona === 'candidate'
                    ? 'bg-white dark:bg-blue-600 text-blue-700 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Briefcase className="w-3 h-3" />
                Tìm việc
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingRole('employer');
                  setView('employer');
                }}
                className={`inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  activePersona === 'employer'
                    ? 'bg-[#090E1A] dark:bg-amber-500 text-amber-300 dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                <Building2 className="w-3 h-3" />
                Tuyển dụng
              </button>
            </div>

            <span aria-hidden="true" className="hidden sm:inline text-slate-300 dark:text-slate-700">|</span>

            {activePersona === 'candidate' ? (
              <>
                <button
                  type="button"
                  onClick={() => setView('messages')}
                  className={`whitespace-nowrap transition-colors cursor-pointer ${
                    view === 'messages'
                      ? 'text-blue-700 dark:text-blue-400 font-semibold'
                      : 'hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Tin nhắn HR
                </button>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setToolsSubTab('kanban');
                    setView('tools');
                  }}
                  className={`whitespace-nowrap transition-colors cursor-pointer ${
                    view === 'tools' && toolsSubTab === 'kanban'
                      ? 'text-blue-700 dark:text-blue-400 font-semibold'
                      : 'hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Kanban Ứng tuyển ({candidateApplications.length})
                </button>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setEcosystemSubTab('vault');
                    setView('ecosystem');
                  }}
                  className={`whitespace-nowrap transition-colors cursor-pointer ${
                    view === 'ecosystem' && ecosystemSubTab === 'vault'
                      ? 'text-blue-700 dark:text-blue-400 font-semibold'
                      : 'hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Kho đề Phỏng vấn
                </button>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <button
                  type="button"
                  onClick={() => setView('assessments')}
                  className={`whitespace-nowrap transition-colors cursor-pointer ${
                    view === 'assessments'
                      ? 'text-blue-700 dark:text-blue-400 font-semibold'
                      : 'hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Phỏng vấn Roleplay AI
                </button>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setToolsSubTab('contract');
                    setView('tools');
                  }}
                  className={`whitespace-nowrap transition-colors cursor-pointer ${
                    view === 'tools' && toolsSubTab === 'contract'
                      ? 'text-blue-700 dark:text-blue-400 font-semibold'
                      : 'hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Soi Hợp đồng AI
                </button>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setToolsSubTab('offers');
                    setView('tools');
                  }}
                  className={`whitespace-nowrap transition-colors cursor-pointer ${
                    view === 'tools' && toolsSubTab === 'offers'
                      ? 'text-blue-700 dark:text-blue-400 font-semibold'
                      : 'hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  So sánh Offer
                </button>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setToolsSubTab('radar');
                    setView('tools');
                  }}
                  className={`whitespace-nowrap transition-colors cursor-pointer ${
                    view === 'tools' && toolsSubTab === 'radar'
                      ? 'text-blue-700 dark:text-blue-400 font-semibold'
                      : 'hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Radar Lương P90
                </button>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setToolsSubTab('qr-portfolio');
                    setView('tools');
                  }}
                  className={`whitespace-nowrap transition-colors cursor-pointer ${
                    view === 'tools' && toolsSubTab === 'qr-portfolio'
                      ? 'text-blue-700 dark:text-blue-400 font-semibold'
                      : 'hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Thẻ QR CV
                </button>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setToolsSubTab('incognito');
                    setView('tools');
                  }}
                  className={`whitespace-nowrap transition-colors cursor-pointer ${
                    view === 'tools' && toolsSubTab === 'incognito'
                      ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                      : 'hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Tìm việc Ẩn danh
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEmployerSubSection('applicants');
                    setView('employer');
                  }}
                  className={`whitespace-nowrap transition-colors cursor-pointer ${
                    employerSubSection === 'applicants'
                      ? 'text-blue-700 dark:text-blue-400 font-semibold'
                      : 'hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  ATS & Lọc CV ({employerApplications.length})
                </button>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setEmployerSubSection('post');
                    setView('employer');
                  }}
                  className={`whitespace-nowrap transition-colors cursor-pointer ${
                    employerSubSection === 'post'
                      ? 'text-blue-700 dark:text-blue-400 font-semibold'
                      : 'hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Đăng tin AI & MST
                </button>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setEmployerSubSection('headhunt');
                    setView('employer');
                  }}
                  className={`whitespace-nowrap transition-colors cursor-pointer ${
                    employerSubSection === 'headhunt'
                      ? 'text-blue-700 dark:text-blue-400 font-semibold'
                      : 'hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Headhunt AI
                </button>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <button
                  type="button"
                  onClick={() => {
                    setEmployerSubSection('video-screen');
                    setView('employer');
                  }}
                  className={`whitespace-nowrap transition-colors cursor-pointer ${
                    employerSubSection === 'video-screen'
                      ? 'text-blue-700 dark:text-blue-400 font-semibold'
                      : 'hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Video Screening
                </button>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <button
                  type="button"
                  onClick={() => setView('messages')}
                  className="whitespace-nowrap transition-colors hover:text-slate-950 dark:hover:text-white cursor-pointer"
                >
                  Tin nhắn Ứng viên
                </button>
              </>
            )}

            {isAdmin && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <button
                  type="button"
                  onClick={() => setView('admin')}
                  className={`whitespace-nowrap transition-colors cursor-pointer ${
                    view === 'admin'
                      ? 'text-blue-700 dark:text-blue-400 font-semibold'
                      : 'hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Admin CMS
                </button>
              </>
            )}
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 bg-slate-100/90 dark:bg-slate-800/80 hover:bg-blue-50 dark:hover:bg-slate-700 border border-slate-200/90 dark:border-slate-700 rounded-lg text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              title="Mở thanh lệnh nhanh (Ctrl+K)"
            >
              <Command className="w-3 h-3 text-blue-700 dark:text-blue-400" />
              <span className="hidden sm:inline">Tìm nhanh</span>
              <kbd className="hidden sm:inline font-mono text-[10px] text-slate-400 dark:text-slate-400">Ctrl+K</kbd>
            </button>
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 bg-slate-100/90 dark:bg-slate-800/80 hover:bg-blue-50 dark:hover:bg-slate-700 border border-slate-200/90 dark:border-slate-700 rounded-lg text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
              aria-label="Chuyển chế độ giao diện Sáng / Tối"
            >
              {isDark ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-blue-700" />
              )}
              <span className="hidden sm:inline">{isDark ? 'Sáng' : 'Tối'}</span>
            </button>
            <div className="hidden lg:flex items-center gap-3">
              <PWAInstallButton variant={isDark ? 'dark' : 'light'} />
              {activePersona === 'employer' ? (
                <button
                  type="button"
                  onClick={() => {
                    setEmployerSubSection('post');
                    setView('employer');
                  }}
                  className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 hover:underline font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Đăng tin AI ngay
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => (userProfile ? setModalMode('alerts') : setModalMode('auth'))}
                  className="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  Cảnh báo việc làm
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Real-time Push Toast Banner */}
      {toast && (
        <div className="fixed top-14 sm:top-20 right-3 sm:right-5 z-50 max-w-[calc(100vw-1.5rem)] sm:max-w-sm bg-[#090E1A] text-white border border-blue-500/40 rounded-xl shadow-2xl p-3 sm:p-4 space-y-1">
          <div className="text-xs font-bold text-amber-400">{toast.title}</div>
          <div className="text-xs text-slate-200 leading-relaxed">{toast.body}</div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="viecai-main flex-1 max-w-7xl w-full mx-auto px-2.5 sm:px-6 py-2.5 sm:py-6 lg:py-8">
        {demoCatalog ? (
          <div role="status" className="mb-3 rounded-lg border border-amber-400 bg-amber-50 p-3 text-sm text-amber-950">
            BẢN TRẢI NGHIỆM · Tin, doanh nghiệp, điểm số và KPI minh hoạ, không phải dữ liệu tuyển dụng đã xác thực. Không gửi hồ sơ hoặc đồng bộ dữ liệu mẫu thật.
          </div>
        ) : catalogStatus === 'error' && (view === 'jobs' || view === 'companies') ? (
          <div role="alert" className="mb-3 rounded-lg border border-amber-400 bg-amber-50 p-3 text-sm text-amber-950">
            Không tải được danh mục chính thức. Dữ liệu mẫu không được hiển thị thay thế. <button onClick={loadPublicCatalog} className="underline">Thử lại</button>
          </div>
        ) : catalogStatus === 'loading' && (view === 'jobs' || view === 'companies') ? (
          <div role="status" className="mb-3 text-sm">Đang tải danh mục chính thức…</div>
        ) : null}
        {view === 'jobs' && (
          <JobsPortalView
            demoCatalog={demoCatalog}
            jobs={jobs}
            companies={companies}
            userProfile={userProfile}
            userCVs={userCVs}
            candidateApplications={candidateApplications}
            candidateInterviews={candidateInterviews}
            appliedJobIds={appliedJobIds}
            externalFilterPreset={jobFilterPreset}
            onConsumeFilterPreset={() => setJobFilterPreset(null)}
            onOpenCommandPalette={() => setCommandOpen(true)}
            onRequireAuth={() => setModalMode('auth')}
            onOpenAlerts={() => setModalMode('alerts')}
            onApplyJob={handleApplyJob}
            onStartChat={handleStartChat}
            onInspectCompany={(compId) => {
              setSelectedCompanyId(compId);
              setView('companies');
            }}
            onGoToCVBuilder={() => setView('cv-builder')}
            onPracticeJobInterview={(job) => {
              setInterviewTargetJob(job);
              setView('assessments');
            }}
            onOpenSkillPassport={() => {
              setToolsSubTab('passport');
              setView('tools');
            }}
            onOpenKanban={() => {
              setToolsSubTab('kanban');
              setView('tools');
            }}
            onOpenMapView={() => {
              setEcosystemSubTab('map');
              setView('ecosystem');
            }}
            onToggleAutoMatch={handleToggleCandidateAutoMatch}
            onSaveAssessment={handleSaveAssessment}
            hasMoreServerJobs={hasMoreJobs}
            loadingMoreServerJobs={loadingMoreJobs}
            onLoadMoreServerJobs={handleLoadMoreJobsFromServer}
          />
        )}

        {view === 'ecosystem' && (
          <EcosystemHubView
            userProfile={userProfile}
            jobs={jobs}
            companies={companies}
            reviews={companyReviews}
            interviewVault={interviewVault}
            referrals={referrals}
            initialTab={ecosystemSubTab}
            onRequireAuth={() => setModalMode('auth')}
            onStartChat={handleStartChat}
            onGoToJobs={() => setView('jobs')}
            onOpenJobDetail={(job) => {
              setJobFilterPreset({ selectedJobId: job.id });
              setView('jobs');
            }}
            onSubmitReview={handleSubmitReview}
            onSubmitInterviewVault={handleSubmitInterviewVault}
            onSubmitReferral={handleSubmitReferral}
          />
        )}

        {view === 'companies' && (
          <CompanyBoothsView
            demoCatalog={demoCatalog}
            companies={companies}
            jobs={jobs}
            reviews={companyReviews}
            initialCompanyId={selectedCompanyId}
            onStartChat={handleStartChat}
            onSelectJobPortal={() => setView('jobs')}
            onOpenJobDetail={(job) => {
              setJobFilterPreset({ selectedJobId: job.id });
              setView('jobs');
            }}
            onGoToReviewsHub={() => {
              setEcosystemSubTab('reviews');
              setView('ecosystem');
            }}
          />
        )}

        {view === 'cv-builder' && (
          <CVBuilderView
            userProfile={userProfile}
            savedCVs={userCVs}
            onRequireAuth={() => setModalMode('auth')}
            onSaveCV={handleSaveCV}
            onDeleteCV={handleDeleteCV}
            onSyncProfileFromCV={handleSaveProfile}
            onOpenQRPortfolio={() => {
              setToolsSubTab('qr-portfolio');
              setView('tools');
            }}
          />
        )}

        {view === 'tools' && (
          <CareerToolsView
            companies={companies}
            userProfile={userProfile}
            candidateApplications={candidateApplications}
            interviewSchedules={candidateInterviews}
            userCVs={userCVs}
            assessments={assessments}
            jobs={jobs}
            initialTab={toolsSubTab}
            onRequireAuth={() => setModalMode('auth')}
            onGoToJobs={() => setView('jobs')}
          />
        )}

        {view === 'assessments' && (
          <AssessmentsInterviewView
            userProfile={userProfile}
            assessments={assessments}
            jobs={jobs}
            userCVs={userCVs}
            targetJobForInterview={interviewTargetJob}
            onClearTargetJob={() => setInterviewTargetJob(null)}
            onRequireAuth={() => setModalMode('auth')}
            onSaveAssessment={handleSaveAssessment}
          />
        )}

        {view === 'messages' && (
          <DirectMessagesView
            userProfile={userProfile}
            threads={chatThreads}
            activeThreadId={activeThreadId}
            onSelectThread={(id) => setActiveThreadId(id)}
            onSendMessage={handleSendMessage}
            onRequireAuth={() => setModalMode('auth')}
          />
        )}

        {view === 'employer' && (
          <EmployerPortalView
            userProfile={userProfile}
            isAdmin={isAdmin}
            allPublicJobs={jobs}
            employerJobs={employerJobs}
            employerApplications={employerApplications}
            payments={userPayments}
            talentUnlocks={talentUnlocks}
            interviewSchedules={employerInterviews}
            videoScreenings={videoScreenings}
            initialSection={employerSubSection}
            onSectionChange={setEmployerSubSection}
            onRequireAuth={() => setModalMode('auth')}
            onRequestEmployerApproval={handleRequestEmployerApproval}
            onPostJob={handlePostJob}
            onUpdateApplicationStatus={handleUpdateApplicationStatus}
            onStartChatFromApplication={handleStartChatFromApplication}
            onCheckoutPackage={handleCheckoutPackage}
            onUnlockTalent={handleUnlockTalent}
            onScheduleInterview={handleScheduleInterview}
            onCreateVideoScreening={handleCreateVideoScreening}
            onSubmitTaxVerification={handleSubmitTaxVerification}
            onExtendJobDeadline={handleExtendJobDeadline}
          />
        )}

        {view === 'admin' && (
          <AdminCMSView
            demoCatalog={demoCatalog}
            isFixtureJob={catalogTrust.isFixtureJob}
            isFixtureCompany={catalogTrust.isFixtureCompany}
            isAdmin={isAdmin}
            analytics={analyticsSeries}
            allUsers={adminUsers}
            adminRecords={adminRecords}
            allJobs={adminAllJobs}
            allCompanies={adminAllCompanies}
            allApplications={adminAllApps}
            allPayments={adminAllPayments}
            onResetDemoCatalog={handleResetDemoCatalog}
            onUpdateJobStatus={handleUpdateJobStatus}
            onToggleCompanyVerified={handleToggleCompanyVerified}
            onGrantAdmin={handleGrantAdmin}
            onRevokeAdmin={handleRevokeAdmin}
            onRefundPayment={handleRefundPayment}
            onApproveEmployer={handleApproveEmployer}
            onAssignEmployerPackage={handleAssignEmployerPackage}
            onExtendEmployerGrace={handleExtendEmployerGrace}
            onNotifyEmployerExpired={handleNotifyEmployerExpired}
            onPushExpirySummaryToAdmin={handlePushExpirySummaryToAdmin}
          />
        )}
      </main>

      {/* Quiet Editorial Footer with Release Version */}
      <footer className="bg-white dark:bg-[#090E1A] border-t border-slate-200/80 dark:border-slate-800/80 mt-5 sm:mt-14 pb-14 md:pb-0">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 sm:gap-4 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">
          <div className="space-y-1">
            <div className="font-display text-xs sm:text-sm font-bold text-slate-950 dark:text-white flex flex-wrap items-center gap-1.5 sm:gap-2">
              <img src="/icon.svg" alt="" className="w-4 h-4 sm:w-5 sm:h-5 rounded shrink-0" />
              <span>
                Viec<span className="text-blue-700 dark:text-blue-400">Ai</span>
                <span className="text-amber-600 dark:text-amber-400">.asia</span>
                <span className="hidden sm:inline"> — Nền tảng Tuyển dụng & Việc làm AI Việt Nam</span>
              </span>
              <span
                title={`Phiên bản ${APP_VERSION} · ${APP_RELEASE_LABEL}`}
                className="font-mono tabular-nums text-[10px] sm:text-[11px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800/90 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700"
              >
                {APP_VERSION}
              </span>
            </div>
            <p className="leading-snug">
              <a href="https://viecai.asia" className="font-mono font-semibold text-blue-700 dark:text-blue-400 hover:underline">
                viecai.asia
              </a>{' '}
              · Cập nhật <span className="font-mono tabular-nums">{APP_BUILD_DATE}</span>
              <span className="hidden sm:inline"> · {APP_RELEASE_LABEL}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 sm:gap-5">
            <button type="button" onClick={() => setView('jobs')} className="hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer">
              Việc làm
            </button>
            <button type="button" onClick={() => setView('companies')} className="hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer">
              Công ty Pro
            </button>
            <button
              type="button"
              onClick={() => {
                setEcosystemSubTab('vault');
                setView('ecosystem');
              }}
              className="hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
            >
              Đề Phỏng vấn
            </button>
            <button
              type="button"
              onClick={() => {
                setToolsSubTab('contract');
                setView('tools');
              }}
              className="hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer"
            >
              Soi Hợp đồng
            </button>
            <button type="button" onClick={() => setView('employer')} className="hover:text-blue-700 dark:hover:text-blue-400 cursor-pointer">
              Nhà tuyển dụng
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Native Bottom Tab Bar (crisp portrait + ultra-lean horizontal landscape) */}
      <nav
        aria-label="Điều hướng di động"
        className="viecai-bottom-nav md:hidden fixed bottom-0 inset-x-0 z-30 h-13 bg-white/95 dark:bg-[#090E1A]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-5"
      >
        {(
          [
            { id: 'jobs' as AppView, label: 'Việc làm', icon: Briefcase },
            { id: 'companies' as AppView, label: 'Công ty', icon: Building2 },
            { id: 'cv-builder' as AppView, label: 'CV AI', icon: FileText },
            { id: 'tools' as AppView, label: 'Công cụ', icon: Wrench },
            { id: 'messages' as AppView, label: 'Tin nhắn', icon: MessageSquare },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setView(item.id)}
              className={`min-h-[44px] py-1 flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer ${
                active
                  ? 'text-blue-700 dark:text-blue-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="leading-tight truncate max-w-full px-0.5">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Universal Ctrl+K Global Omni-Search */}
      <CommandPaletteModal
        open={commandOpen}
        jobs={jobs}
        companies={companies}
        onClose={() => setCommandOpen(false)}
        onNavigateView={handleCommandNavigate}
        onApplySmartJobSearch={(preset) => {
          setJobFilterPreset(preset);
          setView('jobs');
        }}
        onInspectCompany={(companyId) => {
          setSelectedCompanyId(companyId);
          setView('companies');
        }}
      />

      {/* Offline Status Toast & 24/7 AI Career Advisor Floating Chatbot */}
      <OfflineIndicator />
      <CareerChatbot profile={userProfile} />

      {/* Auth / Onboarding / Alerts Modal */}
      {modalMode && (
        <AuthOnboardingModal
          mode={modalMode}
          profile={userProfile}
          onClose={() => setModalMode(null)}
          onGoogleSignIn={handleGoogleSignIn}
          onSaveProfile={handleSaveProfile}
          signingIn={signingIn}
          authError={authError}
        />
      )}

      {/* V3.2 RBAC, PayOS Billing, Ecosystem Consent & Admin Monitoring Hub */}
      <V32PlatformHubModal
        open={v32HubTab !== null}
        initialTab={v32HubTab || 'rbac'}
        profile={userProfile}
        isAdmin={isAdmin}
        onClose={() => setV32HubTab(null)}
        onRequireAuth={() => {
          setV32HubTab(null);
          setModalMode('auth');
        }}
        onUpdateProfile={handleSaveProfile}
        onRequestAccountDeletion={handleRequestAccountDeletion}
      />
    </div>
  );
}
