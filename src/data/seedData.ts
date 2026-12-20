import {
  AnalyticsDay,
  Company,
  CompanyReview,
  InterviewVaultEntry,
  Job,
  TalentProfile,
} from '../types';
import {
  REAL_EXTERNAL_COMPANIES,
  REAL_EXTERNAL_JOBS,
  REAL_JOB_SOURCES as BASE_REAL_JOB_SOURCES,
} from './realExternalJobs';
import {
  MORE_REAL_COMPANIES,
  MORE_REAL_JOBS,
} from './moreRealJobsAndCompanies';
import {
  EXECUTIVE_COMPANIES,
  EXECUTIVE_JOBS,
  EXECUTIVE_JOB_OFFICIAL_URLS,
} from './executiveJobsAndCompanies';
import {
  BATCH3_COMPANIES,
  BATCH3_JOBS,
  BATCH3_OFFICIAL_URLS,
} from './nationwideJobsBatch3';
import { OFFICE_PHOTOS, applyUniqueCompanyVisuals } from '../utils/companyVisuals';

export const REAL_JOB_SOURCES: Record<string, { source: string; url: string }> = {
  ...BASE_REAL_JOB_SOURCES,
  ...EXECUTIVE_JOB_OFFICIAL_URLS,
  ...BATCH3_OFFICIAL_URLS,
};

export const GENERATED_IMAGES = OFFICE_PHOTOS;

export const BRAND_IMAGES = {
  appIcon: '/src/assets/images/viecai_app_icon_1797482559778.jpg',
  ogThumbnail: '/src/assets/images/viecai_og_thumbnail_1797482563681.jpg',
};

export const AVATAR_IMAGES = {
  linhFe: '/src/assets/images/avatar_linh_fe_1797482561438.jpg',
  minhPm: '/src/assets/images/avatar_minh_pm_1797482561449.jpg',
  thaoHr: '/src/assets/images/avatar_thao_hr_1797482560419.jpg',
  khoaAi: '/src/assets/images/avatar_khoa_ai_1797482565478.jpg',
};

export const JOB_CATEGORIES = [
  'Tất cả ngành nghề',
  'Công nghệ thông tin',
  'Trí tuệ nhân tạo & Dữ liệu',
  'Thiết kế Sản phẩm (UI/UX)',
  'Tài chính & Fintech',
  'Marketing & Tăng trưởng',
  'Kinh doanh & B2B Sales',
  'Quản trị Sản phẩm',
];

export const VIETNAM_LOCATIONS = [
  'Tất cả địa điểm',
  'TP. Hồ Chí Minh',
  'Hà Nội',
  'Đà Nẵng',
  'Hải Phòng',
  'Bình Dương',
  'Đồng Nai',
  'Bắc Ninh',
  'Cần Thơ',
  'Quảng Ninh',
  'Bà Rịa - Vũng Tàu',
  'Thái Nguyên',
  'Thanh Hóa',
  'Nghệ An',
  'Khánh Hòa',
  'Bình Định',
  'Hưng Yên',
  'Hải Dương',
  'Quảng Ngãi',
  'Long An',
  'Vĩnh Phúc',
  'Bắc Giang',
  'Hà Nam',
  'Quảng Nam',
  'Remote toàn quốc',
];

export const JOB_LEVELS = [
  'Tất cả cấp bậc',
  'Fresher',
  'Junior',
  'Middle',
  'Senior',
  'Trưởng nhóm / Lead',
  'Lead / Manager',
  'Trưởng phòng / Head',
  'Giám đốc / Director',
  'C-Level / Tổng Giám đốc',
];

export const CITY_ORIGINS: Record<
  'TP. Hồ Chí Minh' | 'Hà Nội' | 'Đà Nẵng',
  { center: [number, number]; zoom: number; districts: { name: string; lat: number; lng: number }[] }
> = {
  'TP. Hồ Chí Minh': {
    center: [10.7769, 106.7009],
    zoom: 12,
    districts: [
      { name: 'Quận Bình Thạnh (Ngã tư Hàng Xanh)', lat: 10.8012, lng: 106.7115 },
      { name: 'Quận 3 (Võ Văn Tần)', lat: 10.7766, lng: 106.6889 },
      { name: 'TP. Thủ Đức (Thảo Điền)', lat: 10.8045, lng: 106.7364 },
      { name: 'Quận Tân Bình (Sân bay Tân Sơn Nhất)', lat: 10.8142, lng: 106.6637 },
      { name: 'Quận 7 (Phú Mỹ Hưng)', lat: 10.7294, lng: 106.7196 },
    ],
  },
  'Hà Nội': {
    center: [21.0285, 105.8142],
    zoom: 12,
    districts: [
      { name: 'Quận Cầu Giấy (Duy Tân)', lat: 21.0315, lng: 105.7832 },
      { name: 'Quận Đống Đa (Thái Hà)', lat: 21.0124, lng: 105.8226 },
      { name: 'Quận Ba Đình (Liễu Giai)', lat: 21.0338, lng: 105.8142 },
      { name: 'Quận Thanh Xuân (Royal City)', lat: 21.0031, lng: 105.8154 },
      { name: 'Quận Tây Hồ (Xuân Diệu)', lat: 21.0645, lng: 105.8256 },
    ],
  },
  'Đà Nẵng': {
    center: [16.0544, 108.2022],
    zoom: 13,
    districts: [
      { name: 'Quận Hải Châu (Cầu Rồng)', lat: 16.0611, lng: 108.2275 },
      { name: 'Quận Sơn Trà (Mỹ Khê)', lat: 16.0678, lng: 108.2448 },
      { name: 'Quận Thanh Khê (Nguyễn Văn Linh)', lat: 16.0604, lng: 108.1986 },
      { name: 'Quận Ngũ Hành Sơn', lat: 16.0268, lng: 108.2484 },
    ],
  },
};

