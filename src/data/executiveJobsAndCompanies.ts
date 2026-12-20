import { Company, Job } from '../types';

const IMG = {
  hero: '/src/assets/images/hero_vietnam_career_1797479738977.jpg',
  techCampus: '/src/assets/images/office_tech_campus_1797479738896.jpg',
  digitalStudio: '/src/assets/images/office_digital_studio_1797479740100.jpg',
  fintechHq: '/src/assets/images/office_fintech_hq_1797479739087.jpg',
  commerceHub: '/src/assets/images/office_commerce_hub_1797479740870.jpg',
};

const AV = {
  linh: '/src/assets/images/avatar_linh_fe_1797482561438.jpg',
  minh: '/src/assets/images/avatar_minh_pm_1797482561449.jpg',
  thao: '/src/assets/images/avatar_thao_hr_1797482560419.jpg',
  khoa: '/src/assets/images/avatar_khoa_ai_1797482565478.jpg',
};

interface ExecCompanySeed {
  id: string;
  ownerId: string;
  name: string;
  industry: string;
  size: string;
  location: string;
  website: string;
  description: string;
  culture: string;
  cover: keyof typeof IMG;
  taxCode: string;
  license: string;
  rating: number;
  hrRole: string;
  avatar: keyof typeof AV;
}

