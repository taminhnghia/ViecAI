import type { UserRole } from '../types';

export type V32SubRole =
  | 'guest'
  | 'job_seeker'
  | 'student'
  | 'freelancer'
  | 'executive'
  | 'recruiter'
  | 'employer'
  | 'hr_manager'
  | 'recruitment_agency'
  | 'training_partner'
  | 'university_partner'
  | 'moderator'
  | 'administrator'
  | 'super_administrator';

export type CoreJourney = 'find_job' | 'hire_talent' | 'grow_career';

export type Permission =
  | 'jobs:read'
  | 'jobs:apply'
  | 'jobs:create'
  | 'jobs:moderate'
  | 'cv:manage'
  | 'ai:use'
  | 'ats:manage'
  | 'talent:search'
  | 'company:manage'
  | 'company:verify'
  | 'billing:checkout'
  | 'billing:reconcile'
  | 'admin:users'
  | 'admin:audit'
  | 'admin:config';

export interface RoleDefinition {
  id: V32SubRole;
  labelVi: string;
  baseRole: UserRole;
  journey: CoreJourney;
  description: string;
  aiDailyQuota: number;
  permissions: Permission[];
}

export const ROLE_DEFINITIONS: Record<V32SubRole, RoleDefinition> = {
  guest: {
    id: 'guest',
    labelVi: 'Khách (Guest)',
    baseRole: 'candidate',
    journey: 'find_job',
    description: 'Tìm kiếm, đọc JD, so sánh việc làm và xem thông tin doanh nghiệp miễn phí.',
    aiDailyQuota: 5,
    permissions: ['jobs:read'],
  },
  job_seeker: {
    id: 'job_seeker',
    labelVi: 'Ứng viên tìm việc',
    baseRole: 'candidate',
    journey: 'find_job',
    description: 'Tạo CV chuẩn ATS, ứng tuyển 1 chạm, theo dõi trạng thái và nhận cảnh báo việc mới.',
    aiDailyQuota: 25,
    permissions: ['jobs:read', 'jobs:apply', 'cv:manage', 'ai:use'],
  },
  student: {
    id: 'student',
    labelVi: 'Sinh viên / Thực tập',
    baseRole: 'candidate',
    journey: 'grow_career',
    description: 'Tìm việc thực tập, bán thời gian, học bổng kỹ năng, Skill Passport và phỏng vấn thử AI.',
    aiDailyQuota: 25,
    permissions: ['jobs:read', 'jobs:apply', 'cv:manage', 'ai:use'],
  },
  freelancer: {
    id: 'freelancer',
    labelVi: 'Freelancer / Chuyên gia tự do',
    baseRole: 'candidate',
    journey: 'find_job',
    description: 'Kết nối dự án linh hoạt, remote, portfolio QR cá nhân và công cụ báo giá/đàm phán.',
    aiDailyQuota: 30,
    permissions: ['jobs:read', 'jobs:apply', 'cv:manage', 'ai:use'],
  },
  executive: {
    id: 'executive',
    labelVi: 'Quản lý & Cấp cao (Executive)',
    baseRole: 'candidate',
    journey: 'grow_career',
    description: 'Tiếp cận cơ hội C-Level/Director bảo mật, kiểm tra hợp đồng AI và tư vấn lộ trình sự nghiệp.',
    aiDailyQuota: 60,
    permissions: ['jobs:read', 'jobs:apply', 'cv:manage', 'ai:use'],
  },
  recruiter: {
    id: 'recruiter',
    labelVi: 'Chuyên viên Tuyển dụng (Recruiter)',
    baseRole: 'employer',
    journey: 'hire_talent',
    description: 'Sàng lọc hồ sơ, quản lý phễu ứng viên, đặt lịch phỏng vấn và chấm điểm scorecard.',
    aiDailyQuota: 100,
    permissions: ['jobs:read', 'jobs:create', 'ai:use', 'ats:manage', 'talent:search'],
  },
  employer: {
    id: 'employer',
    labelVi: 'Nhà tuyển dụng (Doanh nghiệp)',
    baseRole: 'employer',
    journey: 'hire_talent',
    description: 'Quản lý gian hàng doanh nghiệp, đăng tin, nâng cấp gói PayOS và tuyển dụng trực tiếp.',
    aiDailyQuota: 150,
    permissions: [
      'jobs:read',
      'jobs:create',
      'ai:use',
      'ats:manage',
      'talent:search',
      'company:manage',
      'billing:checkout',
    ],
  },
  hr_manager: {
    id: 'hr_manager',
    labelVi: 'Trưởng phòng Nhân sự (HR Manager)',
    baseRole: 'employer',
    journey: 'hire_talent',
    description: 'Quản trị toàn diện ATS, báo cáo Time to Hire, thư mời nhận việc và phân quyền HR.',
    aiDailyQuota: 250,
    permissions: [
      'jobs:read',
      'jobs:create',
      'ai:use',
      'ats:manage',
      'talent:search',
      'company:manage',
      'billing:checkout',
    ],
  },
  recruitment_agency: {
    id: 'recruitment_agency',
    labelVi: 'Đơn vị Headhunt / Agency',
    baseRole: 'employer',
    journey: 'hire_talent',
    description: 'Tìm kiếm ứng viên đa khách hàng, quản lý tiến cử Referral và Talent Marketplace.',
    aiDailyQuota: 300,
    permissions: ['jobs:read', 'jobs:create', 'ai:use', 'ats:manage', 'talent:search', 'billing:checkout'],
  },
  training_partner: {
    id: 'training_partner',
    labelVi: 'Đối tác Đào tạo',
    baseRole: 'employer',
    journey: 'grow_career',
    description: 'Phối hợp chương trình nâng cao kỹ năng, chứng chỉ số và định hướng lộ trình 14 ngày.',
    aiDailyQuota: 120,
    permissions: ['jobs:read', 'ai:use', 'company:manage'],
  },
  university_partner: {
    id: 'university_partner',
    labelVi: 'Đối tác Đại học / Cao đẳng',
    baseRole: 'employer',
    journey: 'grow_career',
    description: 'Kết nối Campus Connect, ngày hội việc làm Career Fair và theo dõi đầu ra sinh viên.',
    aiDailyQuota: 120,
    permissions: ['jobs:read', 'jobs:create', 'ai:use', 'company:manage'],
  },
  moderator: {
    id: 'moderator',
    labelVi: 'Kiểm duyệt viên (Moderator)',
    baseRole: 'admin',
    journey: 'hire_talent',
    description: 'Kiểm duyệt tin tuyển dụng, xử lý báo cáo tin đáng ngờ và rà soát đánh giá doanh nghiệp.',
    aiDailyQuota: 500,
    permissions: ['jobs:read', 'jobs:moderate', 'company:verify', 'admin:audit'],
  },
  administrator: {
    id: 'administrator',
    labelVi: 'Quản trị viên (Administrator)',
    baseRole: 'admin',
    journey: 'hire_talent',
    description: 'Điều hành người dùng, xác minh doanh nghiệp, đối soát thanh toán và giám sát chi phí AI.',
    aiDailyQuota: 1000,
    permissions: [
      'jobs:read',
      'jobs:create',
      'jobs:moderate',
      'ats:manage',
      'company:manage',
      'company:verify',
      'billing:reconcile',
      'admin:users',
      'admin:audit',
      'admin:config',
    ],
  },
  super_administrator: {
    id: 'super_administrator',
    labelVi: 'Siêu Quản trị (Super Admin)',
    baseRole: 'admin',
    journey: 'hire_talent',
    description: 'Toàn quyền hệ thống, cấu hình phân quyền RBAC, bảo mật API và chính sách vận hành.',
    aiDailyQuota: 5000,
    permissions: [
      'jobs:read',
      'jobs:create',
      'jobs:apply',
      'jobs:moderate',
      'cv:manage',
      'ai:use',
      'ats:manage',
      'talent:search',
      'company:manage',
      'company:verify',
      'billing:checkout',
      'billing:reconcile',
      'admin:users',
      'admin:audit',
      'admin:config',
    ],
  },
};