const BASE_SEED_COMPANIES: Company[] = [
  {
    id: 'comp_saigon_cloud',
    ownerId: 'seed_employer_saigoncloud',
    name: 'SaigonCloud Technologies',
    industry: 'Công nghệ thông tin · Điện toán đám mây',
    size: '1.200+ nhân sự',
    location: 'TP. Hồ Chí Minh · Quận 1 & Thủ Đức',
    website: 'https://saigoncloud.vn',
    description:
      'Tập đoàn hạ tầng số và nền tảng AI doanh nghiệp hàng đầu Việt Nam, vận hành hệ thống dữ liệu cho hơn 450 ngân hàng và chuỗi bán lẻ khu vực Đông Nam Á.',
    culture:
      'Văn hóa kỹ thuật cởi mở, đánh giá theo kết quả thực tế, tài trợ 100% chứng chỉ quốc tế AWS/GCP và lịch làm việc Hybrid linh hoạt 2 ngày/tuần tại nhà.',
    videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    coverImage: GENERATED_IMAGES.techCampus,
    galleryImages: [
      GENERATED_IMAGES.techCampus,
      GENERATED_IMAGES.hero,
      GENERATED_IMAGES.digitalStudio,
    ],
    benefits: [
      'Lương tháng 13 + thưởng hiệu suất lên tới 3 tháng lương',
      'Bảo hiểm sức khỏe cao cấp PVI cho nhân viên và người thân',
      'Cấp MacBook Pro M4 và ngân sách đào tạo 25 triệu/năm',
      'Làm việc Hybrid 3 ngày văn phòng, 2 ngày từ xa',
      'Phòng gym, khu nghỉ trưa và cà phê đặc sản miễn phí tại campus',
    ],
    rating: 4.8,
    verified: true,
    taxCode: '0314892015',
    businessLicense: 'GPKD-HCM-2019-88412',
    taxVerified: true,
    hrContactName: 'Nguyễn Phương Thảo',
    hrContactRole: 'Giám đốc Tuyển dụng & Nhân tài',
    hrContactAvatar: AVATAR_IMAGES.thaoHr,
    openJobsCount: 4,
  },
  {
    id: 'comp_vietpay_fintech',
    ownerId: 'seed_employer_vietpay',
    name: 'VietPay Digital Finance',
    industry: 'Tài chính & Fintech · Thanh toán số',
    size: '850+ nhân sự',
    location: 'Hà Nội · Cầu Giấy & TP. Hồ Chí Minh',
    website: 'https://vietpay.vn',
    description:
      'Nền tảng siêu ứng dụng tài chính và cổng thanh toán QR thế hệ mới phục vụ hơn 18 triệu người dùng Việt Nam với công nghệ chống gian lận thời gian thực.',
    culture:
      'Đề cao tốc độ triển khai sản phẩm, dữ liệu minh bạch và quyền tự chủ cao cho từng đội ngũ kỹ sư, chuyên gia sản phẩm và phân tích rủi ro.',
    videoUrl: 'https://www.youtube.com/embed/ScMzIvxBSi4',
    coverImage: GENERATED_IMAGES.fintechHq,
    galleryImages: [
      GENERATED_IMAGES.fintechHq,
      GENERATED_IMAGES.commerceHub,
      GENERATED_IMAGES.hero,
    ],
    benefits: [
      'Gói ESOP cổ phiếu thưởng cho cấp bậc Senior trở lên',
      'Xét tăng lương định kỳ 2 lần/năm theo năng lực',
      'Khám sức khỏe định kỳ tại bệnh viện quốc tế Vinmec',
      '18 ngày phép năm có lương + nghỉ sinh nhật nguyên ngày',
    ],
    rating: 4.7,
    verified: true,
    taxCode: '0109283746',
    businessLicense: 'GPKD-HN-2020-55109',
    taxVerified: true,
    hrContactName: 'Trần Hoàng Minh',
    hrContactRole: 'Head of Talent Acquisition',
    hrContactAvatar: AVATAR_IMAGES.minhPm,
    openJobsCount: 3,
  },
  {
    id: 'comp_novacraft_studio',
    ownerId: 'seed_employer_novacraft',
    name: 'NovaCraft Product Studio',
    industry: 'Thiết kế Sản phẩm & Phần mềm SaaS',
    size: '280+ nhân sự',
    location: 'Đà Nẵng & TP. Hồ Chí Minh',
    website: 'https://novacraft.studio',
    description:
      'Studio thiết kế và phát triển sản phẩm số chuyên xây dựng ứng dụng SaaS B2B, hệ thống thương mại và trải nghiệm di động cho thị trường Việt Nam, Nhật Bản và Châu Âu.',
    culture:
      'Không gian sáng tạo giàu cảm hứng, quy trình Product Discovery bài bản, tôn trọng sự cân bằng công việc - cuộc sống và học hỏi trực tiếp từ các chuyên gia đầu ngành.',
    videoUrl: 'https://www.youtube.com/embed/aqz-KE-bpKQ',
    coverImage: GENERATED_IMAGES.digitalStudio,
    galleryImages: [
      GENERATED_IMAGES.digitalStudio,
      GENERATED_IMAGES.techCampus,
      GENERATED_IMAGES.commerceHub,
    ],
    benefits: [
      'Thưởng dự án theo quý minh bạch theo KPI',
      'Chế độ Remote toàn phần 4 tuần/năm (Work from Anywhere)',
      'Trợ cấp ăn trưa, gửi xe và gói học ngoại ngữ miễn phí',
      'Team building nghỉ dưỡng 5 sao mỗi năm 2 lần',
    ],
    rating: 4.9,
    verified: true,
    taxCode: '0402198341',
    businessLicense: 'GPKD-DN-2021-33910',
    taxVerified: true,
    hrContactName: 'Lê Ngọc Linh',
    hrContactRole: 'People & Culture Lead',
    hrContactAvatar: AVATAR_IMAGES.linhFe,
    openJobsCount: 3,
  },
  {
    id: 'comp_khangviet_commerce',
    ownerId: 'seed_employer_khangviet',
    name: 'KhangViet AI Commerce',
    industry: 'Thương mại điện tử & Trí tuệ nhân tạo',
    size: '620+ nhân sự',
    location: 'TP. Hồ Chí Minh · Quận 7',
    website: 'https://khangviet.com.vn',
    description:
      'Hệ sinh thái thương mại điện tử đa kênh ứng dụng AI tối ưu chuỗi cung ứng, cá nhân hóa gợi ý sản phẩm và tự động hóa chăm sóc khách hàng trên toàn quốc.',
    culture:
      'Trẻ trung, quyết liệt, lấy khách hàng làm trung tâm và luôn khuyến khích thử nghiệm các mô hình AI, tăng trưởng số đột phá.',
    videoUrl: 'https://www.youtube.com/embed/YE7VzlLtp-4',
    coverImage: GENERATED_IMAGES.commerceHub,
    galleryImages: [
      GENERATED_IMAGES.commerceHub,
      GENERATED_IMAGES.hero,
      GENERATED_IMAGES.fintechHq,
    ],
    benefits: [
      'Thu nhập cạnh tranh top 10% thị trường + hoa hồng tăng trưởng',
      'Không gian làm việc hạng A view sông Sài Gòn',
      'Hỗ trợ chi phí gửi trẻ và chế độ thai sản ưu việt',
      'Lộ trình thăng tiến quản lý rõ ràng mỗi 6 tháng',
    ],
    rating: 4.6,
    verified: true,
    taxCode: '0316549082',
    businessLicense: 'GPKD-HCM-2022-77218',
    taxVerified: true,
    hrContactName: 'Phạm Đăng Khoa',
    hrContactRole: 'VP Engineering & Recruiting',
    hrContactAvatar: AVATAR_IMAGES.khoaAi,
    openJobsCount: 2,
  },
  ...REAL_EXTERNAL_COMPANIES,
  ...MORE_REAL_COMPANIES,
  ...EXECUTIVE_COMPANIES,
  ...BATCH3_COMPANIES,
];