const RAW_EXEC_COMPANIES: ExecCompanySeed[] = [
  {
    id: 'comp_vingroup',
    ownerId: 'seed_emp_vingroup',
    name: 'Tập đoàn Vingroup',
    industry: 'Đa ngành · Công nghệ · Công nghiệp & Dịch vụ',
    size: '50.000+ nhân sự',
    location: 'Hà Nội · Hải Phòng · TP. Hồ Chí Minh',
    website: 'https://tuyendung.vingroup.net',
    description: 'Tập đoàn kinh tế tư nhân đa ngành lớn nhất Việt Nam với hệ sinh thái VinFast, Vinhomes, Vinpearl, Vinmec và các viện nghiên cứu công nghệ chiến lược.',
    culture: 'Đề cao kỷ luật thực thi, tốc độ bứt phá và tinh thần tiên phong chuẩn mực quốc tế.',
    cover: 'fintechHq',
    taxCode: '0101245486',
    license: 'GPKD-HN-VINGROUP',
    rating: 4.6,
    hrRole: 'Executive Talent Acquisition',
    avatar: 'minh',
  },
  {
    id: 'comp_masan',
    ownerId: 'seed_emp_masan',
    name: 'Masan Group',
    industry: 'Tiêu dùng & Bán lẻ hiện đại',
    size: '35.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Bình Dương · Hà Nội',
    website: 'https://www.masangroup.com',
    description: 'Tập đoàn tiêu dùng - bán lẻ tích hợp hàng đầu Việt Nam sở hữu Masan Consumer, WinCommerce, Phúc Long và Masan MEATLife.',
    culture: 'Tinh thần chủ động sở hữu kết quả, đổi mới sản phẩm lấy người tiêu dùng làm trọng tâm.',
    cover: 'commerceHub',
    taxCode: '0303576603',
    license: 'GPKD-HCM-MASAN',
    rating: 4.5,
    hrRole: 'Head of Executive Search',
    avatar: 'thao',
  },
  {
    id: 'comp_hoaphat',
    ownerId: 'seed_emp_hoaphat',
    name: 'Tập đoàn Hòa Phát',
    industry: 'Sản xuất công nghiệp & Thép',
    size: '30.000+ nhân sự',
    location: 'Hà Nội · Quảng Ngãi · Hưng Yên',
    website: 'https://www.hoaphat.com.vn',
    description: 'Tập đoàn sản xuất công nghiệp hàng đầu Đông Nam Á với chuỗi khu liên hợp thép Dung Quất, ống thép, tôn mạ, bất động sản khu công nghiệp và điện máy gia dụng.',
    culture: 'Hòa hợp cùng phát triển, quản trị thực chất, bền vững và tối ưu chi phí vận hành quy mô lớn.',
    cover: 'hero',
    taxCode: '0900189284',
    license: 'GPKD-HN-HOAPHAT',
    rating: 4.6,
    hrRole: 'Senior HR Business Partner',
    avatar: 'khoa',
  },
  {
    id: 'comp_fpt_telecom',
    ownerId: 'seed_emp_fpttel',
    name: 'FPT Telecom',
    industry: 'Viễn thông · Data Center & Hạ tầng số',
    size: '15.000+ nhân sự',
    location: 'Hà Nội · TP. Hồ Chí Minh · Cần Thơ',
    website: 'https://fptjobs.com',
    description: 'Nhà cung cấp dịch vụ viễn thông, Internet băng rộng, FPT Play và trung tâm dữ liệu đạt chuẩn Tier III hàng đầu tại Việt Nam.',
    culture: 'Tôn trọng cá nhân, đổi mới liên tục, đề cao trải nghiệm khách hàng xuất sắc.',
    cover: 'techCampus',
    taxCode: '0101778163',
    license: 'GPKD-HN-FPTTEL',
    rating: 4.6,
    hrRole: 'Leadership Recruitment Lead',
    avatar: 'linh',
  },
  {
    id: 'comp_vnpt',
    ownerId: 'seed_emp_vnpt',
    name: 'Tập đoàn VNPT',
    industry: 'Viễn thông · Chính phủ số & AI',
    size: '40.000+ nhân sự',
    location: 'Hà Nội · Đà Nẵng · Cần Thơ · Nghệ An',
    website: 'https://tuyendung.vnpt.vn',
    description: 'Tập đoàn công nghệ - viễn thông chủ lực quốc gia tiên phong xây dựng hạ tầng số, nền tảng AI quốc gia và giải pháp chuyển đổi số doanh nghiệp.',
    culture: 'Kết hợp nền tảng hạ tầng quy mô lớn với trung tâm đổi mới sáng tạo công nghệ cao VNPT AI.',
    cover: 'techCampus',
    taxCode: '0100684378',
    license: 'GPKD-HN-VNPT',
    rating: 4.4,
    hrRole: 'Talent Strategy Manager',
    avatar: 'minh',
  },
  {
    id: 'comp_vietnam_airlines',
    ownerId: 'seed_emp_vna',
    name: 'Vietnam Airlines',
    industry: 'Hàng không & Vận tải quốc tế',
    size: '20.000+ nhân sự',
    location: 'Hà Nội · TP. Hồ Chí Minh · Khánh Hòa',
    website: 'https://www.vietnamairlines.com',
    description: 'Hãng hàng không Quốc gia Việt Nam kết nối hơn 100 đường bay nội địa và quốc tế với tiêu chuẩn dịch vụ 4 sao hướng tới hãng hàng không số.',
    culture: 'Chuyên nghiệp, an toàn tuyệt đối, kỷ luật chuẩn mực hàng không quốc tế.',
    cover: 'hero',
    taxCode: '0100107518',
    license: 'GPKD-HN-VNA',
    rating: 4.6,
    hrRole: 'Executive HR Director',
    avatar: 'thao',
  },
  {
    id: 'comp_unilever_vn',
    ownerId: 'seed_emp_unilever',
    name: 'Unilever Vietnam',
    industry: 'FMCG · Hàng tiêu dùng đa quốc gia',
    size: '1.500+ nhân sự',
    location: 'TP. Hồ Chí Minh · Bắc Ninh · Bình Dương',
    website: 'https://www.unilever.com.vn',
    description: 'Tập đoàn hàng tiêu dùng nhanh toàn cầu dẫn đầu thị trường chăm sóc cá nhân, gia đình và thực phẩm bền vững tại Việt Nam.',
    culture: 'Môi trường đào tạo lãnh đạo chuẩn quốc tế, đề cao phát triển bền vững và đa dạng hòa nhập.',
    cover: 'digitalStudio',
    taxCode: '0300762150',
    license: 'GPKD-HCM-UNILEVER',
    rating: 4.8,
    hrRole: 'Talent & Employer Brand Lead',
    avatar: 'linh',
  },
  {
    id: 'comp_nestle_vn',
    ownerId: 'seed_emp_nestle',
    name: 'Nestlé Vietnam',
    industry: 'Thực phẩm & Đồ uống đa quốc gia',
    size: '2.300+ nhân sự',
    location: 'TP. Hồ Chí Minh · Đồng Nai · Hưng Yên',
    website: 'https://www.nestle.com.vn/careers',
    description: 'Công ty thực phẩm và dinh dưỡng hàng đầu thế giới vận hành các nhà máy hiện đại tại KCN Amata Đồng Nai, KCN Thăng Long II Hưng Yên và chuỗi cung ứng xuất khẩu toàn cầu.',
    culture: 'Gắn kết dài hạn, chú trọng phát triển lãnh đạo kế cận và chế độ phúc lợi toàn diện.',
    cover: 'commerceHub',
    taxCode: '3600235305',
    license: 'GPKD-HCM-NESTLE',
    rating: 4.8,
    hrRole: 'HR Director Vietnam',
    avatar: 'thao',
  },
  {
    id: 'comp_heineken_vn',
    ownerId: 'seed_emp_heineken',
    name: 'HEINEKEN Vietnam',
    industry: 'Đồ uống & Chuỗi cung ứng toàn cầu',
    size: '3.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Bà Rịa - Vũng Tàu · Đà Nẵng',
    website: 'https://careers.theheinekencompany.com',
    description: 'Liên doanh đồ uống hàng đầu tại Việt Nam với danh mục thương hiệu toàn cầu, hệ thống nhà máy xanh tại Vũng Tàu, Đà Nẵng, TP.HCM và mạng lưới phân phối toàn quốc.',
    culture: 'Tự hào thương hiệu, an toàn hàng đầu, phát triển nhân tài thương mại và chuỗi cung ứng.',
    cover: 'commerceHub',
    taxCode: '0300831132',
    license: 'GPKD-HCM-HEINEKEN',
    rating: 4.7,
    hrRole: 'Head of Talent Management',
    avatar: 'minh',
  },
  {
    id: 'comp_suntory_pepsico',
    ownerId: 'seed_emp_spvb',
    name: 'Suntory PepsiCo Vietnam',
    industry: 'Nước giải khát & Phân phối FMCG',
    size: '2.800+ nhân sự',
    location: 'TP. Hồ Chí Minh · Bắc Ninh · Long An',
    website: 'https://careers.suntorypepsico.vn',
    description: 'Liên minh đồ uống hàng đầu Việt Nam sở hữu các thương hiệu dẫn đầu thị phần cùng hệ thống nhà máy tự động hóa cao tại Bắc Ninh, Đồng Nai, Long An và Cần Thơ.',
    culture: 'Tinh thần Yatte Minahare dám nghĩ dám làm, thúc đẩy lãnh đạo trẻ và tăng trưởng bền vững.',
    cover: 'digitalStudio',
    taxCode: '0300816663',
    license: 'GPKD-HCM-SPVB',
    rating: 4.7,
    hrRole: 'Senior Talent Partner',
    avatar: 'linh',
  },
  {
    id: 'comp_sabeco',
    ownerId: 'seed_emp_sabeco',
    name: 'SABECO',
    industry: 'FMCG · Sản xuất & Thương mại đồ uống',
    size: '8.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Nghệ An · Bình Dương',
    website: 'https://sabeco.com.vn',
    description: 'Tổng công ty đồ uống biểu tượng của Việt Nam với mạng lưới hơn 26 nhà máy và hệ thống phân phối sâu rộng khắp 63 tỉnh thành.',
    culture: 'Kết hợp di sản thương hiệu Việt với chuẩn mực quản trị doanh nghiệp hiện đại khu vực.',
    cover: 'fintechHq',
    taxCode: '0300583659',
    license: 'GPKD-HCM-SABECO',
    rating: 4.5,
    hrRole: 'Corporate HR Lead',
    avatar: 'khoa',
  },
  {
    id: 'comp_ssi',
    ownerId: 'seed_emp_ssi',
    name: 'Chứng khoán SSI',
    industry: 'Tài chính · Chứng khoán & Đầu tư',
    size: '1.500+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội · Hải Phòng',
    website: 'https://www.ssi.com.vn',
    description: 'Định chế tài chính và công ty chứng khoán hàng đầu Việt Nam cung cấp dịch vụ môi giới, ngân hàng đầu tư, quản lý quỹ và nền tảng giao dịch số.',
    culture: 'Minh bạch, lấy hiệu quả đầu tư khách hàng và chuẩn mực quản trị rủi ro làm kim chỉ nam.',
    cover: 'fintechHq',
    taxCode: '0301955155',
    license: 'GPKD-HCM-SSI',
    rating: 4.7,
    hrRole: 'Executive Search Partner',
    avatar: 'minh',
  },
  {
    id: 'comp_vpbank',
    ownerId: 'seed_emp_vpbank',
    name: 'VPBank',
    industry: 'Ngân hàng TMCP & Tài chính số',
    size: '24.000+ nhân sự',
    location: 'Hà Nội · TP. Hồ Chí Minh · Đà Nẵng',
    website: 'https://tuyendung.vpbank.com.vn',
    description: 'Ngân hàng tư nhân hàng đầu Việt Nam với thế mạnh bán lẻ, SME, ngân hàng đầu tư và chiến lược chuyển đổi số - AI toàn diện.',
    culture: 'Tốc độ, hiệu quả cao, thưởng thành tích hấp dẫn theo kết quả kinh doanh thực tế.',
    cover: 'fintechHq',
    taxCode: '0100233583',
    license: 'GPKD-HN-VPBANK',
    rating: 4.6,
    hrRole: 'Head of Executive Hiring',
    avatar: 'thao',
  },
  {
    id: 'comp_acb',
    ownerId: 'seed_emp_acb',
    name: 'Ngân hàng Á Châu (ACB)',
    industry: 'Ngân hàng TMCP · Quản trị rủi ro',
    size: '13.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội · Cần Thơ',
    website: 'https://acb.jobs',
    description: 'Ngân hàng bán lẻ hàng đầu Việt Nam nổi bật với quản trị rủi ro thận trọng, tăng trưởng bền vững và trải nghiệm ngân hàng số hiện đại.',
    culture: 'Văn hóa liêm chính, thân thiện, trao quyền cho cấp quản lý và chăm sóc nhân sự toàn diện.',
    cover: 'fintechHq',
    taxCode: '0301452948',
    license: 'GPKD-HCM-ACB',
    rating: 4.7,
    hrRole: 'Leadership Talent Partner',
    avatar: 'linh',
  },
  {
    id: 'comp_sacombank',
    ownerId: 'seed_emp_sacombank',
    name: 'Sacombank',
    industry: 'Ngân hàng TMCP & Mạng lưới bán lẻ',
    size: '18.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Long An · Đồng Nai',
    website: 'https://www.sacombankcareer.com',
    description: 'Ngân hàng có mạng lưới chi nhánh phủ rộng hàng đầu Việt Nam và Đông Dương, tập trung đẩy mạnh số hóa và tài chính doanh nghiệp.',
    culture: 'Năng động, gắn kết, cơ hội luân chuyển và phát triển lên vị trí Giám đốc khối/chi nhánh.',
    cover: 'fintechHq',
    taxCode: '0301103908',
    license: 'GPKD-HCM-STB',
    rating: 4.5,
    hrRole: 'Senior Recruitment Manager',
    avatar: 'khoa',
  },
  {
    id: 'comp_hdbank',
    ownerId: 'seed_emp_hdbank',
    name: 'HDBank',
    industry: 'Ngân hàng số & Tài chính hệ sinh thái',
    size: '17.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội · Thanh Hóa',
    website: 'https://career.hdbank.com.vn',
    description: 'Ngân hàng TMCP phát triển mạnh mẽ với hệ sinh thái hàng không, tiêu dùng, năng lượng xanh và nền tảng ngân hàng số tốc độ cao.',
    culture: 'Linh hoạt, khuyến khích sáng kiến kinh doanh và đãi ngộ cạnh tranh cho đội ngũ quản lý.',
    cover: 'fintechHq',
    taxCode: '0300608092',
    license: 'GPKD-HCM-HDBANK',
    rating: 4.5,
    hrRole: 'Executive Talent Lead',
    avatar: 'minh',
  },
  {
    id: 'comp_vib',
    ownerId: 'seed_emp_vib',
    name: 'VIB (Ngân hàng Quốc tế)',
    industry: 'Ngân hàng bán lẻ & Công nghệ tài chính',
    size: '11.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội · Hải Dương',
    website: 'https://careers.vib.com.vn',
    description: 'Ngân hàng tiên phong công nghệ thẻ, ứng dụng MyVIB và phân tích dữ liệu khách hàng lớn với hiệu quả sinh lời hàng đầu thị trường.',
    culture: 'Thẳng thắn, hướng tới kết quả, minh bạch KPI và cơ hội thu nhập top ngành ngân hàng.',
    cover: 'digitalStudio',
    taxCode: '0100233488',
    license: 'GPKD-HCM-VIB',
    rating: 4.6,
    hrRole: 'Head of Talent Acquisition',
    avatar: 'thao',
  },
  {
    id: 'comp_coteccons',
    ownerId: 'seed_emp_coteccons',
    name: 'Coteccons Group',
    industry: 'Xây dựng & Quản lý dự án hạ tầng',
    size: '3.200+ nhân sự',
    location: 'TP. Hồ Chí Minh · Bình Dương · Thanh Hóa',
    website: 'https://www.coteccons.vn',
    description: 'Tổng thầu xây dựng hàng đầu Việt Nam thực hiện các công trình biểu tượng, nhà máy FDI công nghệ cao và dự án hạ tầng xanh bền vững.',
    culture: 'Chuyên nghiệp hóa quản trị dự án, đề cao an toàn, đạo đức nghề nghiệp và chuyển đổi số.',
    cover: 'hero',
    taxCode: '0303443233',
    license: 'GPKD-HCM-CTD',
    rating: 4.5,
    hrRole: 'People & Organization Lead',
    avatar: 'khoa',
  },
  {
    id: 'comp_sungroup',
    ownerId: 'seed_emp_sungroup',
    name: 'Sun Group',
    industry: 'Du lịch nghỉ dưỡng · BĐS & Hạ tầng',
    size: '12.000+ nhân sự',
    location: 'Đà Nẵng · Quảng Ninh · Khánh Hòa',
    website: 'https://tuyendung.sungroup.com.vn',
    description: 'Tập đoàn tiên phong kiến tạo các quần thể du lịch nghỉ dưỡng đẳng cấp quốc tế tại Đà Nẵng, Hạ Long, Phú Quốc và hạ tầng hàng không.',
    culture: 'Đề cao chất lượng, thẩm mỹ vượt trội, kỷ luật tổ chức và phát triển lãnh đạo vùng.',
    cover: 'hero',
    taxCode: '0400592684',
    license: 'GPKD-DN-SUNGROUP',
    rating: 4.6,
    hrRole: 'Director of Executive Hiring',
    avatar: 'minh',
  },
  {
    id: 'comp_ree',
    ownerId: 'seed_emp_ree',
    name: 'REE Corporation',
    industry: 'Năng lượng tái tạo · M&E & BĐS văn phòng',
    size: '2.500+ nhân sự',
    location: 'TP. Hồ Chí Minh · Bình Định · Bà Rịa - Vũng Tàu',
    website: 'https://www.reecorp.com/vi/tuyendung/co-hoi-nghe-nghiep/',
    description: 'Tập đoàn đa ngành tiên phong trong cơ điện lạnh, năng lượng điện gió/mặt trời/thủy điện, hạ tầng nước và tòa nhà văn phòng hạng A e.town.',
    culture: 'Quản trị tài chính thận trọng, bền vững dài hạn và phát triển đội ngũ kỹ sư - giám đốc dự án chuẩn mực.',
    cover: 'techCampus',
    taxCode: '0300741143',
    license: 'GPKD-HCM-REE',
    rating: 4.6,
    hrRole: 'Corporate HR Manager',
    avatar: 'linh',
  },
  {
    id: 'comp_gelex',
    ownerId: 'seed_emp_gelex',
    name: 'GELEX Group',
    industry: 'Đầu tư công nghiệp · Thiết bị điện & Năng lượng',
    size: '10.000+ nhân sự',
    location: 'Hà Nội · Thái Nguyên · Hải Dương',
    website: 'https://gelex.vn',
    description: 'Tập đoàn đầu tư đa ngành hàng đầu sở hữu các thương hiệu thiết bị điện, vật liệu xây dựng, khu công nghiệp và hạ tầng năng lượng trọng điểm.',
    culture: 'Tư duy đầu tư sắc bén, quản trị minh bạch và trao quyền cho các CEO công ty thành viên.',
    cover: 'fintechHq',
    taxCode: '0100100512',
    license: 'GPKD-HN-GELEX',
    rating: 4.5,
    hrRole: 'Group Talent Director',
    avatar: 'khoa',
  },
  {
    id: 'comp_begroup',
    ownerId: 'seed_emp_begroup',
    name: 'Be Group',
    industry: 'Công nghệ di chuyển · Siêu ứng dụng tiêu dùng',
    size: '1.200+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội · Remote toàn quốc',
    website: 'https://products.be.com.vn/careers/',
    description: 'Nền tảng công nghệ đa dịch vụ thuần Việt vận hành gọi xe, giao hàng, vé máy bay, bảo hiểm và tài chính số cho hàng chục triệu người dùng.',
    culture: 'Tốc độ startup kết hợp bài toán dữ liệu quy mô lớn, khuyến khích lãnh đạo chủ động thử nghiệm.',
    cover: 'digitalStudio',
    taxCode: '0315025792',
    license: 'GPKD-HCM-BE',
    rating: 4.5,
    hrRole: 'Head of People & Tech Hiring',
    avatar: 'thao',
  },
  {
    id: 'comp_gemadept',
    ownerId: 'seed_emp_gemadept',
    name: 'Gemadept Corporation',
    industry: 'Cảng biển · Logistics & Chuỗi cung ứng',
    size: '3.500+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hải Phòng · Bà Rịa - Vũng Tàu',
    website: 'https://www.gemadept.com.vn/nhan-luc/tuyendung/',
    description: 'Tập đoàn khai thác cảng nước sâu Gemalink (Cái Mép), cảng Nam Đình Vũ (Hải Phòng) và logistics tích hợp hàng đầu Việt Nam.',
    culture: 'Chuyên nghiệp, tiên phong cảng xanh - logistics số và phát triển năng lực lãnh đạo vận hành.',
    cover: 'commerceHub',
    taxCode: '0301116791',
    license: 'GPKD-HCM-GMD',
    rating: 4.6,
    hrRole: 'Logistics Talent Partner',
    avatar: 'minh',
  },
  {
    id: 'comp_frt',
    ownerId: 'seed_emp_frt',
    name: 'FPT Retail (Long Châu & FPT Shop)',
    industry: 'Bán lẻ dược phẩm & Công nghệ',
    size: '18.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội · Nghệ An · Cần Thơ',
    website: 'https://tuyendung.frt.vn/',
    description: 'Hệ thống bán lẻ hàng đầu với chuỗi nhà thuốc - tiêm chủng Long Châu phủ khắp 63 tỉnh thành và mạng lưới bán lẻ thiết bị số FPT Shop.',
    culture: 'Tăng trưởng thần tốc, dữ liệu dẫn dắt quyết định, thưởng vượt KPI không giới hạn.',
    cover: 'commerceHub',
    taxCode: '0311609355',
    license: 'GPKD-HCM-FRT',
    rating: 4.6,
    hrRole: 'Executive Recruitment Lead',
    avatar: 'linh',
  },
  {
    id: 'comp_vinacapital',
    ownerId: 'seed_emp_vinacapital',
    name: 'VinaCapital Group',
    industry: 'Quản lý quỹ & Đầu tư tài chính',
    size: '450+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội',
    website: 'https://vinacapital.com/vi/tuyen-dung/',
    description: 'Tập đoàn quản lý đầu tư và tài sản hàng đầu Việt Nam với tổng tài sản quản lý hơn 3,7 tỷ USD trong cổ phiếu, private equity, bất động sản và hạ tầng.',
    culture: 'Chuẩn mực đầu tư quốc tế, tư duy phân tích sâu sắc và mạng lưới cố vấn cấp cao khu vực.',
    cover: 'fintechHq',
    taxCode: '0304877423',
    license: 'GPKD-HCM-VINA',
    rating: 4.8,
    hrRole: 'Managing Partner HR',
    avatar: 'thao',
  },
  {
    id: 'comp_shopee_vn',
    ownerId: 'seed_emp_shopee',
    name: 'Shopee Vietnam',
    industry: 'Thương mại điện tử & Logistics số',
    size: '5.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội · Bắc Ninh · Bình Dương',
    website: 'https://careers.shopee.vn',
    description: 'Nền tảng thương mại điện tử và vận chuyển SPX Express hàng đầu Đông Nam Á với trung tâm phân loại tự động quy mô lớn trên toàn quốc.',
    culture: 'Nhanh nhạy, lấy dữ liệu làm trung tâm và trao quyền lớn cho đội ngũ quản lý tăng trưởng.',
    cover: 'digitalStudio',
    taxCode: '0313490935',
    license: 'GPKD-HCM-SHOPEE',
    rating: 4.6,
    hrRole: 'Regional Leadership Recruiter',
    avatar: 'khoa',
  },
];