export const ALL_V32_ROLES: RoleDefinition[] = Object.values(ROLE_DEFINITIONS);

export function resolveEffectiveSubRole(
  baseRole?: UserRole | null,
  subRole?: V32SubRole | string | null,
  isBootstrappedAdmin = false
): V32SubRole {
  if (isBootstrappedAdmin) return 'super_administrator';
  if (subRole && subRole in ROLE_DEFINITIONS) {
    const def = ROLE_DEFINITIONS[subRole as V32SubRole];
    if (baseRole === 'admin') return def.baseRole === 'admin' ? def.id : 'administrator';
    if (baseRole === 'employer') return def.baseRole === 'employer' ? def.id : 'employer';
    if (baseRole === 'candidate') return def.baseRole === 'candidate' ? def.id : 'job_seeker';
  }
  if (baseRole === 'admin') return 'administrator';
  if (baseRole === 'employer') return 'employer';
  if (baseRole === 'candidate') return 'job_seeker';
  return 'guest';
}

export function hasPermission(subRole: V32SubRole, permission: Permission): boolean {
  const def = ROLE_DEFINITIONS[subRole];
  if (!def) return false;
  return def.permissions.includes(permission);
}

export function getJourneyLabelVi(journey: CoreJourney): string {
  switch (journey) {
    case 'find_job':
      return 'Tôi đang tìm việc';
    case 'hire_talent':
      return 'Tôi đang tuyển dụng';
    case 'grow_career':
      return 'Tôi muốn phát triển nghề nghiệp';
  }
}