export const SEED_JOBS: Job[] = [
  {
    id: 'job_senior_fe_react',
    employerId: 'seed_employer_saigoncloud',
    companyId: 'comp_saigon_cloud',
    companyName: 'SaigonCloud Technologies',
    title: 'Senior Frontend Engineer (React / TypeScript)',
    category: 'Công nghệ thông tin',
    location: 'TP. Hồ Chí Minh',
    district: 'Quận 1 · Tôn Đức Thắng',
    lat: 10.7802,
    lng: 106.7058,
    referralBonusVnd: 10000000,
    workMode: 'hybrid',
    level: 'Senior',
    salaryMin: 40,
    salaryMax: 65,
    salaryLabel: '40 - 65 triệu VNĐ',
    description:
      'Tham gia kiến trúc và phát triển nền tảng quản trị đám mây thế hệ mới phục vụ hàng trăm doanh nghiệp lớn. Tối ưu hiệu năng hiển thị bảng dữ liệu lớn, xây dựng Design System dùng chung và cố vấn cho đội ngũ kỹ sư trẻ.',
    requirements: [
      'Tối thiểu 4 năm kinh nghiệm với React, TypeScript và kiến trúc SPA/SSR hiện đại',
      'Thành thạo tối ưu Web Vitals, quản lý trạng thái phức tạp và kiểm thử tự động',
      'Có kinh nghiệm xây dựng hệ thống Design System hoặc giao diện dữ liệu thời gian thực',
      'Tư duy sản phẩm sắc bén, đọc hiểu tài liệu tiếng Anh thành thạo',
    ],
    benefits: [
      'Lương 40 - 65 triệu Gross + thưởng năm lên tới 16 tháng lương',
      'Hybrid 2 ngày/tuần, cấp MacBook Pro M4',
      'Bảo hiểm PVI cao cấp cho cả gia đình',
    ],
    skills: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'GraphQL', 'Performance'],
    status: 'active',
    isUrgent: true,
    isFeatured: true,
    applicantsCount: 34,
    viewsCount: 1280,
    deadline: '30/01/2027',
    responseRatePct: 96,
    avgResponseHours: 8,
    postedDaysAgo: 2,
    marketSalaryDeltaPct: 16,
    taxVerifiedCompany: true,
  },
  {
    id: 'job_ai_engineer_llm',
    employerId: 'seed_employer_khangviet',
    companyId: 'comp_khangviet_commerce',
    companyName: 'KhangViet AI Commerce',
    title: 'AI / Machine Learning Engineer (LLM & Recommendation)',
    category: 'Trí tuệ nhân tạo & Dữ liệu',
    location: 'TP. Hồ Chí Minh',
    district: 'Quận 7 · Tân Phú',
    lat: 10.7318,
    lng: 106.7219,
    referralBonusVnd: 15000000,
    workMode: 'hybrid',
    level: 'Senior',
    salaryMin: 50,
    salaryMax: 85,
    salaryLabel: '50 - 85 triệu VNĐ',
    description:
      'Thiết kế và triển khai hệ thống gợi ý sản phẩm theo thời gian thực cùng trợ lý mua sắm ứng dụng mô hình ngôn ngữ lớn (LLM/RAG) xử lý hàng triệu truy vấn mỗi ngày tại thị trường Việt Nam.',
    requirements: [
      'Thành thạo Python, PyTorch, hệ sinh thái RAG/Vector DB và triển khai mô hình production',
      'Kinh nghiệm tối ưu độ trễ inference và đánh giá chất lượng mô hình AI tiếng Việt',
      'Hiểu sâu về MLOps, Docker, Kubernetes trên GCP hoặc AWS',
    ],
    benefits: [
      'Gói thu nhập 50 - 85 triệu + ESOP hấp dẫn',
      'Hạ tầng GPU riêng cho nghiên cứu và thử nghiệm',
      'Ngân sách tham dự hội nghị AI quốc tế',
    ],
    skills: ['Python', 'PyTorch', 'LLM', 'RAG', 'MLOps', 'SQL'],
    status: 'active',
    isUrgent: true,
    isFeatured: true,
    applicantsCount: 27,
    viewsCount: 1540,
    deadline: '25/01/2027',
    responseRatePct: 92,
    avgResponseHours: 14,
    postedDaysAgo: 4,
    marketSalaryDeltaPct: 22,
    taxVerifiedCompany: true,
  },
  {
    id: 'job_fintech_backend_go',
    employerId: 'seed_employer_vietpay',
    companyId: 'comp_vietpay_fintech',
    companyName: 'VietPay Digital Finance',
    title: 'Backend Engineer (Golang / Core Payment)',
    category: 'Tài chính & Fintech',
    location: 'Hà Nội',
    district: 'Cầu Giấy · Tòa nhà Keangnam',
    lat: 21.0169,
    lng: 105.7839,
    referralBonusVnd: 8000000,
    workMode: 'onsite',
    level: 'Middle',
    salaryMin: 32,
    salaryMax: 52,
    salaryLabel: '32 - 52 triệu VNĐ',
    description:
      'Xây dựng và mở rộng hệ thống xử lý thanh toán VietQR, chuyển tiền liên ngân hàng với độ sẵn sàng 99.99% và bảo mật chuẩn PCI-DSS.',
    requirements: [
      'Từ 3 năm kinh nghiệm phát triển Microservices bằng Golang hoặc Java',
      'Kinh nghiệm thực tế với PostgreSQL, Redis, Kafka và xử lý giao dịch phân tán',
      'Hiểu rõ nguyên tắc an toàn thông tin và tối ưu độ trễ API tài chính',
    ],
    benefits: [
      'Thu nhập 32 - 52 triệu + thưởng hiệu suất 2 lần/năm',
      'Gói bảo hiểm sức khỏe quốc tế & khám bệnh định kỳ',
      'Lộ trình phát triển lên Tech Lead rõ ràng',
    ],
    skills: ['Golang', 'Microservices', 'Kafka', 'PostgreSQL', 'Redis', 'Docker'],
    status: 'active',
    isUrgent: false,
    isFeatured: true,
    applicantsCount: 41,
    viewsCount: 980,
    deadline: '15/02/2027',
    responseRatePct: 89,
    avgResponseHours: 18,
    postedDaysAgo: 5,
    marketSalaryDeltaPct: 9,
    taxVerifiedCompany: true,
  },
  {
    id: 'job_product_designer_lead',
    employerId: 'seed_employer_novacraft',
    companyId: 'comp_novacraft_studio',
    companyName: 'NovaCraft Product Studio',
    title: 'Senior Product Designer (UI/UX & Design System)',
    category: 'Thiết kế Sản phẩm (UI/UX)',
    location: 'Đà Nẵng',
    district: 'Hải Châu · Bạch Đằng',
    lat: 16.0685,
    lng: 108.2244,
    referralBonusVnd: 7000000,
    workMode: 'remote',
    level: 'Senior',
    salaryMin: 30,
    salaryMax: 48,
    salaryLabel: '30 - 48 triệu VNĐ',
    description:
      'Dẫn dắt trải nghiệm người dùng cho các sản phẩm SaaS B2B và ứng dụng di động đa nền tảng. Thực hiện nghiên cứu người dùng, xây dựng nguyên mẫu tương tác và vận hành hệ thống Figma Design System.',
    requirements: [
      'Portfolio ấn tượng với ít nhất 3 sản phẩm thực tế đã ra mắt thị trường',
      'Thành thạo Figma Auto-Layout, Variables, Prototyping và tư duy hệ thống',
      'Khả năng giao tiếp tốt với PM và Frontend Engineer để đảm bảo độ chính xác thiết kế',
    ],
    benefits: [
      'Làm việc Remote linh hoạt trên toàn quốc',
      'Lương 30 - 48 triệu + thưởng dự án hàng quý',
      'Tài trợ phần mềm thiết kế bản quyền và khóa học quốc tế',
    ],
    skills: ['Figma', 'UI/UX', 'Design System', 'User Research', 'Prototyping'],
    status: 'active',
    isUrgent: true,
    isFeatured: true,
    applicantsCount: 29,
    viewsCount: 1120,
    deadline: '10/02/2027',
    responseRatePct: 97,
    avgResponseHours: 6,
    postedDaysAgo: 1,
    marketSalaryDeltaPct: 12,
    taxVerifiedCompany: true,
  },
  {
    id: 'job_growth_marketing_mgr',
    employerId: 'seed_employer_vietpay',
    companyId: 'comp_vietpay_fintech',
    companyName: 'VietPay Digital Finance',
    title: 'Growth Marketing Manager (Performance & CRM)',
    category: 'Marketing & Tăng trưởng',
    location: 'TP. Hồ Chí Minh',
    district: 'Quận 3 · Nguyễn Thị Minh Khai',
    lat: 10.7788,
    lng: 106.6915,
    referralBonusVnd: 12000000,
    workMode: 'hybrid',
    level: 'Lead / Manager',
    salaryMin: 38,
    salaryMax: 58,
    salaryLabel: '38 - 58 triệu VNĐ',
    description:
      'Lập kế hoạch tăng trưởng người dùng mới và tối ưu tỷ lệ giữ chân (Retention) cho siêu ứng dụng tài chính qua các kênh Performance, Referral và Automation CRM.',
    requirements: [
      'Tối thiểu 4 năm kinh nghiệm Growth Marketing trong lĩnh vực Fintech, E-commerce hoặc App tiêu dùng',
      'Thành thạo phân tích phễu chuyển đổi (GA4, AppsFlyer, SQL cơ bản, Cohort Analysis)',
      'Kinh nghiệm quản lý ngân sách quảng cáo lớn và đội ngũ 4-6 chuyên viên',
    ],
    benefits: [
      'Lương cứng 38 - 58 triệu + thưởng KPI tăng trưởng theo quý',
      'Môi trường dữ liệu minh bạch, ngân sách thử nghiệm lớn',
      '18 ngày phép năm và bảo hiểm sức khỏe toàn diện',
    ],
    skills: ['Growth Marketing', 'Performance Ads', 'CRM', 'GA4', 'AppsFlyer', 'A/B Testing'],
    status: 'active',
    isUrgent: false,
    isFeatured: false,
    applicantsCount: 19,
    viewsCount: 760,
    deadline: '28/02/2027',
    responseRatePct: 86,
    avgResponseHours: 22,
    postedDaysAgo: 7,
    marketSalaryDeltaPct: 11,
    taxVerifiedCompany: true,
  },
  {
    id: 'job_product_manager_b2b',
    employerId: 'seed_employer_saigoncloud',
    companyId: 'comp_saigon_cloud',
    companyName: 'SaigonCloud Technologies',
    title: 'Product Manager (Enterprise SaaS & AI Platform)',
    category: 'Quản trị Sản phẩm',
    location: 'Hà Nội',
    district: 'Ba Đình · Lotte Center',
    lat: 21.0319,
    lng: 105.8126,
    referralBonusVnd: 12000000,
    workMode: 'hybrid',
    level: 'Senior',
    salaryMin: 42,
    salaryMax: 68,
    salaryLabel: '42 - 68 triệu VNĐ',
    description:
      'Xây dựng lộ trình sản phẩm (Product Roadmap), làm việc trực tiếp với khách hàng doanh nghiệp lớn để biến bài toán vận hành thành các tính năng AI mang lại doanh thu định kỳ cao.',
    requirements: [
      'Tối thiểu 3 năm kinh nghiệm ở vị trí Product Manager sản phẩm B2B SaaS hoặc nền tảng công nghệ',
      'Kỹ năng phân tích dữ liệu, viết PRD sắc nét và điều phối đa phòng ban Engineering/Design/Sales',
      'Giao tiếp tiếng Anh tự tin với đối tác khu vực',
    ],
    benefits: [
      'Thu nhập 42 - 68 triệu + thưởng doanh thu sản phẩm',
      'Hybrid 2 ngày/tuần, bảo hiểm gia đình hạng cao nhất',
    ],
    skills: ['Product Strategy', 'B2B SaaS', 'Agile', 'Data Analytics', 'SQL', 'Stakeholder Management'],
    status: 'active',
    isUrgent: false,
    isFeatured: true,
    applicantsCount: 22,
    viewsCount: 890,
    deadline: '20/02/2027',
    responseRatePct: 95,
    avgResponseHours: 10,
    postedDaysAgo: 3,
    marketSalaryDeltaPct: 18,
    taxVerifiedCompany: true,
  },
  {
    id: 'job_data_analyst_junior',
    employerId: 'seed_employer_khangviet',
    companyId: 'comp_khangviet_commerce',
    companyName: 'KhangViet AI Commerce',
    title: 'Business & Data Analyst (SQL / PowerBI / Python)',
    category: 'Trí tuệ nhân tạo & Dữ liệu',
    location: 'TP. Hồ Chí Minh',
    district: 'TP. Thủ Đức · Khu Công Nghệ Cao',
    lat: 10.8411,
    lng: 106.7909,
    referralBonusVnd: 5000000,
    workMode: 'onsite',
    level: 'Junior',
    salaryMin: 18,
    salaryMax: 28,
    salaryLabel: '18 - 28 triệu VNĐ',
    description:
      'Xây dựng hệ thống báo cáo kinh doanh tự động, phân tích hành vi mua sắm đa kênh và phối hợp cùng đội ngũ thương mại tối ưu tồn kho, chiến dịch khuyến mãi.',
    requirements: [
      '1-2 năm kinh nghiệm phân tích dữ liệu với SQL, PowerBI hoặc Looker Studio',
      'Biết Python (Pandas) để xử lý dữ liệu là lợi thế lớn',
      'Tư duy logic tốt, trình bày insight rõ ràng cho ban điều hành',
    ],
    benefits: [
      'Lương 18 - 28 triệu + thưởng tháng 13 và thưởng KPI',
      'Được kèm cặp trực tiếp bởi Head of Data',
    ],
    skills: ['SQL', 'PowerBI', 'Python', 'Excel', 'Data Visualization'],
    status: 'active',
    isUrgent: true,
    isFeatured: false,
    applicantsCount: 53,
    viewsCount: 1410,
    deadline: '18/02/2027',
    responseRatePct: 82,
    avgResponseHours: 28,
    postedDaysAgo: 9,
    marketSalaryDeltaPct: 5,
    taxVerifiedCompany: true,
  },
  {
    id: 'job_b2b_enterprise_sales',
    employerId: 'seed_employer_novacraft',
    companyId: 'comp_novacraft_studio',
    companyName: 'NovaCraft Product Studio',
    title: 'B2B Enterprise Account Executive (Chuyển đổi số)',
    category: 'Kinh doanh & B2B Sales',
    location: 'Đà Nẵng',
    district: 'Sơn Trà · An Hải Bắc',
    lat: 16.0702,
    lng: 108.2341,
    referralBonusVnd: 6000000,
    workMode: 'remote',
    level: 'Middle',
    salaryMin: 25,
    salaryMax: 55,
    salaryLabel: '25 - 55 triệu VNĐ (Lương cứng + Hoa hồng)',
    description:
      'Phát triển tệp khách hàng doanh nghiệp vừa và lớn có nhu cầu xây dựng phần mềm quản trị và ứng dụng di động. Tư vấn giải pháp cùng đội ngũ Solution Architect và chốt hợp đồng giá trị cao.',
    requirements: [
      'Tối thiểu 2 năm kinh nghiệm bán hàng B2B giải pháp công nghệ, SaaS hoặc dịch vụ phần mềm',
      'Kỹ năng thuyết trình, đàm phán và xây dựng quan hệ cấp quản lý (C-level)',
      'Chủ động, chịu được áp lực doanh số và có tinh thần cầu tiến',
    ],
    benefits: [
      'Lương cứng 25 triệu + hoa hồng không giới hạn (thu nhập trung bình 45-60 triệu)',
      'Chủ động thời gian, hỗ trợ chi phí tiếp khách và công tác',
    ],
    skills: ['B2B Sales', 'Consultative Selling', 'CRM', 'Negotiation', 'SaaS'],
    status: 'active',
    isUrgent: false,
    isFeatured: false,
    applicantsCount: 16,
    viewsCount: 640,
    deadline: '05/03/2027',
    responseRatePct: 91,
    avgResponseHours: 16,
    postedDaysAgo: 6,
    marketSalaryDeltaPct: 14,
    taxVerifiedCompany: true,
  },
  ...REAL_EXTERNAL_JOBS,
  ...MORE_REAL_JOBS,
  ...EXECUTIVE_JOBS,
  ...BATCH3_JOBS,
];