export const EXECUTIVE_COMPANIES: Company[] = RAW_EXEC_COMPANIES.map((c) => ({
  id: c.id,
  ownerId: c.ownerId,
  name: c.name,
  industry: c.industry,
  size: c.size,
  location: c.location,
  website: c.website,
  description: c.description,
  culture: c.culture,
  coverImage: IMG[c.cover],
  galleryImages: [IMG[c.cover], IMG.fintechHq, IMG.techCampus],
  benefits: [
    'Lương tháng 13 + thưởng hiệu suất / ESOP cấp quản lý',
    'Gói bảo hiểm sức khỏe quốc tế cho lãnh đạo và gia đình',
    'Chế độ xe đưa đón / phụ cấp đi lại & công tác chuẩn Executive',
    'Ngân sách đào tạo quản trị điều hành & hội nghị quốc tế',
  ],
  rating: c.rating,
  verified: true,
  taxCode: c.taxCode,
  businessLicense: c.license,
  taxVerified: true,
  hrContactName: `${c.name} Executive Search`,
  hrContactRole: c.hrRole,
  hrContactAvatar: AV[c.avatar],
  openJobsCount: 4,
}));

const COMPANY_MAP = new Map(RAW_EXEC_COMPANIES.map((c) => [c.id, c]));

export const REGION_COORDS: Record<string, { lat: number; lng: number; defaultDistrict: string }> = {
  'TP. Hồ Chí Minh': { lat: 10.7769, lng: 106.7009, defaultDistrict: 'Quận 1 · Trung tâm Tài chính' },
  'Hà Nội': { lat: 21.0285, lng: 105.8142, defaultDistrict: 'Cầu Giấy · Ba Đình' },
  'Đà Nẵng': { lat: 16.0611, lng: 108.2275, defaultDistrict: 'Hải Châu · Khu Công nghệ cao' },
  'Hải Phòng': { lat: 20.8449, lng: 106.6881, defaultDistrict: 'KCN VSIP Hải Phòng · Đình Vũ' },
  'Bình Dương': { lat: 10.9804, lng: 106.6519, defaultDistrict: 'KCN VSIP I · Sóng Thần' },
  'Đồng Nai': { lat: 10.9465, lng: 106.8427, defaultDistrict: 'KCN Amata · Biên Hòa' },
  'Bắc Ninh': { lat: 21.1861, lng: 106.0763, defaultDistrict: 'KCN Yên Phong · VSIP Bắc Ninh' },
  'Cần Thơ': { lat: 10.0452, lng: 105.7469, defaultDistrict: 'Ninh Kiều · KCN Trà Nóc' },
  'Quảng Ninh': { lat: 20.9599, lng: 107.0425, defaultDistrict: 'Hạ Long · KKT Quảng Yên' },
  'Bà Rịa - Vũng Tàu': { lat: 10.5853, lng: 107.0504, defaultDistrict: 'KCN Phú Mỹ · Cảng Cái Mép' },
  'Thái Nguyên': { lat: 21.5672, lng: 105.8252, defaultDistrict: 'KCN Yên Bình · Phổ Yên' },
  'Thanh Hóa': { lat: 19.3426, lng: 105.7866, defaultDistrict: 'KKT Nghi Sơn · TP. Thanh Hóa' },
  'Nghệ An': { lat: 18.6796, lng: 105.6813, defaultDistrict: 'KCN VSIP Nghệ An · TP. Vinh' },
  'Khánh Hòa': { lat: 12.2388, lng: 109.1967, defaultDistrict: 'Nha Trang · KKT Vân Phong' },
  'Bình Định': { lat: 13.7829, lng: 109.2197, defaultDistrict: 'Quy Nhơn · KKT Nhơn Hội' },
  'Hưng Yên': { lat: 20.9373, lng: 106.0512, defaultDistrict: 'KCN Phố Nối · Thăng Long II' },
  'Hải Dương': { lat: 20.9373, lng: 106.3145, defaultDistrict: 'KCN Đại An · TP. Hải Dương' },
  'Quảng Ngãi': { lat: 15.3885, lng: 108.7985, defaultDistrict: 'KKT Dung Quất · Bình Sơn' },
  'Long An': { lat: 10.6086, lng: 106.5122, defaultDistrict: 'KCN Đức Hòa · Bến Lức' },
  'Remote toàn quốc': { lat: 10.7825, lng: 106.6989, defaultDistrict: 'Điều hành Linh hoạt Toàn quốc' },
};