const ACTIVE_JOB_COUNT_BY_COMPANY = SEED_JOBS.reduce<Record<string, number>>((acc, job) => {
  if (job.status === 'active') {
    acc[job.companyId] = (acc[job.companyId] || 0) + 1;
  }
  return acc;
}, {});

export const SEED_COMPANIES: Company[] = applyUniqueCompanyVisuals(
  BASE_SEED_COMPANIES.map((company) => ({
    ...company,
    openJobsCount: ACTIVE_JOB_COUNT_BY_COMPANY[company.id] || 0,
  }))
);

export const TALENT_POOL_PROFILES: TalentProfile[] = [
  {
    id: 'talent_linh_fe',
    fullName: 'Trần Khánh Linh',
    maskedName: 'Trần K*** L***',
    avatar: AVATAR_IMAGES.linhFe,
    roleTitle: 'Senior Frontend Engineer (React · Next.js · Design System)',
    location: 'TP. Hồ Chí Minh',
    experienceYears: 5,
    expectedSalary: '48 - 60 triệu VNĐ',
    skills: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'GraphQL', 'Core Web Vitals'],
    summary:
      '5 năm kiến trúc giao diện cho nền tảng ngân hàng số 3 triệu người dùng, xây dựng Design System đa thương hiệu và rút ngắn 40% thời gian phát hành tính năng.',
    email: 'khanhlinh.fe@viecai.asia',
    phone: '0909 412 886',
    availability: 'Sẵn sàng nhận việc sau 2 tuần',
    verifiedScore: 94,
  },
  {
    id: 'talent_khoa_ai',
    fullName: 'Phạm Đăng Khoa',
    maskedName: 'Phạm Đ*** K***',
    avatar: AVATAR_IMAGES.khoaAi,
    roleTitle: 'Lead AI / Machine Learning Engineer (LLM & RAG)',
    location: 'TP. Hồ Chí Minh',
    experienceYears: 6,
    expectedSalary: '65 - 85 triệu VNĐ',
    skills: ['Python', 'PyTorch', 'LLM', 'RAG', 'Kubernetes', 'MLOps', 'Vector DB'],
    summary:
      'Chuyên gia triển khai hệ thống gợi ý và trợ lý LLM tiếng Việt độ trễ dưới 280ms; từng dẫn dắt nhóm 6 kỹ sư AI tối ưu doanh thu bán lẻ thêm 19%.',
    email: 'dangkhoa.ai@viecai.asia',
    phone: '0918 732 509',
    availability: 'Đang mở cơ hội phù hợp',
    verifiedScore: 96,
  },
  {
    id: 'talent_minh_pm',
    fullName: 'Nguyễn Hoàng Minh',
    maskedName: 'Nguyễn H*** M***',
    avatar: AVATAR_IMAGES.minhPm,
    roleTitle: 'Senior Product Manager (Fintech & B2B SaaS)',
    location: 'Hà Nội',
    experienceYears: 5,
    expectedSalary: '50 - 65 triệu VNĐ',
    skills: ['Product Strategy', 'B2B SaaS', 'SQL', 'A/B Testing', 'Agile', 'Fintech'],
    summary:
      'Quản trị sản phẩm ví điện tử và cổng thanh toán QR, tăng tỷ lệ kích hoạt tài khoản 31% trong 2 quý liên tiếp. Tiếng Anh IELTS 7.5.',
    email: 'hoangminh.pm@viecai.asia',
    phone: '0983 611 204',
    availability: 'Có thể phỏng vấn ngay',
    verifiedScore: 91,
  },
  {
    id: 'talent_thao_hr',
    fullName: 'Lê Phương Thảo',
    maskedName: 'Lê P*** T***',
    avatar: AVATAR_IMAGES.thaoHr,
    roleTitle: 'Growth Marketing & Employer Branding Lead',
    location: 'Đà Nẵng',
    experienceYears: 4,
    expectedSalary: '35 - 48 triệu VNĐ',
    skills: ['Growth Marketing', 'CRM', 'GA4', 'Performance Ads', 'Retention', 'AppsFlyer'],
    summary:
      'Quản lý ngân sách tăng trưởng 1,2 tỷ/quý cho ứng dụng tiêu dùng và thương mại điện tử; giảm 28% chi phí thu hút người dùng mới (CAC).',
    email: 'phuongthao.growth@viecai.asia',
    phone: '0935 289 771',
    availability: 'Sẵn sàng làm Hybrid / Remote',
    verifiedScore: 89,
  },
];

export const VIETNAM_SALARY_SURVEY = [
  { role: 'Frontend / React', junior: 17, middle: 31, senior: 52, lead: 74 },
  { role: 'Backend / Go & Java', junior: 18, middle: 34, senior: 56, lead: 80 },
  { role: 'AI / Data / LLM', junior: 22, middle: 40, senior: 68, lead: 98 },
  { role: 'Product Manager', junior: 19, middle: 36, senior: 58, lead: 85 },
  { role: 'UI/UX Designer', junior: 15, middle: 27, senior: 44, lead: 62 },
  { role: 'Growth Marketing', junior: 14, middle: 26, senior: 45, lead: 66 },
];

export const INITIAL_COMPANY_REVIEWS: CompanyReview[] = [
  {
    id: 'rev_seed_1',
    companyId: 'comp_saigon_cloud',
    companyName: 'SaigonCloud Technologies',
    authorId: 'seed_reviewer_1',
    roleTitle: 'Senior Frontend Engineer',
    tenure: '2 năm kinh nghiệm tại công ty',
    rating: 4.9,
    salaryRating: 4.8,
    cultureRating: 5.0,
    pros: 'Lương thưởng rất minh bạch, review 2 lần/năm đúng hạn. Chế độ Hybrid thực chất và đồng nghiệp kỹ thuật cực kỳ sẵn sàng chia sẻ kiến thức.',
    cons: 'Một số dự án ngân hàng cần quy trình bảo mật nhiều bước nên tốc độ release đôi lúc chậm.',
    recommend: true,
  },
  {
    id: 'rev_seed_2',
    companyId: 'comp_vietpay_fintech',
    companyName: 'VietPay Digital Finance',
    authorId: 'seed_reviewer_2',
    roleTitle: 'Backend Engineer',
    tenure: '1,5 năm kinh nghiệm tại công ty',
    rating: 4.7,
    salaryRating: 4.8,
    cultureRating: 4.6,
    pros: 'Bài toán hệ thống tải lớn hàng triệu giao dịch/ngày giúp lên trình rất nhanh. Gói bảo hiểm sức khỏe và ESOP hấp dẫn.',
    cons: 'Giai đoạn ra mắt chiến dịch thanh toán cuối năm khá bận rộn, cần trực on-call luân phiên.',
    recommend: true,
  },
  {
    id: 'rev_seed_3',
    companyId: 'comp_novacraft_studio',
    companyName: 'NovaCraft Product Studio',
    authorId: 'seed_reviewer_3',
    roleTitle: 'Product Designer',
    tenure: '3 năm kinh nghiệm tại công ty',
    rating: 4.9,
    salaryRating: 4.6,
    cultureRating: 5.0,
    pros: 'Tôn trọng tuyệt đối cân bằng cuộc sống, không OT vô lý, làm việc Remote linh hoạt và được thử nghiệm nhiều công cụ thiết kế mới.',
    cons: 'Quy mô nhóm nhỏ nên mỗi thành viên cần chủ động đa nhiệm khi vào giai đoạn nước rút.',
    recommend: true,
  },
];