type ExecJobTuple = [
  companyId: string,
  title: string,
  category: string,
  location: keyof typeof REGION_COORDS,
  district: string,
  level: 'Trưởng nhóm / Lead' | 'Trưởng phòng / Head' | 'Giám đốc / Director' | 'C-Level / Tổng Giám đốc',
  workMode: 'onsite' | 'hybrid' | 'remote',
  salaryMin: number,
  salaryMax: number,
  skills: string[],
  isUrgent?: boolean
];

// Authentic pure Vietnamese OR pure original English job titles matching original postings
// Distributed nationwide across major cities, ports, economic zones & industrial parks
const EXEC_JOB_SPECS: ExecJobTuple[] = [
  // === 1. VINGROUP (4) ===
  ['comp_vingroup', 'Tổng Giám đốc Khối Công nghệ & Sản phẩm Số', 'Quản trị Sản phẩm', 'Hà Nội', 'Vinhomes Riverside · Long Biên', 'C-Level / Tổng Giám đốc', 'onsite', 220, 350, ['P&L', 'Corporate Strategy', 'Digital Transformation', 'Executive Leadership'], true],
  ['comp_vingroup', 'Director of AI & Autonomous Systems', 'Trí tuệ nhân tạo & Dữ liệu', 'Hải Phòng', 'KKT Đình Vũ - Cát Hải', 'Giám đốc / Director', 'onsite', 145, 225, ['AI Strategy', 'Computer Vision', 'MLOps', 'Team Scaling'], true],
  ['comp_vingroup', 'Giám đốc Tài chính Dự án Công nghiệp', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Vinhomes Central Park · Bình Thạnh', 'Giám đốc / Director', 'onsite', 110, 170, ['Corporate Finance', 'M&A', 'Budgeting', 'IFRS', 'FP&A']],
  ['comp_vingroup', 'Head of Cybersecurity & Cloud Governance', 'Công nghệ thông tin', 'Hà Nội', 'TechnoPark Tower · Gia Lâm', 'Trưởng phòng / Head', 'hybrid', 85, 130, ['ISO 27001', 'Cloud Security', 'SOC', 'Zero Trust', 'DevSecOps']],

  // === 2. MASAN GROUP (4) ===
  ['comp_masan', 'Tổng Giám đốc Đơn vị Bán lẻ Hiện đại', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'Quận 1 · mPlaza Saigon', 'C-Level / Tổng Giám đốc', 'onsite', 200, 320, ['Retail P&L', 'Omnichannel', 'Supply Chain', 'Strategic Growth'], true],
  ['comp_masan', 'Chief Marketing Officer', 'Marketing & Tăng trưởng', 'TP. Hồ Chí Minh', 'Quận 1 · mPlaza Saigon', 'C-Level / Tổng Giám đốc', 'onsite', 150, 240, ['Brand Strategy', 'FMCG', 'Growth Marketing', 'Consumer Insights']],
  ['comp_masan', 'Trưởng phòng Phân tích Dữ liệu Bán lẻ', 'Trí tuệ nhân tạo & Dữ liệu', 'Bình Dương', 'KCN Sóng Thần · Dĩ An', 'Trưởng phòng / Head', 'hybrid', 75, 115, ['SQL', 'BigQuery', 'Forecasting', 'BI', 'Retail Analytics']],
  ['comp_masan', 'Trưởng nhóm Kinh doanh Kênh Hiện đại', 'Kinh doanh & B2B Sales', 'Hà Nội', 'Ba Đình · Liễu Giai', 'Trưởng nhóm / Lead', 'onsite', 48, 72, ['Key Account', 'Negotiation', 'FMCG', 'Trade Marketing']],

  // === 3. HÒA PHÁT (4) ===
  ['comp_hoaphat', 'Phó Tổng Giám đốc Vận hành & Chuyển đổi số', 'Công nghệ thông tin', 'Hà Nội', 'Hai Bà Trưng · Nguyễn Đình Chiểu', 'C-Level / Tổng Giám đốc', 'onsite', 180, 280, ['ERP SAP', 'Industrial Operations', 'Lean Manufacturing', 'P&L'], true],
  ['comp_hoaphat', 'Giám đốc Điều hành Khu Liên hợp Sản xuất', 'Quản trị Sản phẩm', 'Quảng Ngãi', 'KKT Dung Quất · Bình Sơn', 'Giám đốc / Director', 'onsite', 135, 210, ['Steel Plant Ops', 'Safety HSE', 'Cost Control', 'Leadership'], true],
  ['comp_hoaphat', 'Trưởng phòng Phát triển Thị trường Xuất khẩu', 'Kinh doanh & B2B Sales', 'Hải Phòng', 'KCN Nam Cầu Kiền', 'Trưởng phòng / Head', 'onsite', 70, 105, ['B2B Export', 'International Trade', 'Contract Negotiation', 'CRM']],
  ['comp_hoaphat', 'Trưởng nhóm Hệ thống ERP & Smart Factory', 'Công nghệ thông tin', 'Hưng Yên', 'KCN Phố Nối A · Văn Lâm', 'Trưởng nhóm / Lead', 'onsite', 50, 78, ['SAP S/4HANA', 'MES', 'System Architecture', 'SQL']],

  // === 4. FPT TELECOM (4) ===
  ['comp_fpt_telecom', 'Giám đốc Trung tâm Dữ liệu & Hạ tầng Cloud', 'Công nghệ thông tin', 'Hà Nội', 'FPT Tower · Cầu Giấy', 'Giám đốc / Director', 'hybrid', 115, 175, ['Data Center Tier III', 'Cloud', 'Kubernetes', 'SLA 99.99%'], true],
  ['comp_fpt_telecom', 'Giám đốc Kinh doanh Khách hàng Doanh nghiệp', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'Khu Chế xuất Tân Thuận · Quận 7', 'Giám đốc / Director', 'onsite', 95, 150, ['Enterprise Sales', 'Telecom', 'P&L', 'Account Strategy']],
  ['comp_fpt_telecom', 'Trưởng phòng Sản phẩm Nội dung số', 'Quản trị Sản phẩm', 'Cần Thơ', 'Ninh Kiều · Trung tâm ĐBSCL', 'Trưởng phòng / Head', 'hybrid', 65, 98, ['Product Strategy', 'OTT Streaming', 'Retention', 'A/B Testing']],
  ['comp_fpt_telecom', 'Product Design Lead', 'Thiết kế Sản phẩm (UI/UX)', 'TP. Hồ Chí Minh', 'Khu Chế xuất Tân Thuận · Quận 7', 'Trưởng nhóm / Lead', 'hybrid', 45, 70, ['Figma', 'Design System', 'Smart TV UX', 'User Research']],

  // === 5. VNPT (4) ===
  ['comp_vnpt', 'Giám đốc Khối Trí tuệ Nhân tạo', 'Trí tuệ nhân tạo & Dữ liệu', 'Hà Nội', 'Đống Đa · Huỳnh Thúc Kháng', 'Giám đốc / Director', 'hybrid', 120, 180, ['AI Platform', 'GovTech', 'LLM', 'Business Development'], true],
  ['comp_vnpt', 'Trưởng phòng Kiến trúc Cloud & Nền tảng Số', 'Công nghệ thông tin', 'Đà Nẵng', 'Hải Châu · Công viên Phần mềm', 'Trưởng phòng / Head', 'hybrid', 75, 115, ['OpenStack', 'Kubernetes', 'Multi-Cloud', 'Architecture']],
  ['comp_vnpt', 'Trưởng phòng Quản trị Sản phẩm Tài chính Số', 'Quản trị Sản phẩm', 'Nghệ An', 'TP. Vinh · KCN VSIP Nghệ An', 'Trưởng phòng / Head', 'onsite', 60, 92, ['Mobile Money', 'Payments', 'Regulatory', 'KPI']],
  ['comp_vnpt', 'Lead Data Engineer', 'Trí tuệ nhân tạo & Dữ liệu', 'Cần Thơ', 'Cái Răng · Khu CNTT tập trung', 'Trưởng nhóm / Lead', 'hybrid', 48, 72, ['Spark', 'Kafka', 'Data Lakehouse', 'Python']],

  // === 6. VIETNAM AIRLINES (4) ===
  ['comp_vietnam_airlines', 'Chief Digital Officer', 'Công nghệ thông tin', 'Hà Nội', 'Long Biên · Nguyễn Sơn', 'C-Level / Tổng Giám đốc', 'onsite', 160, 250, ['Digital Transformation', 'Aviation Tech', 'Cloud', 'Cybersecurity'], true],
  ['comp_vietnam_airlines', 'Giám đốc Thương mại & Doanh thu Vùng Nam Bộ', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'Tân Bình · Sân bay Tân Sơn Nhất', 'Giám đốc / Director', 'onsite', 110, 170, ['Revenue Management', 'Aviation', 'B2B Partnerships', 'P&L']],
  ['comp_vietnam_airlines', 'Trưởng phòng Marketing Quốc tế & Hội viên', 'Marketing & Tăng trưởng', 'Khánh Hòa', 'Nha Trang · Khu vực Cam Ranh', 'Trưởng phòng / Head', 'hybrid', 68, 105, ['Loyalty Program', 'CRM', 'Brand Marketing', 'Analytics']],
  ['comp_vietnam_airlines', 'Trưởng nhóm Phân tích Doanh thu Đường bay', 'Trí tuệ nhân tạo & Dữ liệu', 'Hà Nội', 'Long Biên · Nguyễn Sơn', 'Trưởng nhóm / Lead', 'hybrid', 46, 68, ['Python', 'SQL', 'Pricing Model', 'Tableau']],

  // === 7. UNILEVER VIETNAM (4) ===
  ['comp_unilever_vn', 'General Manager, Personal Care', 'Marketing & Tăng trưởng', 'TP. Hồ Chí Minh', 'Phú Mỹ Hưng · Quận 7', 'C-Level / Tổng Giám đốc', 'hybrid', 200, 310, ['General Management', 'P&L', 'Brand Portfolio', 'FMCG'], true],
  ['comp_unilever_vn', 'Country Human Resources Director', 'Quản trị Sản phẩm', 'TP. Hồ Chí Minh', 'Phú Mỹ Hưng · Quận 7', 'Giám đốc / Director', 'hybrid', 135, 205, ['CHRO', 'Talent Strategy', 'Culture', 'Total Rewards']],
  ['comp_unilever_vn', 'Head of eCommerce & D2C Growth', 'Marketing & Tăng trưởng', 'Bắc Ninh', 'KCN VSIP Bắc Ninh · Từ Sơn', 'Trưởng phòng / Head', 'hybrid', 85, 125, ['eCommerce', 'Performance Marketing', 'Marketplace', 'P&L']],
  ['comp_unilever_vn', 'Digital Experience Design Lead', 'Thiết kế Sản phẩm (UI/UX)', 'Bình Dương', 'KCN Việt Nam - Singapore (VSIP I)', 'Trưởng nhóm / Lead', 'hybrid', 48, 72, ['UX Research', 'Conversion Design', 'Figma', 'Omnichannel']],

  // === 8. NESTLÉ VIETNAM (4) ===
  ['comp_nestle_vn', 'Chief Financial Officer', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 1 · Empress Tower', 'C-Level / Tổng Giám đốc', 'hybrid', 190, 290, ['CFO', 'FP&A', 'Audit', 'Tax Strategy', 'Board Reporting'], true],
  ['comp_nestle_vn', 'Supply Chain & Manufacturing Director', 'Quản trị Sản phẩm', 'Đồng Nai', 'KCN Amata · Biên Hòa', 'Giám đốc / Director', 'onsite', 130, 195, ['Supply Chain', 'SAP', 'Logistics', 'ESG Sustainability'], true],
  ['comp_nestle_vn', 'Head of Factory Engineering', 'Công nghệ thông tin', 'Hưng Yên', 'KCN Thăng Long II · Mỹ Hào', 'Trưởng phòng / Head', 'onsite', 80, 120, ['Automation', 'Industry 4.0', 'Lean Six Sigma', 'Safety']],
  ['comp_nestle_vn', 'Data Platform Lead', 'Trí tuệ nhân tạo & Dữ liệu', 'TP. Hồ Chí Minh', 'Quận 1 · Empress Tower', 'Trưởng nhóm / Lead', 'hybrid', 52, 78, ['Azure', 'Databricks', 'PowerBI', 'Python']],

  // === 9. HEINEKEN VIETNAM (4) ===
  ['comp_heineken_vn', 'National Sales Director', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'Quận 1 · Vietcombank Tower', 'Giám đốc / Director', 'onsite', 145, 220, ['Route to Market', 'Sales Leadership', 'P&L', 'FMCG'], true],
  ['comp_heineken_vn', 'Head of Digital & Technology', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Quận 1 · Vietcombank Tower', 'Giám đốc / Director', 'hybrid', 125, 185, ['Enterprise IT', 'B2B Platform', 'Data Analytics', 'Cybersecurity']],
  ['comp_heineken_vn', 'Brewery Operations Manager', 'Quản trị Sản phẩm', 'Bà Rịa - Vũng Tàu', 'KCN Mỹ Xuân A · Phú Mỹ', 'Trưởng phòng / Head', 'onsite', 78, 118, ['Plant Management', 'TPM', 'ESG Zero Waste', 'KPI']],
  ['comp_heineken_vn', 'B2B Digital Product Lead', 'Quản trị Sản phẩm', 'Đà Nẵng', 'KCN Hòa Khánh · Liên Chiểu', 'Trưởng nhóm / Lead', 'hybrid', 50, 75, ['Product Discovery', 'Agile', 'B2B Ordering', 'SQL']],

  // === 10. SUNTORY PEPSICO (4) ===
  ['comp_suntory_pepsico', 'Regional Commercial Director - North', 'Kinh doanh & B2B Sales', 'Bắc Ninh', 'KCN Yên Phong · Bắc Ninh', 'Giám đốc / Director', 'onsite', 130, 195, ['Regional P&L', 'Distribution', 'Team Leadership', 'FMCG']],
  ['comp_suntory_pepsico', 'Head of Integrated Growth Marketing', 'Marketing & Tăng trưởng', 'TP. Hồ Chí Minh', 'Quận 1 · Sheraton Center', 'Giám đốc / Director', 'hybrid', 110, 165, ['Integrated Marketing', 'Digital Ads', 'Brand Equity', 'ROI']],
  ['comp_suntory_pepsico', 'Plant Finance & FP&A Manager', 'Tài chính & Fintech', 'Long An', 'KCN Hựu Thạnh · Đức Hòa', 'Trưởng phòng / Head', 'onsite', 70, 105, ['FP&A', 'Cost Accounting', 'SAP', 'Variance Analysis']],
  ['comp_suntory_pepsico', 'Application Engineering Lead', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Quận 1 · Sheraton Center', 'Trưởng nhóm / Lead', 'hybrid', 48, 74, ['Node.js', 'React', 'Azure', 'CI/CD']],

  // === 11. SABECO (4) ===
  ['comp_sabeco', 'Phó Tổng Giám đốc Kinh doanh & Tiếp thị', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'Quận 1 · Vincom Center', 'C-Level / Tổng Giám đốc', 'onsite', 185, 280, ['CCO', 'National Distribution', 'Brand Turnaround', 'P&L'], true],
  ['comp_sabeco', 'Giám đốc Kiểm soát Nội bộ & Tài chính', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 1 · Vincom Center', 'Giám đốc / Director', 'onsite', 115, 175, ['Internal Audit', 'Financial Control', 'IFRS', 'Compliance']],
  ['comp_sabeco', 'Trưởng phòng Chuyển đổi Số ERP', 'Công nghệ thông tin', 'Bình Dương', 'KCN Mỹ Phước III · Bến Cát', 'Trưởng phòng / Head', 'onsite', 78, 118, ['SAP', 'Change Management', 'BI', 'Supply Chain Tech']],
  ['comp_sabeco', 'Trưởng nhóm Phân tích Thị trường Miền Trung', 'Trí tuệ nhân tạo & Dữ liệu', 'Nghệ An', 'KCN Bắc Vinh · TP. Vinh', 'Trưởng nhóm / Lead', 'hybrid', 45, 68, ['Market Research', 'SQL', 'PowerBI', 'FMCG']],

  // === 12. CHỨNG KHOÁN SSI (4) ===
  ['comp_ssi', 'Chief Technology Officer', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Quận 1 · Nguyễn Huệ', 'C-Level / Tổng Giám đốc', 'onsite', 180, 280, ['Core Trading', 'Low Latency', 'Cybersecurity', 'Cloud Architecture'], true],
  ['comp_ssi', 'Investment Banking Director', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 1 · Nguyễn Huệ', 'Giám đốc / Director', 'onsite', 140, 230, ['M&A', 'IPO', 'ECM/DCM', 'Valuation', 'CFA'], true],
  ['comp_ssi', 'Head of Quantitative Research & AI', 'Trí tuệ nhân tạo & Dữ liệu', 'Hà Nội', 'Hoàn Kiếm · Ngô Quyền', 'Trưởng phòng / Head', 'hybrid', 90, 140, ['Python', 'Quantitative Finance', 'ML', 'Risk Modeling']],
  ['comp_ssi', 'Trưởng nhóm Thiết kế Nền tảng Giao dịch', 'Thiết kế Sản phẩm (UI/UX)', 'Hải Phòng', 'Hồng Bàng · Trung tâm', 'Trưởng nhóm / Lead', 'hybrid', 50, 78, ['Fintech UX', 'Design System', 'Figma', 'Trading UI']],

  // === 13. VPBANK (4) ===
  ['comp_vpbank', 'VP of Digital Banking & AI', 'Tài chính & Fintech', 'Hà Nội', 'Đống Đa · 89 Láng Hạ', 'Giám đốc / Director', 'hybrid', 145, 225, ['Digital Banking', 'AI Personalization', 'P&L', 'Credit Tech'], true],
  ['comp_vpbank', 'Giám đốc Quản trị Rủi ro Tín dụng', 'Tài chính & Fintech', 'Hà Nội', 'Đống Đa · 89 Láng Hạ', 'Giám đốc / Director', 'onsite', 130, 195, ['Basel III', 'Credit Risk', 'Fraud Analytics', 'Governance']],
  ['comp_vpbank', 'Head of Enterprise Architecture', 'Công nghệ thông tin', 'Đà Nẵng', 'Hải Châu · Nguyễn Văn Linh', 'Trưởng phòng / Head', 'hybrid', 95, 145, ['Microservices', 'Kafka', 'AWS', 'Core Banking']],
  ['comp_vpbank', 'Trưởng nhóm Sản phẩm Thẻ & Thanh toán', 'Quản trị Sản phẩm', 'TP. Hồ Chí Minh', 'Quận 1 · Saigon Centre', 'Trưởng nhóm / Lead', 'hybrid', 55, 82, ['Card Issuing', 'Payment Gateway', 'Growth', 'SQL']],

  // === 14. ACB (4) ===
  ['comp_acb', 'Chief Data Officer', 'Trí tuệ nhân tạo & Dữ liệu', 'TP. Hồ Chí Minh', 'Quận 3 · Nguyễn Thị Minh Khai', 'C-Level / Tổng Giám đốc', 'hybrid', 170, 260, ['CDO', 'Enterprise Data', 'AI Governance', 'Cloud Data'], true],
  ['comp_acb', 'Giám đốc Khách hàng Doanh nghiệp Lớn', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'Quận 3 · Nguyễn Thị Minh Khai', 'Giám đốc / Director', 'onsite', 120, 185, ['Corporate Credit', 'Relationship Management', 'Trade Finance']],
  ['comp_acb', 'Trưởng phòng Trải nghiệm Số', 'Thiết kế Sản phẩm (UI/UX)', 'Hà Nội', 'Ba Đình · Phan Chu Trinh', 'Trưởng phòng / Head', 'hybrid', 78, 118, ['Design Leadership', 'Banking UX', 'Design Ops', 'Research']],
  ['comp_acb', 'Mobile Engineering Lead', 'Công nghệ thông tin', 'Cần Thơ', 'Ninh Kiều · Đại lộ Hòa Bình', 'Trưởng nhóm / Lead', 'hybrid', 55, 85, ['iOS', 'Android', 'Flutter', 'Security']],

  // === 15. SACOMBANK (3) ===
  ['comp_sacombank', 'Giám đốc Khu vực Miền Đông Nam Bộ', 'Tài chính & Fintech', 'Đồng Nai', 'Biên Hòa · KCN Biên Hòa II', 'Giám đốc / Director', 'onsite', 100, 155, ['Branch P&L', 'Credit Portfolio', 'Sales Management', 'Compliance']],
  ['comp_sacombank', 'Trưởng phòng Tiếp thị Số & Tăng trưởng', 'Marketing & Tăng trưởng', 'TP. Hồ Chí Minh', 'Quận 3 · Nam Kỳ Khởi Nghĩa', 'Trưởng phòng / Head', 'onsite', 68, 102, ['Digital Banking Mkt', 'CRM', 'Performance Ads', 'Brand']],
  ['comp_sacombank', 'Trưởng nhóm Quản trị Dữ liệu Khách hàng', 'Trí tuệ nhân tạo & Dữ liệu', 'Long An', 'Bến Lức · KCN Thuận Đạo', 'Trưởng nhóm / Lead', 'hybrid', 46, 70, ['SQL', 'CDP', 'Segmentation', 'PowerBI']],

  // === 16. HDBANK (3) ===
  ['comp_hdbank', 'Giám đốc Tài trợ Dự án & Năng lượng Xanh', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 1 · 25Bis Nguyễn Thị Minh Khai', 'Giám đốc / Director', 'onsite', 115, 175, ['Green Finance', 'Project Finance', 'Structured Debt', 'ESG']],
  ['comp_hdbank', 'Trưởng phòng Sản phẩm Ngân hàng Số', 'Quản trị Sản phẩm', 'Thanh Hóa', 'KKT Nghi Sơn · TP. Thanh Hóa', 'Trưởng phòng / Head', 'hybrid', 75, 115, ['Fintech Product', 'Onboarding', 'Retention', 'Agile']],
  ['comp_hdbank', 'Cybersecurity Operations Lead', 'Công nghệ thông tin', 'Hà Nội', 'Hoàn Kiếm · Lý Thường Kiệt', 'Trưởng nhóm / Lead', 'hybrid', 52, 78, ['SIEM', 'PCI-DSS', 'PenTest', 'Cloud Security']],

  // === 17. VIB (3) ===
  ['comp_vib', 'VP of Cards & Growth Strategy', 'Marketing & Tăng trưởng', 'TP. Hồ Chí Minh', 'Quận 1 · Sailing Tower', 'Giám đốc / Director', 'hybrid', 130, 195, ['Card Strategy', 'Lifecycle Marketing', 'P&L', 'Analytics'], true],
  ['comp_vib', 'Head of Core Backend Engineering', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Quận 1 · Sailing Tower', 'Trưởng phòng / Head', 'hybrid', 88, 135, ['Java', '.NET Core', 'Kubernetes', 'High Availability']],
  ['comp_vib', 'Lead Data Scientist', 'Trí tuệ nhân tạo & Dữ liệu', 'Hải Dương', 'TP. Hải Dương · KCN Đại An', 'Trưởng nhóm / Lead', 'hybrid', 58, 88, ['Python', 'Credit Scoring', 'XGBoost', 'MLOps']],

  // === 18. COTECCONS (4) ===
  ['comp_coteccons', 'Tổng Giám đốc Khối Hạ tầng & Công nghiệp', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'Bình Thạnh · Điện Biên Phủ', 'C-Level / Tổng Giám đốc', 'onsite', 200, 320, ['General Director', 'Construction P&L', 'Bidding', 'Stakeholders'], true],
  ['comp_coteccons', 'Giám đốc Điều hành Dự án FDI', 'Quản trị Sản phẩm', 'Bình Dương', 'KCN VSIP III · Tân Uyên', 'Giám đốc / Director', 'onsite', 110, 165, ['EPC Management', 'Cost Control', 'HSE', 'FDI Projects'], true],
  ['comp_coteccons', 'Trưởng phòng Đấu thầu & Chiến lược Giá', 'Tài chính & Fintech', 'Thanh Hóa', 'KKT Nghi Sơn · Nghi Sơn', 'Trưởng phòng / Head', 'onsite', 68, 102, ['Cost Estimation', 'Contract Law', 'Procurement', 'Bidding']],
  ['comp_coteccons', 'BIM Digital Engineering Lead', 'Công nghệ thông tin', 'Hà Nội', 'Cầu Giấy · Duy Tân', 'Trưởng nhóm / Lead', 'hybrid', 46, 70, ['BIM', 'Revit', 'Digital Twin', 'Project Tech']],

  // === 19. SUN GROUP (4) ===
  ['comp_sungroup', 'Tổng Giám đốc Vận hành Quần thể Nghỉ dưỡng', 'Kinh doanh & B2B Sales', 'Đà Nẵng', 'Sơn Trà · InterContinental Peninsula', 'C-Level / Tổng Giám đốc', 'onsite', 175, 270, ['Hospitality P&L', 'Luxury Operations', 'Leadership', 'Revenue'], true],
  ['comp_sungroup', 'Giám đốc Marketing & Truyền thông Điểm đến', 'Marketing & Tăng trưởng', 'Quảng Ninh', 'Hạ Long · Sun World Complex', 'Giám đốc / Director', 'onsite', 115, 175, ['Destination Branding', 'PR', 'Event Strategy', 'Digital']],
  ['comp_sungroup', 'Trưởng phòng Thiết kế Kiến trúc & Trải nghiệm', 'Thiết kế Sản phẩm (UI/UX)', 'Khánh Hòa', 'Nha Trang · KKT Vân Phong', 'Trưởng phòng / Head', 'onsite', 78, 120, ['Spatial UX', 'Design Management', 'Master Planning', '3D']],
  ['comp_sungroup', 'Trưởng nhóm Sản phẩm Đặt phòng Trực tuyến', 'Quản trị Sản phẩm', 'Hà Nội', 'Hoàn Kiếm · Sun City', 'Trưởng nhóm / Lead', 'hybrid', 48, 74, ['Booking Funnel', 'Analytics', 'UX', 'Agile']],

  // === 20. REE CORPORATION (4) ===
  ['comp_ree', 'Giám đốc Đầu tư Năng lượng Tái tạo', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Tân Bình · e.town Campus', 'Giám đốc / Director', 'onsite', 120, 185, ['Renewable Energy', 'Project Valuation', 'M&A', 'Financial Modeling']],
  ['comp_ree', 'Giám đốc Kinh doanh Văn phòng Hạng A', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'Tân Bình · e.town Campus', 'Giám đốc / Director', 'onsite', 95, 145, ['Commercial Real Estate', 'B2B Leasing', 'Tenant Relations', 'P&L']],
  ['comp_ree', 'Trưởng phòng Quản lý Dự án Điện gió', 'Quản trị Sản phẩm', 'Bình Định', 'Quy Nhơn · KKT Nhơn Hội', 'Trưởng phòng / Head', 'onsite', 68, 102, ['PMP', 'Wind/Solar', 'EPC', 'Vendor Management']],
  ['comp_ree', 'Trưởng nhóm Vận hành Hệ thống SCADA & IoT', 'Công nghệ thông tin', 'Bà Rịa - Vũng Tàu', 'KCN Đông Xuyên · Vũng Tàu', 'Trưởng nhóm / Lead', 'hybrid', 46, 70, ['SCADA', 'IoT', 'Cloud Monitoring', 'Python']],

  // === 21. GELEX GROUP (4) ===
  ['comp_gelex', 'Tổng Giám đốc Công ty Thành viên Công nghiệp', 'Kinh doanh & B2B Sales', 'Hà Nội', 'Hai Bà Trưng · Lê Đại Hành', 'C-Level / Tổng Giám đốc', 'onsite', 190, 300, ['CEO', 'Industrial P&L', 'Restructuring', 'Board Governance'], true],
  ['comp_gelex', 'Giám đốc Chiến lược & M&A Tập đoàn', 'Tài chính & Fintech', 'Hà Nội', 'Hai Bà Trưng · Lê Đại Hành', 'Giám đốc / Director', 'onsite', 135, 210, ['M&A', 'Corporate Strategy', 'Due Diligence', 'Investment']],
  ['comp_gelex', 'Trưởng phòng Điều hành Nhà máy Thiết bị điện', 'Quản trị Sản phẩm', 'Thái Nguyên', 'KCN Yên Bình · Phổ Yên', 'Trưởng phòng / Head', 'onsite', 72, 110, ['Manufacturing Ops', 'ISO 9001', 'Lean', 'Cost Optimization']],
  ['comp_gelex', 'Trưởng nhóm Quản trị Hệ thống Tài chính', 'Trí tuệ nhân tạo & Dữ liệu', 'Hải Dương', 'KCN Phúc Điền · Cẩm Giàng', 'Trưởng nhóm / Lead', 'hybrid', 48, 72, ['PowerBI', 'SQL', 'Consolidation', 'SAP']],

  // === 22. BE GROUP (4) ===
  ['comp_begroup', 'VP of Product', 'Quản trị Sản phẩm', 'TP. Hồ Chí Minh', 'Quận 3 · Lim Tower 2', 'Giám đốc / Director', 'hybrid', 135, 205, ['SuperApp', 'Marketplace', 'Retention', 'OKRs', 'Data'], true],
  ['comp_begroup', 'VP of Engineering', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Quận 3 · Lim Tower 2', 'Giám đốc / Director', 'hybrid', 140, 215, ['Distributed Systems', 'Golang', 'Kubernetes', 'Org Scaling'], true],
  ['comp_begroup', 'Head of Growth & Retention', 'Marketing & Tăng trưởng', 'Hà Nội', 'Cầu Giấy · Keangnam Landmark', 'Trưởng phòng / Head', 'hybrid', 82, 125, ['CAC/LTV', 'CRM Automation', 'Performance Ads', 'Experimentation']],
  ['comp_begroup', 'Senior Design Lead', 'Thiết kế Sản phẩm (UI/UX)', 'Remote toàn quốc', 'Điều hành Linh hoạt Toàn quốc', 'Trưởng nhóm / Lead', 'remote', 50, 76, ['Mobile UX', 'Design System', 'Figma', 'Prototyping']],

  // === 23. GEMADEPT (4) ===
  ['comp_gemadept', 'Phó Tổng Giám đốc Khai thác Cảng & Logistics', 'Quản trị Sản phẩm', 'TP. Hồ Chí Minh', 'Quận 1 · Lê Thánh Tôn', 'C-Level / Tổng Giám đốc', 'onsite', 165, 260, ['Port Operations', 'Cold Chain', 'Digital Logistics', 'P&L'], true],
  ['comp_gemadept', 'Giám đốc Cảng & Điều vận Miền Bắc', 'Kinh doanh & B2B Sales', 'Hải Phòng', 'KCN Nam Đình Vũ · Hải An', 'Giám đốc / Director', 'onsite', 115, 175, ['Deep-Sea Port', 'Shipping Lines', 'Key Accounts', 'B2B'], true],
  ['comp_gemadept', 'Trưởng phòng Chuyển đổi Số Cảng thông minh', 'Công nghệ thông tin', 'Bà Rịa - Vũng Tàu', 'Cảng Gemalink · Cái Mép', 'Trưởng phòng / Head', 'onsite', 78, 118, ['TOS', 'Automation', 'AI Vision', 'Cloud']],
  ['comp_gemadept', 'Trưởng nhóm Tối ưu Dữ liệu Chuỗi cung ứng', 'Trí tuệ nhân tạo & Dữ liệu', 'Đà Nẵng', 'Sơn Trà · Cảng Tiên Sa', 'Trưởng nhóm / Lead', 'hybrid', 46, 70, ['SQL', 'Operations Research', 'Python', 'Forecasting']],

  // === 24. FPT RETAIL (4) ===
  ['comp_frt', 'Giám đốc Vận hành Chuỗi Nhà thuốc Toàn quốc', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'Quận 4 · 261 Khánh Hội', 'Giám đốc / Director', 'onsite', 120, 185, ['Multi-Store Ops', 'Expansion', 'P&L', 'Healthcare Retail'], true],
  ['comp_frt', 'Giám đốc Trải nghiệm & Tăng trưởng Số', 'Marketing & Tăng trưởng', 'Hà Nội', 'Cầu Giấy · Duy Tân', 'Giám đốc / Director', 'hybrid', 105, 160, ['Omnichannel', 'Loyalty', 'CRM', 'Performance Marketing']],
  ['comp_frt', 'Trưởng phòng Dữ liệu & Dự báo Tồn kho', 'Trí tuệ nhân tạo & Dữ liệu', 'Nghệ An', 'TP. Vinh · Trung tâm Vận hành', 'Trưởng phòng / Head', 'hybrid', 75, 115, ['Demand Forecasting', 'ML', 'Python', 'Retail Tech']],
  ['comp_frt', 'Trưởng nhóm Sản phẩm Y tế Số', 'Quản trị Sản phẩm', 'Cần Thơ', 'Ninh Kiều · Trung tâm ĐBSCL', 'Trưởng nhóm / Lead', 'hybrid', 50, 76, ['HealthTech', 'Telemedicine', 'UX', 'Agile']],

  // === 25. VINACAPITAL (4) ===
  ['comp_vinacapital', 'Managing Director, Private Equity', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 1 · Sun Wah Tower', 'C-Level / Tổng Giám đốc', 'onsite', 220, 350, ['Private Equity', 'Deal Sourcing', 'Board Seat', 'Exit Strategy'], true],
  ['comp_vinacapital', 'Portfolio Management Director', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 1 · Sun Wah Tower', 'Giám đốc / Director', 'onsite', 145, 225, ['Equity Research', 'Asset Management', 'CFA', 'Risk']],
  ['comp_vinacapital', 'Head of Equity Research', 'Tài chính & Fintech', 'Hà Nội', 'Hoàn Kiếm · Metropole Centre', 'Trưởng phòng / Head', 'hybrid', 90, 140, ['Valuation', 'Macro Analysis', 'Financial Modeling', 'English']],
  ['comp_vinacapital', 'Investor Portal UX Lead', 'Thiết kế Sản phẩm (UI/UX)', 'TP. Hồ Chí Minh', 'Quận 1 · Sun Wah Tower', 'Trưởng nhóm / Lead', 'hybrid', 48, 74, ['Design System', 'Data Viz', 'Figma', 'Web App']],

  // === 26. SHOPEE VIETNAM (4) ===
  ['comp_shopee_vn', 'Head of Commercial Strategy', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'Quận 1 · Saigon Centre', 'Giám đốc / Director', 'hybrid', 135, 210, ['Marketplace P&L', 'Category Management', 'Pricing', 'Analytics'], true],
  ['comp_shopee_vn', 'SPX Express Sorting Hub Director', 'Quản trị Sản phẩm', 'Bắc Ninh', 'KCN VSIP Bắc Ninh · Hub Tự động', 'Giám đốc / Director', 'onsite', 120, 180, ['Last-Mile Logistics', 'SLA', 'Network Planning', 'Scale'], true],
  ['comp_shopee_vn', 'Head of Performance Marketing', 'Marketing & Tăng trưởng', 'Hà Nội', 'Ba Đình · Capital Place', 'Trưởng phòng / Head', 'hybrid', 85, 130, ['Paid Media', 'Attribution', 'ROAS', 'Team Management']],
  ['comp_shopee_vn', 'Trust & Safety Analytics Lead', 'Trí tuệ nhân tạo & Dữ liệu', 'Remote toàn quốc', 'Điều hành Linh hoạt Toàn quốc', 'Trưởng nhóm / Lead', 'remote', 55, 85, ['SQL', 'Python', 'Fraud Detection', 'Risk Rules']],
];

function isEnglishTitle(title: string): boolean {
  return !/[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i.test(title);
}

function buildExecDescription(companyName: string, title: string, level: string, district: string, location: string, skills: string[]): string {
  if (isEnglishTitle(title)) {
    return `${companyName} is seeking an accomplished ${title} (${level}) based in ${district}, ${location}. You will drive strategic execution, own measurable business or technical outcomes, and lead high-performing cross-functional teams at national scale.\n\nCore expertise: ${skills.join(', ')}. Direct collaboration with Executive Leadership and regional operations.`;
  }
  return `${companyName} tuyển dụng vị trí ${title} (${level}) làm việc tại ${district}, ${location}. Bạn sẽ trực tiếp hoạch định chiến lược, chịu trách nhiệm mục tiêu tăng trưởng/vận hành và dẫn dắt đội ngũ liên phòng ban quy mô lớn.\n\nTrọng tâm chuyên môn: ${skills.join(', ')}. Làm việc trực tiếp với Ban Điều hành và các đơn vị thành viên trên toàn quốc.`;
}

function buildExecRequirements(title: string, level: string, skills: string[]): string[] {
  const en = isEnglishTitle(title);
  if (en) {
    const years =
      level === 'C-Level / Tổng Giám đốc'
        ? '10–15+ years of experience with at least 5 years in C-suite or P&L executive leadership'
        : level === 'Giám đốc / Director'
        ? '8–12+ years of experience with 3–5+ years leading departments or business units'
        : level === 'Trưởng phòng / Head'
        ? '5–8+ years of domain experience with 2+ years managing high-output teams'
        : '4–6+ years of hands-on experience mentoring teams of 5–12 specialists';
    return [
      years,
      `Proven track record in ${skills.slice(0, 4).join(', ')}`,
      'Strong data-driven decision making, executive communication, and stakeholder alignment',
      'Fluent English and Vietnamese business communication',
    ];
  }
  const years =
    level === 'C-Level / Tổng Giám đốc'
      ? 'Tối thiểu 10–15 năm kinh nghiệm, trong đó ít nhất 5 năm điều hành cấp cao / P&L'
      : level === 'Giám đốc / Director'
      ? 'Tối thiểu 8–12 năm kinh nghiệm với ít nhất 3–5 năm quản lý cấp Giám đốc / Khối'
      : level === 'Trưởng phòng / Head'
      ? 'Tối thiểu 5–8 năm kinh nghiệm chuyên môn và 2+ năm quản lý đội ngũ phòng ban'
      : 'Tối thiểu 4–6 năm kinh nghiệm chuyên sâu và dẫn dắt nhóm 5–12 nhân sự';
  return [
    years,
    `Thành thạo chuyên môn và tư duy chiến lược về: ${skills.slice(0, 4).join(', ')}`,
    'Bản lĩnh lãnh đạo, ra quyết định dựa trên dữ liệu và thuyết phục cấp điều hành',
    'Giao tiếp tiếng Anh công việc tốt khi làm việc với đối tác quốc tế',
  ];
}

function buildExecBenefits(title: string, level: string, salaryLabel: string): string[] {
  if (isEnglishTitle(title)) {
    const bonus =
      level === 'C-Level / Tổng Giám đốc' || level === 'Giám đốc / Director'
        ? 'Performance bonus and ESOP/LTI package aligned with annual P&L targets'
        : '13th-month salary plus quarterly performance incentives';
    return [
      `Competitive compensation: ${salaryLabel} Gross`,
      bonus,
      'Premium international healthcare coverage for executive and dependents',
      'Executive relocation support (for industrial hubs), training budget & leadership forums',
    ];
  }
  const bonusNote =
    level === 'C-Level / Tổng Giám đốc' || level === 'Giám đốc / Director'
      ? 'Gói cổ phiếu thưởng ESOP / thưởng hiệu suất theo kết quả P&L hàng năm'
      : 'Lương tháng 13 + thưởng KPI quý/năm minh bạch theo đóng góp';
  return [
    `Thu nhập cạnh tranh: ${salaryLabel} Gross (thỏa thuận theo năng lực)`,
    bonusNote,
    'Bảo hiểm sức khỏe quốc tế hạng cao cấp cho bản thân và gia đình',
    'Hỗ trợ xe đưa đón / nhà ở chuyên gia tại khu công nghiệp & ngân sách đào tạo Executive',
  ];
}

export const EXECUTIVE_JOBS: Job[] = EXEC_JOB_SPECS.map((spec, idx) => {
  const [companyId, title, category, location, district, level, workMode, salaryMin, salaryMax, skills, isUrgent] = spec;
  const company = COMPANY_MAP.get(companyId)!;
  const coords = REGION_COORDS[location] || REGION_COORDS['TP. Hồ Chí Minh'];
  const jitterLat = ((idx % 7) - 3) * 0.007;
  const jitterLng = ((idx % 5) - 2) * 0.008;
  const salaryLabel = `${salaryMin} - ${salaryMax} triệu VNĐ`;
  const referralBonusVnd =
    level === 'C-Level / Tổng Giám đốc'
      ? 50000000
      : level === 'Giám đốc / Director'
      ? 35000000
      : level === 'Trưởng phòng / Head'
      ? 20000000
      : 12000000;

  return {
    id: `exec_job_${String(idx + 1).padStart(3, '0')}`,
    employerId: company.ownerId,
    companyId: company.id,
    companyName: company.name,
    title,
    category,
    location,
    district,
    lat: Number((coords.lat + jitterLat).toFixed(4)),
    lng: Number((coords.lng + jitterLng).toFixed(4)),
    referralBonusVnd,
    workMode,
    level,
    salaryMin,
    salaryMax,
    salaryLabel,
    description: buildExecDescription(company.name, title, level, district, location, skills),
    requirements: buildExecRequirements(title, level, skills),
    benefits: buildExecBenefits(title, level, salaryLabel),
    skills: skills.slice(0, 15),
    status: 'active',
    isUrgent: Boolean(isUrgent),
    isFeatured: level === 'C-Level / Tổng Giám đốc' || (level === 'Giám đốc / Director' && idx % 2 === 0),
    applicantsCount: 4 + (idx % 19),
    viewsCount: 420 + (idx % 15) * 85,
    deadline: idx % 3 === 0 ? '31/01/2027' : idx % 3 === 1 ? '15/02/2027' : '28/02/2027',
    responseRatePct: 90 + (idx % 9),
    avgResponseHours: 8 + (idx % 18),
    postedDaysAgo: 1 + (idx % 10),
    marketSalaryDeltaPct: 12 + (idx % 18),
    taxVerifiedCompany: true,
  };
});

export const EXECUTIVE_JOB_OFFICIAL_URLS: Record<string, { source: string; url: string }> =
  EXECUTIVE_JOBS.reduce<Record<string, { source: string; url: string }>>((acc, job) => {
    const company = COMPANY_MAP.get(job.companyId);
    if (company?.website) {
      acc[job.id] = { source: 'Careers', url: company.website };
    }
    return acc;
  }, {});