export const RECRUITMENT_PACKAGES = [
  {
    id: 'pkg_starter',
    name: 'Gói Tăng Tốc (Starter)',
    audience: 'Dành cho doanh nghiệp SME & Startup',
    priceVnd: 2490000,
    period: '30 ngày',
    durationDays: 30,
    maxJobSlots: 5,
    planTier: 'pro' as const,
    features: [
      'Đăng tối đa 05 vị trí tuyển dụng trong 30 ngày',
      'Tự động phân bổ hồ sơ ứng viên Matching AI về ATS',
      'Mở khóa 30 hồ sơ ứng viên chủ động từ kho Headhunt AI',
      'Hỗ trợ gia hạn khẩn cấp 2 lần × 3 ngày qua Admin CMS',
    ],
  },
  {
    id: 'pkg_pro',
    name: 'Gói Chuyên Nghiệp AI (Growth)',
    audience: 'Dành cho đội ngũ HR đang mở rộng quy mô',
    priceVnd: 5990000,
    period: '60 ngày',
    durationDays: 60,
    maxJobSlots: 15,
    planTier: 'pro' as const,
    recommended: true,
    features: [
      'Đăng tối đa 15 vị trí tuyển dụng nổi bật + nhãn Tuyển gấp trong 60 ngày',
      'Ưu tiên tự động matching & phân bổ ứng viên khớp ≥ 75% mỗi ngày',
      'Thiết lập Gian hàng Doanh nghiệp có video & xác thực MST Pro',
      'Mở khóa 120 hồ sơ tiềm năng + lịch phỏng vấn tự động + gia hạn 2×3 ngày',
    ],
  },
  {
    id: 'pkg_enterprise',
    name: 'Gói Tập Đoàn Enterprise',
    audience: 'Dành cho tập đoàn tuyển dụng số lượng lớn',
    priceVnd: 14900000,
    period: '90 ngày',
    durationDays: 90,
    maxJobSlots: 50,
    planTier: 'enterprise' as const,
    features: [
      'Đăng tới 50 vị trí tuyển dụng đồng thời & ghim trang chủ trong 90 ngày',
      'Luồng phân bổ ứng viên ưu tiên hàng đầu + phỏng vấn Video AI không giới hạn',
      'Tài khoản đa phân quyền HR + duyệt nhanh 1 chạm + chuyên viên hỗ trợ riêng',
      'Xuất hóa đơn VAT điện tử tự động qua VNPay / VietQR',
    ],
  },
];

export const TRIAL_PACKAGE_DEFAULTS = {
  id: 'pkg_trial',
  name: 'Gói Khởi Động (Dùng thử)',
  durationDays: 14,
  maxJobSlots: 2,
  planTier: 'free' as const,
};

export const SKILL_ASSESSMENT_TESTS = [
  {
    id: 'test_frontend_ts',
    title: 'Đánh giá năng lực Frontend (React & TypeScript)',
    category: 'Công nghệ thông tin',
    durationMinutes: 10,
    questions: [
      {
        q: 'Trong React 19, cách tối ưu nhất để tránh re-render không cần thiết cho danh sách hàng nghìn bản ghi là gì?',
        options: [
          'Dùng windowing/virtualization kết hợp key ổn định và memo hóa hợp lý',
          'Chuyển toàn bộ state sang localStorage và gọi window.location.reload()',
          'Đặt tất cả state vào một Context duy nhất ở cấp root',
          'Dùng index của mảng làm key cho mọi phần tử động',
        ],
        correct: 0,
      },
      {
        q: 'Kiểu dữ liệu nào trong TypeScript an toàn hơn `any` khi nhận dữ liệu chưa xác định từ API bên ngoài?',
        options: ['never', 'unknown', 'object', 'Function'],
        correct: 1,
      },
      {
        q: 'Thuộc tính CSS nào giúp các con số trong bảng lương và biểu đồ thẳng hàng dọc mà không bị giật khung?',
        options: [
          'font-variant-numeric: tabular-nums',
          'letter-spacing: 0.2em',
          'text-transform: uppercase',
          'word-break: break-all',
        ],
        correct: 0,
      },
      {
        q: 'Khi gọi API tìm kiếm theo từng ký tự gõ (typeahead), kỹ thuật nào giúp giảm tải server và tránh race condition?',
        options: [
          'Debounce kết hợp AbortController để hủy request cũ',
          'Dùng setInterval mỗi 100ms',
          'Tắt cache trình duyệt hoàn toàn',
          'Gửi đồng thời 5 request giống nhau để dự phòng',
        ],
        correct: 0,
      },
    ],
  },
  {
    id: 'test_product_growth',
    title: 'Đánh giá tư duy Product & Growth Analytics',
    category: 'Quản trị Sản phẩm',
    durationMinutes: 10,
    questions: [
      {
        q: 'Chỉ số nào phản ánh chính xác nhất mức độ người dùng quay lại sử dụng sản phẩm sau tuần đầu tiên?',
        options: [
          'Day-7 / Week-1 Cohort Retention Rate',
          'Tổng số lượt tải ứng dụng cộng dồn',
          'Chi phí trên mỗi lượt hiển thị (CPM)',
          'Số lượng tính năng phát hành trong quý',
        ],
        correct: 0,
      },
      {
        q: 'Khi chạy A/B Testing cho nút Ứng tuyển mới, điều kiện tiên quyết để kết luận biến thể B thắng là gì?',
        options: [
          'Đạt cỡ mẫu đủ lớn và ý nghĩa thống kê (Statistical Significance)',
          'Biến thể B cao hơn sau 2 giờ chạy đầu tiên',
          'Đội thiết kế thích màu sắc của biến thể B hơn',
          'Chỉ đo trên thiết bị của nhân viên nội bộ',
        ],
        correct: 0,
      },
      {
        q: 'Trong mô hình RICE dùng để ưu tiên tính năng sản phẩm, chữ "E" đại diện cho yếu tố nào?',
        options: ['Effort (Nỗ lực / nguồn lực triển khai)', 'Engagement', 'Emotion', 'Expansion'],
        correct: 0,
      },
      {
        q: 'North Star Metric tốt cho một nền tảng tuyển dụng việc làm là gì?',
        options: [
          'Số lượt kết nối phỏng vấn / tuyển dụng thành công mỗi tháng',
          'Số lần người dùng tải lại trang chủ',
          'Tổng số dòng code được đẩy lên kho lưu trữ',
          'Số lượng email quảng cáo đã gửi đi',
        ],
        correct: 0,
      },
    ],
  },
  {
    id: 'test_ai_data',
    title: 'Đánh giá năng lực AI Engineering & Dữ liệu',
    category: 'Trí tuệ nhân tạo & Dữ liệu',
    durationMinutes: 10,
    questions: [
      {
        q: 'Kỹ thuật RAG (Retrieval-Augmented Generation) giải quyết trực tiếp vấn đề cốt lõi nào của LLM?',
        options: [
          'Cung cấp tri thức cập nhật, giảm ảo giác (hallucination) mà không cần huấn luyện lại toàn bộ mô hình',
          'Thay thế hoàn toàn cơ sở dữ liệu giao dịch SQL',
          'Giảm kích thước ảnh đầu ra xuống 10KB',
          'Loại bỏ nhu cầu kiểm soát quyền truy cập dữ liệu',
        ],
        correct: 0,
      },
      {
        q: 'Khi đánh giá mô hình sàng lọc hồ sơ ứng viên mất cân bằng lớp, chỉ số nào đáng tin cậy hơn Accuracy thuần túy?',
        options: ['Precision, Recall và F1-Score / PR-AUC', 'Số tham số của mô hình', 'Tốc độ đọc ổ đĩa', 'Mean Squared Error'],
        correct: 0,
      },
      {
        q: 'Tại sao cần kiểm soát dữ liệu PII và áp dụng Structured Output (JSON Schema) khi tích hợp AI vào tuyển dụng?',
        options: [
          'Đảm bảo quyền riêng tư ứng viên và giúp hệ thống phân tích kết quả ổn định, không vỡ định dạng',
          'Để tăng độ dài câu trả lời lên tối đa',
          'Để mô hình tự động gửi mật khẩu người dùng ra giao diện',
          'Không có tác dụng kỹ thuật nào',
        ],
        correct: 0,
      },
      {
        q: 'Phương pháp nào giúp đánh giá khách quan độ chính xác của hệ thống gợi ý việc làm trên production?',
        options: [
          'Theo dõi NDCG@K, tỷ lệ nhấp (CTR) và tỷ lệ ứng tuyển thành công từ gợi ý',
          'Chỉ hỏi cảm nhận của 1 người phát triển',
          'Sắp xếp ngẫu nhiên tin tuyển dụng mỗi lần tải trang',
          'Chỉ đếm tổng số tin tuyển dụng đang mở',
        ],
        correct: 0,
      },
    ],
  },
];

export const MOCK_INTERVIEW_PROMPTS = [
  {
    role: 'Senior Frontend Engineer',
    question:
      'Hãy kể về một lần bạn tối ưu hiệu năng hoặc xử lý sự cố phức tạp trên hệ thống frontend đang có lượng truy cập lớn. Bạn đã đo lường, hành động và đạt kết quả cụ thể như thế nào?',
  },
  {
    role: 'Product Manager',
    question:
      'Nếu tỷ lệ ứng viên hoàn tất nộp hồ sơ trên di động giảm 22% trong tháng qua, bạn sẽ điều tra nguyên nhân và ưu tiên phương án khắc phục ra sao?',
  },
  {
    role: 'AI / Data Engineer',
    question:
      'Làm thế nào bạn thiết kế một hệ thống lọc và gợi ý việc làm bằng AI vừa đạt độ chính xác cao cho tiếng Việt, vừa tránh thiên kiến (bias) trong tuyển dụng?',
  },
  {
    role: 'Growth Marketing Manager',
    question:
      'Với ngân sách 300 triệu VNĐ trong 1 quý, bạn sẽ xây dựng chiến lược thu hút ứng viên IT cấp Senior tại TP.HCM và Hà Nội như thế nào để tối ưu CAC?',
  },
];

export const INITIAL_ANALYTICS_SERIES: AnalyticsDay[] = [
  { dateLabel: 'T2 10/12', visits: 14200, uniqueVisitors: 9840, applications: 620, revenueVnd: 18500000, conversionRate: 6.3 },
  { dateLabel: 'T3 11/12', visits: 16850, uniqueVisitors: 11420, applications: 745, revenueVnd: 24900000, conversionRate: 6.5 },
  { dateLabel: 'T4 12/12', visits: 18400, uniqueVisitors: 12650, applications: 860, revenueVnd: 31400000, conversionRate: 6.8 },
  { dateLabel: 'T5 13/12', visits: 17900, uniqueVisitors: 12100, applications: 815, revenueVnd: 28900000, conversionRate: 6.7 },
  { dateLabel: 'T6 14/12', visits: 21300, uniqueVisitors: 14950, applications: 1090, revenueVnd: 44800000, conversionRate: 7.3 },
  { dateLabel: 'T7 15/12', visits: 15600, uniqueVisitors: 10800, applications: 710, revenueVnd: 21500000, conversionRate: 6.6 },
  { dateLabel: 'CN 16/12', visits: 19450, uniqueVisitors: 13620, applications: 940, revenueVnd: 37200000, conversionRate: 6.9 },
];

export const INITIAL_INTERVIEW_VAULT: InterviewVaultEntry[] = [
  {
    id: 'iv_seed_1',
    companyId: 'comp_saigon_cloud',
    companyName: 'SaigonCloud Technologies',
    authorId: 'seed_iv_1',
    roleTitle: 'Senior Frontend Engineer (React / TypeScript)',
    roundType: 'System Design',
    difficulty: 'Khó',
    outcome: 'Nhận Offer',
    questionText:
      'Thiết kế bảng dữ liệu tài chính hiển thị 50.000 dòng cập nhật thời gian thực mỗi giây mà không làm rớt khung hình (60fps) trên trình duyệt di động.',
    insiderTip:
      'Hội đồng rất thích ứng viên phân tích trade-off giữa Virtualization, Web Worker xử lý diff dữ liệu và batching state bằng requestAnimationFrame thay vì chỉ nói suông về React.memo.',
    helpfulCount: 42,
  },
  {
    id: 'iv_seed_2',
    companyId: 'comp_vietpay_fintech',
    companyName: 'VietPay Digital Finance',
    authorId: 'seed_iv_2',
    roleTitle: 'Backend Engineer (Golang / Core Payment)',
    roundType: 'Technical',
    difficulty: 'Khó',
    outcome: 'Nhận Offer',
    questionText:
      'Làm sao đảm bảo tính Idempotency khi người dùng bấm thanh toán VietQR 2 lần liên tiếp trong lúc mạng chập chờn và timeout ở gateway ngân hàng?',
    insiderTip:
      'Nhấn mạnh Idempotency-Key + Distributed Lock (Redis) + Outbox Pattern trong PostgreSQL và cơ chế đối soát bất đồng bộ (reconciliation).',
    helpfulCount: 58,
  },
  {
    id: 'iv_seed_3',
    companyId: 'comp_novacraft_studio',
    companyName: 'NovaCraft Product Studio',
    authorId: 'seed_iv_3',
    roleTitle: 'Senior Product Designer (UI/UX)',
    roundType: 'Hiring Manager',
    difficulty: 'Trung bình',
    outcome: 'Nhận Offer',
    questionText:
      'Hãy kể một lần thiết kế bạn rất tâm đắc nhưng dữ liệu A/B test thực tế lại thua phiên bản cũ. Bạn đã xử lý và thuyết phục team ra sao?',
    insiderTip:
      'Trình bày trung thực bằng số liệu cụ thể (conversion rate, drop-off), tránh đổ lỗi cho dev/PM; nhấn mạnh bài học rút ra về user research.',
    helpfulCount: 31,
  },
  {
    id: 'iv_seed_4',
    companyId: 'comp_khangviet_commerce',
    companyName: 'KhangViet AI Commerce',
    authorId: 'seed_iv_4',
    roleTitle: 'AI / Machine Learning Engineer (LLM)',
    roundType: 'Technical',
    difficulty: 'Khó',
    outcome: 'Đang chờ',
    questionText:
      'Hệ thống RAG tiếng Việt bị truy xuất sai ngữ cảnh với các từ viết tắt thương mại điện tử (VD: freeship, cod, deal hời). Bạn tối ưu pipeline retrieval và đánh giá ra sao?',
    insiderTip:
      'Nêu rõ Hybrid Search (BM25 + Dense Embedding), Reranker, query expansion cho tiếng Việt và bộ benchmark Recall@K + Faithfulness.',
    helpfulCount: 37,
  },
];

export const SAMPLE_VIETNAM_CONTRACT = `HỢP ĐỒNG THỬ VIỆC & THƯ MỜI NHẬN VIỆC (MẪU KIỂM TRA)
Vị trí: Senior Software Engineer
1. Thời gian thử việc: 90 ngày kể từ ngày nhận việc.
2. Mức lương trong thời gian thử việc: 75% mức lương chính thức (Lương chính thức: 45.000.000 VNĐ/tháng Gross).
3. Đóng BHXH: Sau khi ký hợp đồng chính thức, công ty đóng BHXH trên mức lương tối thiểu vùng 5.500.000 VNĐ/tháng, phần còn lại ghi nhận là phụ cấp hiệu suất.
4. Thời giờ làm việc: Từ Thứ 2 đến Thứ 6, sẵn sàng làm thêm giờ (OT) cuối tuần theo yêu cầu dự án mà không tính phụ cấp OT riêng do đã bao gồm trong lương tháng.
5. Điều khoản nghỉ việc & không cạnh tranh: Nếu nhân viên nghỉ việc trước 18 tháng phải bồi thường 02 tháng lương phí đào tạo; không được làm việc cho bất kỳ công ty công nghệ nào tại Việt Nam trong vòng 24 tháng sau khi nghỉ việc (không có khoản hỗ trợ tài chính đi kèm).
6. Nghỉ phép năm: 12 ngày phép/năm có hưởng lương.`;
