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

interface Batch3CompanySeed {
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

const RAW_BATCH3_COMPANIES: Batch3CompanySeed[] = [
  {
    id: 'comp_samsung_vn', ownerId: 'seed_emp_samsung', name: 'Samsung Vietnam',
    industry: 'Điện tử · Bán dẫn & R&D Toàn cầu', size: '90.000+ nhân sự',
    location: 'Bắc Ninh · Thái Nguyên · Hà Nội · TP. Hồ Chí Minh',
    website: 'https://samsungcareers.com.vn',
    description: 'Tổ hợp sản xuất thiết bị điện tử, màn hình, pin và trung tâm R&D lớn nhất của Tập đoàn Samsung tại Đông Nam Á.',
    culture: 'Kỷ luật chuẩn quốc tế, đầu tư mạnh vào R&D, xe đưa đón miễn phí và chế độ phúc lợi toàn diện.',
    cover: 'techCampus', taxCode: '2300325764', license: 'GPKD-BN-SAMSUNG', rating: 4.7, hrRole: 'Talent Acquisition Lead', avatar: 'minh',
  },
  {
    id: 'comp_intel_vn', ownerId: 'seed_emp_intel', name: 'Intel Products Vietnam',
    industry: 'Bán dẫn · Lắp ráp & Kiểm định Chip', size: '2.800+ nhân sự',
    location: 'TP. Hồ Chí Minh · Khu Công nghệ cao',
    website: 'https://www.intel.com',
    description: 'Nhà máy lắp ráp và kiểm định vi xử lý lớn nhất toàn cầu của Tập đoàn Intel đặt tại Khu Công nghệ cao TP.HCM.',
    culture: 'An toàn phòng sạch hàng đầu, văn hóa kỹ thuật minh bạch, hỗ trợ học bổng thạc sĩ và cổ phiếu thưởng.',
    cover: 'techCampus', taxCode: '0304281570', license: 'GPKD-HCM-INTEL', rating: 4.8, hrRole: 'Technical Recruiter', avatar: 'khoa',
  },
  {
    id: 'comp_lg_vn', ownerId: 'seed_emp_lg', name: 'LG Electronics Vietnam',
    industry: 'Điện tử · Phần mềm Ô tô & R&D', size: '12.000+ nhân sự',
    location: 'Hải Phòng · Hà Nội · Đà Nẵng · TP. Hồ Chí Minh',
    website: 'https://tuyendunglge.com.vn',
    description: 'Tổ hợp sản xuất điện tử Tràng Duệ Hải Phòng cùng Trung tâm R&D Phần mềm Ô tô (LGEDV) tại Hà Nội và Đà Nẵng.',
    culture: 'Sáng tạo công nghệ xe hơi thông minh, cơ hội đào tạo tại Hàn Quốc và gói bảo hiểm cao cấp.',
    cover: 'digitalStudio', taxCode: '0201311397', license: 'GPKD-HP-LG', rating: 4.7, hrRole: 'R&D Talent Partner', avatar: 'linh',
  },
  {
    id: 'comp_foxconn_vn', ownerId: 'seed_emp_foxconn', name: 'Foxconn Vietnam',
    industry: 'Sản xuất Điện tử & Smart Factory', size: '70.000+ nhân sự',
    location: 'Bắc Giang · Bắc Ninh · Quảng Ninh · Nghệ An',
    website: 'https://recruit-vn.foxconn.com',
    description: 'Tập đoàn sản xuất linh kiện và lắp ráp thiết bị công nghệ hàng đầu thế giới với hệ thống nhà máy thông minh tại miền Bắc và miền Trung.',
    culture: 'Cơ hội thăng tiến nhanh trong ngành sản xuất công nghệ cao, hỗ trợ ký túc xá và xe đưa đón.',
    cover: 'hero', taxCode: '2400383525', license: 'GPKD-BG-FOXCONN', rating: 4.4, hrRole: 'HR Operations Manager', avatar: 'minh',
  },
  {
    id: 'comp_toyota_vn', ownerId: 'seed_emp_toyota', name: 'Toyota Motor Vietnam',
    industry: 'Sản xuất Ô tô & Di chuyển Xanh', size: '1.800+ nhân sự',
    location: 'Vĩnh Phúc · Hà Nội · TP. Hồ Chí Minh',
    website: 'https://www.toyota.com.vn',
    description: 'Liên doanh sản xuất và phân phối ô tô hàng đầu tại Việt Nam tiên phong xe Hybrid và tiêu chuẩn quản trị sản xuất TPS toàn cầu.',
    culture: 'Triết lý Kaizen cải tiến liên tục, an toàn lao động và phát triển sự nghiệp bền vững.',
    cover: 'hero', taxCode: '2500150335', license: 'GPKD-VP-TOYOTA', rating: 4.6, hrRole: 'HR Business Partner', avatar: 'khoa',
  },
  {
    id: 'comp_honda_vn', ownerId: 'seed_emp_honda', name: 'Honda Vietnam',
    industry: 'Sản xuất Ô tô · Xe máy & Điện hóa', size: '10.000+ nhân sự',
    location: 'Vĩnh Phúc · Hà Nam · Hà Nội',
    website: 'https://www.honda.com.vn/tuyen-dung',
    description: 'Thương hiệu xe máy và ô tô dẫn đầu thị trường Việt Nam với 3 nhà máy quy mô lớn tại Vĩnh Phúc và Hà Nam.',
    culture: 'Tôn trọng cá nhân, ba niềm vui và môi trường làm việc chuẩn Nhật Bản.',
    cover: 'commerceHub', taxCode: '2500150543', license: 'GPKD-VP-HONDA', rating: 4.6, hrRole: 'Talent Acquisition Specialist', avatar: 'thao',
  },
  {
    id: 'comp_prudential_vn', ownerId: 'seed_emp_prudential', name: 'Prudential Vietnam',
    industry: 'Bảo hiểm Nhân thọ & Tài chính', size: '2.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội · Đà Nẵng',
    website: 'https://www.prudential.com.vn',
    description: 'Tập đoàn bảo hiểm nhân thọ quốc tế hàng đầu với hơn 25 năm phục vụ hàng triệu gia đình Việt Nam bằng giải pháp số hóa.',
    culture: 'Linh hoạt Hybrid, phúc lợi gia đình xuất sắc và lộ trình đào tạo chuyên gia tài chính - công nghệ.',
    cover: 'fintechHq', taxCode: '0301843955', license: 'GPKD-HCM-PRU', rating: 4.7, hrRole: 'People Partner', avatar: 'linh',
  },
  {
    id: 'comp_manulife_vn', ownerId: 'seed_emp_manulife', name: 'Manulife Vietnam',
    industry: 'Bảo hiểm · Quản lý Tài sản & InsurTech', size: '1.500+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội · Cần Thơ',
    website: 'https://www.manulife.com.vn/vi/co-hoi-nghe-nghiep.html',
    description: 'Doanh nghiệp bảo hiểm nhân thọ hàng đầu đến từ Canada, dẫn đầu đổi mới số hóa quy trình bồi thường và quản lý tài sản.',
    culture: 'Làm việc tự chủ, chú trọng sức khỏe tinh thần và chương trình học bổng chuyên môn quốc tế.',
    cover: 'fintechHq', taxCode: '0301840328', license: 'GPKD-HCM-MANULIFE', rating: 4.6, hrRole: 'Senior Recruiter', avatar: 'thao',
  },
  {
    id: 'comp_baoviet', ownerId: 'seed_emp_baoviet', name: 'Tập đoàn Bảo Việt',
    industry: 'Tài chính · Bảo hiểm & Chứng khoán', size: '6.000+ nhân sự',
    location: 'Hà Nội · TP. Hồ Chí Minh · Hải Phòng · Nghệ An',
    website: 'https://www.baoviet.com.vn/tuyen-dung',
    description: 'Tập đoàn tài chính - bảo hiểm hàng đầu Việt Nam sở hữu hệ sinh thái bảo hiểm nhân thọ, phi nhân thọ, ngân hàng và quản lý quỹ.',
    culture: 'Ổn định, uy tín quốc gia kết hợp chuyển đổi số hệ thống lõi và dữ liệu khách hàng.',
    cover: 'fintechHq', taxCode: '0100111761', license: 'GPKD-HN-BAOVIET', rating: 4.5, hrRole: 'HR Strategy Lead', avatar: 'minh',
  },
  {
    id: 'comp_aia_vn', ownerId: 'seed_emp_aia', name: 'AIA Vietnam',
    industry: 'Bảo hiểm Nhân thọ & Sức khỏe Số', size: '1.400+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội · Đà Nẵng',
    website: 'https://www.aia.com.vn/vi/ve-aia/co-hoi-nghe-nghiep.html',
    description: 'Công ty bảo hiểm nhân thọ hàng đầu khu vực châu Á - Thái Bình Dương tiên phong hệ sinh thái sống khỏe AIA Vitality.',
    culture: 'Văn phòng mở chuẩn hạng A, đề cao sáng kiến số và đãi ngộ cạnh tranh.',
    cover: 'digitalStudio', taxCode: '0301980338', license: 'GPKD-HCM-AIA', rating: 4.6, hrRole: 'Talent Partner', avatar: 'linh',
  },
  {
    id: 'comp_fwd_vn', ownerId: 'seed_emp_fwd', name: 'FWD Vietnam',
    industry: 'InsurTech · Bảo hiểm Thế hệ mới', size: '1.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội',
    website: 'https://www.fwd.com.vn/vi/about-us/careers/',
    description: 'Thương hiệu bảo hiểm trẻ trung ứng dụng công nghệ số toàn diện nhằm đơn giản hóa sản phẩm và trải nghiệm khách hàng.',
    culture: 'Phẳng, năng động, đề cao sáng tạo công nghệ và trải nghiệm người dùng xuất sắc.',
    cover: 'digitalStudio', taxCode: '0305239660', license: 'GPKD-HCM-FWD', rating: 4.7, hrRole: 'Digital Hiring Lead', avatar: 'khoa',
  },
  {
    id: 'comp_deloitte_vn', ownerId: 'seed_emp_deloitte', name: 'Deloitte Vietnam',
    industry: 'Kiểm toán · Thuế & Tư vấn Chiến lược', size: '1.500+ nhân sự',
    location: 'Hà Nội · TP. Hồ Chí Minh',
    website: 'https://www2.deloitte.com/vn/en/pages/careers/careers.html',
    description: 'Hãng kiểm toán và tư vấn Big 4 hàng đầu tại Việt Nam phục vụ các tập đoàn đa quốc gia và doanh nghiệp niêm yết.',
    culture: 'Đào tạo chuẩn ACCA/CPA, cơ hội luân chuyển quốc tế và môi trường học hỏi tốc độ cao.',
    cover: 'fintechHq', taxCode: '0100112500', license: 'GPKD-HN-DELOITTE', rating: 4.6, hrRole: 'Campus & Exp Recruiter', avatar: 'thao',
  },
  {
    id: 'comp_pwc_vn', ownerId: 'seed_emp_pwc', name: 'PwC Vietnam',
    industry: 'Kiểm toán · Tư vấn M&A & Chuyển đổi số', size: '1.400+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội',
    website: 'https://www.pwc.com/vn/en/careers.html',
    description: 'Một trong bốn hãng dịch vụ chuyên nghiệp hàng đầu thế giới cung cấp dịch vụ Kiểm toán, Thuế, Tư vấn giao dịch và Công nghệ.',
    culture: 'Làm việc Hybrid linh hoạt, tài trợ chứng chỉ quốc tế và cố vấn trực tiếp bởi Partner.',
    cover: 'fintechHq', taxCode: '0300911583', license: 'GPKD-HCM-PWC', rating: 4.6, hrRole: 'Talent Acquisition Manager', avatar: 'minh',
  },
  {
    id: 'comp_kpmg_vn', ownerId: 'seed_emp_kpmg', name: 'KPMG Vietnam',
    industry: 'Kiểm toán · Tư vấn Rủi ro & ESG', size: '1.800+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội · Đà Nẵng',
    website: 'https://kpmg.com/vn/en/home/careers.html',
    description: 'Mạng lưới tư vấn toàn cầu chuyên sâu về Kiểm toán, Thuế, Tư vấn tài chính, An ninh mạng và Phát triển bền vững ESG.',
    culture: 'Đề cao chuẩn mực nghề nghiệp, làm việc nhóm gắn kết và cơ hội dự án xuyên biên giới.',
    cover: 'fintechHq', taxCode: '0300826576', license: 'GPKD-HCM-KPMG', rating: 4.6, hrRole: 'People & Culture Lead', avatar: 'linh',
  },
  {
    id: 'comp_ey_vn', ownerId: 'seed_emp_ey', name: 'EY Vietnam',
    industry: 'Kiểm toán · Thuế & Tư vấn Công nghệ', size: '1.600+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội',
    website: 'https://www.ey.com/vi_vn',
    description: 'Tập đoàn dịch vụ chuyên nghiệp toàn cầu dẫn dắt các dự án chuyển đổi tài chính, ESG và chiến lược tăng trưởng doanh nghiệp.',
    culture: 'Xây dựng môi trường làm việc tốt đẹp hơn, tôn trọng đa dạng và lộ trình thăng tiến minh bạch.',
    cover: 'techCampus', taxCode: '0300811802', license: 'GPKD-HCM-EY', rating: 4.5, hrRole: 'Recruitment Specialist', avatar: 'khoa',
  },
  {
    id: 'comp_aeon_vn', ownerId: 'seed_emp_aeon', name: 'AEON Vietnam',
    industry: 'Bán lẻ & Trung tâm Thương mại Nhật Bản', size: '5.500+ nhân sự',
    location: 'TP. Hồ Chí Minh · Bình Dương · Hải Phòng · Hà Nội',
    website: 'https://www.aeon.com.vn/',
    description: 'Nhà bán lẻ hàng đầu Nhật Bản vận hành chuỗi đại siêu thị, trung tâm mua sắm AEON Mall và thương mại điện tử đa kênh.',
    culture: 'Chuẩn dịch vụ Omotenashi Nhật Bản, chú trọng đào tạo quản lý cửa hàng và nhân sự kế cận.',
    cover: 'commerceHub', taxCode: '0311241512', license: 'GPKD-HCM-AEON', rating: 4.6, hrRole: 'Retail Talent Partner', avatar: 'thao',
  },
  {
    id: 'comp_central_retail', ownerId: 'seed_emp_central', name: 'Central Retail Vietnam',
    industry: 'Bán lẻ Đa ngành · GO! & Tops Market', size: '15.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Đồng Nai · Cần Thơ · Đà Nẵng',
    website: 'https://www.centralretail.com.vn',
    description: 'Tập đoàn bán lẻ đa ngành hàng đầu sở hữu chuỗi đại siêu thị GO!, Tops Market, Nguyễn Kim và trung tâm thương mại trên 40 tỉnh thành.',
    culture: 'Môi trường đa quốc gia cởi mở, khuyến khích đổi mới bán lẻ số và phát triển tài năng trẻ.',
    cover: 'commerceHub', taxCode: '0313367355', license: 'GPKD-HCM-CRV', rating: 4.5, hrRole: 'Corporate Recruiter', avatar: 'minh',
  },
  {
    id: 'comp_lotte_vn', ownerId: 'seed_emp_lotte', name: 'Lotte Vietnam',
    industry: 'Bán lẻ · Thực phẩm & BĐS Thương mại', size: '6.000+ nhân sự',
    location: 'Hà Nội · TP. Hồ Chí Minh · Khánh Hòa · Đồng Nai',
    website: 'https://lotte.com.vn/',
    description: 'Hệ sinh thái bán lẻ, siêu thị Lotte Mart, trung tâm thương mại Lotte Mall và thực phẩm hàng đầu từ Hàn Quốc tại Việt Nam.',
    culture: 'Chuyên nghiệp, năng động với nhiều vị trí quản lý chuỗi bán lẻ và chuyển đổi số.',
    cover: 'commerceHub', taxCode: '0304741634', license: 'GPKD-HCM-LOTTE', rating: 4.5, hrRole: 'HR Talent Lead', avatar: 'linh',
  },
  {
    id: 'comp_saigon_coop', ownerId: 'seed_emp_scoop', name: 'Saigon Co.op',
    industry: 'Bán lẻ Nội địa · Co.opmart & Finelife', size: '16.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Cần Thơ · Bình Định · Long An',
    website: 'https://www.saigonco-op.com.vn',
    description: 'Nhà bán lẻ hàng tiêu dùng hàng đầu Việt Nam với hơn 800 điểm bán gồm Co.opmart, Co.opXtra, Co.op Food và chuỗi cao cấp Finelife.',
    culture: 'Gắn bó, trách nhiệm cộng đồng và đang đẩy mạnh hiện đại hóa chuỗi cung ứng & eCommerce.',
    cover: 'commerceHub', taxCode: '0301175575', license: 'GPKD-HCM-SCOOP', rating: 4.4, hrRole: 'Recruitment Officer', avatar: 'khoa',
  },
  {
    id: 'comp_highlands', ownerId: 'seed_emp_highlands', name: 'Highlands Coffee',
    industry: 'F&B · Chuỗi Cà phê Dẫn đầu', size: '12.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội · Đà Nẵng · Khánh Hòa',
    website: 'https://www.highlandscoffee.com.vn',
    description: 'Chuỗi quán cà phê lớn nhất Việt Nam với hơn 800 cửa hàng toàn quốc và ứng dụng đặt hàng số tăng trưởng mạnh.',
    culture: 'Trẻ trung, nhiệt huyết, cơ hội thăng tiến rõ ràng từ quản lý cửa hàng đến giám đốc vùng.',
    cover: 'digitalStudio', taxCode: '0302579586', license: 'GPKD-HCM-HL', rating: 4.5, hrRole: 'People Partner F&B', avatar: 'thao',
  },
  {
    id: 'comp_goldengate', ownerId: 'seed_emp_ggg', name: 'Golden Gate Group',
    industry: 'F&B · Hệ sinh thái 22+ Thương hiệu Nhà hàng', size: '18.000+ nhân sự',
    location: 'Hà Nội · TP. Hồ Chí Minh · Hải Phòng · Quảng Ninh',
    website: 'https://ggg.com.vn',
    description: 'Tập đoàn dịch vụ ẩm thực lớn nhất Việt Nam sở hữu Gogi House, Kichi-Kichi, Manwah, Ashima và hơn 500 nhà hàng.',
    culture: 'Tốc độ, sáng tạo dịch vụ khách hàng và đầu tư mạnh vào nền tảng đặt bàn & loyalty.',
    cover: 'commerceHub', taxCode: '0102721191', license: 'GPKD-HN-GGG', rating: 4.5, hrRole: 'Employer Branding Lead', avatar: 'minh',
  },
  {
    id: 'comp_acecook_vn', ownerId: 'seed_emp_acecook', name: 'Acecook Vietnam',
    industry: 'Thực phẩm FMCG · Sản xuất Tự động hóa', size: '6.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Bắc Ninh · Hưng Yên · Đà Nẵng',
    website: 'https://acecookcareer.com/',
    description: 'Nhà sản xuất thực phẩm ăn liền hàng đầu Việt Nam với 11 nhà máy hiện đại trên cả nước đạt tiêu chuẩn an toàn Nhật Bản.',
    culture: 'Cook Happiness — ổn định, đãi ngộ tốt và chú trọng nâng cao năng lực kỹ thuật nhà máy.',
    cover: 'hero', taxCode: '0300808687', license: 'GPKD-HCM-ACECOOK', rating: 4.6, hrRole: 'Talent Acquisition Officer', avatar: 'linh',
  },
  {
    id: 'comp_th_group', ownerId: 'seed_emp_thgroup', name: 'TH Group (TH true MILK)',
    industry: 'Nông nghiệp Công nghệ cao & Đồ uống Sạch', size: '10.000+ nhân sự',
    location: 'Nghệ An · Hà Nội · TP. Hồ Chí Minh · Thanh Hóa',
    website: 'https://jobs.thgroupglobal.com/',
    description: 'Tập đoàn tiên phong nông nghiệp sạch ứng dụng công nghệ cao với cụm trang trại và nhà máy chế biến sữa chuẩn quốc tế tại Nghệ An.',
    culture: 'Phát triển bền vững, trân trọng thiên nhiên và thu hút chuyên gia công nghệ nông nghiệp.',
    cover: 'hero', taxCode: '2901053717', license: 'GPKD-NA-THGROUP', rating: 4.6, hrRole: 'HR Business Partner', avatar: 'khoa',
  },
  {
    id: 'comp_cp_vn', ownerId: 'seed_emp_cpvn', name: 'C.P. Vietnam',
    industry: 'Nông - Công nghiệp & Thực phẩm Chuỗi khép kín', size: '30.000+ nhân sự',
    location: 'Đồng Nai · Bình Dương · Long An · Tiền Giang',
    website: 'https://www.cp.com.vn/',
    description: 'Tập đoàn nông nghiệp và thực phẩm hàng đầu vận hành chuỗi giá trị khép kín Feed-Farm-Food trên toàn quốc.',
    culture: 'Ba lợi ích cho đất nước, cộng đồng và doanh nghiệp; đào tạo bài bản cho kỹ sư trẻ.',
    cover: 'commerceHub', taxCode: '3600224423', license: 'GPKD-DN-CPVN', rating: 4.5, hrRole: 'Campus Recruitment Lead', avatar: 'thao',
  },
  {
    id: 'comp_vietjet', ownerId: 'seed_emp_vietjet', name: 'Vietjet Air',
    industry: 'Hàng không Thế hệ mới & Kỹ thuật Tàu bay', size: '7.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Hà Nội · Đà Nẵng · Khánh Hòa',
    website: 'https://jobs.vietjetair.com/',
    description: 'Hãng hàng không tư nhân năng động hàng đầu khu vực với mạng bay rộng khắp châu Á - Thái Bình Dương và đội tàu bay hiện đại.',
    culture: 'Nhanh nhẹn, trẻ trung, đãi ngộ vé bay miễn phí và cơ hội làm việc môi trường quốc tế.',
    cover: 'hero', taxCode: '0102325399', license: 'GPKD-HCM-VIETJET', rating: 4.4, hrRole: 'Aviation Recruiter', avatar: 'minh',
  },
  {
    id: 'comp_dhl_vn', ownerId: 'seed_emp_dhl', name: 'DHL Vietnam',
    industry: 'Logistics Toàn cầu & Chuyển phát nhanh', size: '3.200+ nhân sự',
    location: 'TP. Hồ Chí Minh · Bắc Ninh · Bình Dương · Hải Phòng',
    website: 'https://www.dhl.com/',
    description: 'Tập đoàn logistics số 1 thế giới cung cấp giải pháp Express, Supply Chain và Forwarding xuyên biên giới tại Việt Nam.',
    culture: 'Tôn trọng, kết quả rõ ràng, đào tạo lãnh đạo logistics chuẩn quốc tế.',
    cover: 'commerceHub', taxCode: '0305109234', license: 'GPKD-HCM-DHL', rating: 4.7, hrRole: 'Regional TA Specialist', avatar: 'linh',
  },
  {
    id: 'comp_tamanh', ownerId: 'seed_emp_tamanh', name: 'Bệnh viện Đa khoa Tâm Anh',
    industry: 'Y tế · Chăm sóc Sức khỏe Công nghệ cao', size: '5.500+ nhân sự',
    location: 'Hà Nội · TP. Hồ Chí Minh',
    website: 'https://tamanhhospital.vn/',
    description: 'Hệ thống bệnh viện đa khoa cao cấp ứng dụng robot, AI chẩn đoán hình ảnh và quản trị bệnh viện số chuẩn quốc tế.',
    culture: 'Tận tâm vì người bệnh, trang thiết bị hiện đại và chế độ đãi ngộ hàng đầu ngành y tế.',
    cover: 'techCampus', taxCode: '0106171732', license: 'GPKD-HN-TAMANH', rating: 4.7, hrRole: 'Healthcare HR Partner', avatar: 'thao',
  },
  {
    id: 'comp_dhg_pharma', ownerId: 'seed_emp_dhg', name: 'Dược Hậu Giang (DHG Pharma)',
    industry: 'Dược phẩm & Sản xuất Chuẩn Japan-GMP', size: '2.900+ nhân sự',
    location: 'Cần Thơ · TP. Hồ Chí Minh · Hà Nội · Đà Nẵng',
    website: 'https://tuyendung.dhgpharma.com.vn/',
    description: 'Công ty dược phẩm dẫn đầu thị phần sản xuất trong nước với nhà máy đạt chuẩn Japan-GMP và hệ thống phân phối toàn quốc.',
    culture: 'Vì một cuộc sống khỏe đẹp hơn, môi trường nhân văn và gắn kết dài lâu.',
    cover: 'techCampus', taxCode: '1800156801', license: 'GPKD-CT-DHG', rating: 4.7, hrRole: 'Pharma Talent Partner', avatar: 'khoa',
  },
  {
    id: 'comp_hoasen', ownerId: 'seed_emp_hoasen', name: 'Tập đoàn Hoa Sen',
    industry: 'Sản xuất Tôn thép & Chuỗi Hoa Sen Home', size: '8.000+ nhân sự',
    location: 'Bình Dương · Nghệ An · Bà Rịa - Vũng Tàu · Quảng Nam',
    website: 'https://hoasenjobs.com',
    description: 'Tập đoàn dẫn đầu xuất khẩu tôn mạ Đông Nam Á và mở rộng nhanh hệ thống siêu thị vật liệu xây dựng Hoa Sen Home.',
    culture: 'Trung thực - Cộng đồng - Phát triển, đề cao kỷ luật và hiệu quả thực tiễn.',
    cover: 'hero', taxCode: '3700381324', license: 'GPKD-BD-HOASEN', rating: 4.4, hrRole: 'HR Recruitment Lead', avatar: 'minh',
  },
  {
    id: 'comp_mobifone', ownerId: 'seed_emp_mobifone', name: 'MobiFone',
    industry: 'Viễn thông · 5G & Giải pháp Số', size: '4.500+ nhân sự',
    location: 'Hà Nội · TP. Hồ Chí Minh · Đà Nẵng · Cần Thơ',
    website: 'https://tuyendung.mobifone.vn',
    description: 'Tổng công ty viễn thông chủ lực tiên phong phát triển hạ tầng 5G, Cloud, AI và hệ sinh thái doanh nghiệp số.',
    culture: 'Chế độ phúc lợi ổn định hàng đầu, chú trọng phát triển kỹ sư AI & an ninh mạng.',
    cover: 'techCampus', taxCode: '0100686209', license: 'GPKD-HN-MOBIFONE', rating: 4.5, hrRole: 'Talent Hub Specialist', avatar: 'linh',
  },
  {
    id: 'comp_novaland', ownerId: 'seed_emp_novaland', name: 'Tập đoàn Novaland',
    industry: 'Bất động sản & Đô thị Nghỉ dưỡng', size: '3.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Đồng Nai · Bà Rịa - Vũng Tàu',
    website: 'https://www.novaland.com.vn',
    description: 'Tập đoàn phát triển bất động sản đô thị, đô thị sinh thái và du lịch nghỉ dưỡng quy mô lớn tại phía Nam.',
    culture: 'Chính trực - Hiệu quả - Chuyên nghiệp, tập trung tái cấu trúc và bàn giao dự án trọng điểm.',
    cover: 'fintechHq', taxCode: '0301444753', license: 'GPKD-HCM-NVL', rating: 4.3, hrRole: 'Senior HR Partner', avatar: 'khoa',
  },
  {
    id: 'comp_datxanh', ownerId: 'seed_emp_datxanh', name: 'Tập đoàn Đất Xanh',
    industry: 'Bất động sản & Công nghệ PropTech', size: '4.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Bình Dương · Quảng Nam · Hà Nội',
    website: 'https://www.datxanh.vn',
    description: 'Hệ sinh thái bất động sản toàn diện từ phát triển dự án, dịch vụ môi giới đến giải pháp công nghệ PropTech.',
    culture: 'Khát vọng, chính trực, thưởng hoa hồng và hiệu suất cao theo kết quả dự án.',
    cover: 'commerceHub', taxCode: '0303104343', license: 'GPKD-HCM-DXG', rating: 4.4, hrRole: 'Talent Acquisition Manager', avatar: 'thao',
  },
  {
    id: 'comp_sanofi_vn', ownerId: 'seed_emp_sanofi', name: 'Sanofi Vietnam',
    industry: 'Dược phẩm Đa quốc gia & Y sinh', size: '1.200+ nhân sự',
    location: 'TP. Hồ Chí Minh · Khu Công nghệ cao · Hà Nội',
    website: 'https://www.sanofi.com.vn',
    description: 'Tập đoàn dược phẩm toàn cầu từ Pháp vận hành nhà máy dược công nghệ cao và trung tâm xuất khẩu tại TP.HCM.',
    culture: 'Môi trường đa văn hóa, chính sách làm việc linh hoạt và chăm sóc sức khỏe vượt trội.',
    cover: 'digitalStudio', taxCode: '0300793855', license: 'GPKD-HCM-SANOFI', rating: 4.8, hrRole: 'Pharma Talent Acquisition', avatar: 'linh',
  },
  {
    id: 'comp_vus', ownerId: 'seed_emp_vus', name: 'VUS (Anh Văn Hội Việt Mỹ)',
    industry: 'Giáo dục & EdTech', size: '3.000+ nhân sự',
    location: 'TP. Hồ Chí Minh · Bình Dương · Đồng Nai · Hà Nội',
    website: 'https://tuyendung.vus.edu.vn',
    description: 'Hệ thống giáo dục Anh ngữ và công nghệ học tập hàng đầu Việt Nam với hơn 80 cơ sở hiện đại trên toàn quốc.',
    culture: 'Truyền cảm hứng học tập suốt đời, đào tạo bài bản và môi trường quốc tế năng động.',
    cover: 'digitalStudio', taxCode: '0303445218', license: 'GPKD-HCM-VUS', rating: 4.6, hrRole: 'EdTech Recruitment Lead', avatar: 'minh',
  },
];

export const BATCH3_COMPANIES: Company[] = RAW_BATCH3_COMPANIES.map((c) => ({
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
  galleryImages: [IMG[c.cover], IMG.techCampus, IMG.commerceHub],
  benefits: [
    'Lương tháng 13 + thưởng KPI / dự án minh bạch',
    'Bảo hiểm sức khỏe cao cấp cho nhân viên và người thân',
    'Đào tạo chuyên môn, ngoại ngữ và lộ trình thăng tiến rõ ràng',
    'Phụ cấp ăn trưa, đi lại / xe đưa đón tại khu công nghiệp',
  ],
  rating: c.rating,
  verified: true,
  taxCode: c.taxCode,
  businessLicense: c.license,
  taxVerified: true,
  hrContactName: `${c.name} Recruiting`,
  hrContactRole: c.hrRole,
  hrContactAvatar: AV[c.avatar],
  openJobsCount: 6,
}));

const C_MAP = new Map(RAW_BATCH3_COMPANIES.map((c) => [c.id, c]));

const COORDS: Record<string, { lat: number; lng: number }> = {
  'TP. Hồ Chí Minh': { lat: 10.7769, lng: 106.7009 },
  'Hà Nội': { lat: 21.0285, lng: 105.8142 },
  'Đà Nẵng': { lat: 16.0611, lng: 108.2275 },
  'Hải Phòng': { lat: 20.8449, lng: 106.6881 },
  'Bình Dương': { lat: 10.9804, lng: 106.6519 },
  'Đồng Nai': { lat: 10.9465, lng: 106.8427 },
  'Bắc Ninh': { lat: 21.1861, lng: 106.0763 },
  'Bắc Giang': { lat: 21.2731, lng: 106.1946 },
  'Vĩnh Phúc': { lat: 21.3089, lng: 105.6049 },
  'Hà Nam': { lat: 20.5835, lng: 105.923 },
  'Quảng Nam': { lat: 15.5394, lng: 108.0191 },
  'Cần Thơ': { lat: 10.0452, lng: 105.7469 },
  'Quảng Ninh': { lat: 20.9599, lng: 107.0425 },
  'Bà Rịa - Vũng Tàu': { lat: 10.5853, lng: 107.0504 },
  'Thái Nguyên': { lat: 21.5672, lng: 105.8252 },
  'Thanh Hóa': { lat: 19.3426, lng: 105.7866 },
  'Nghệ An': { lat: 18.6796, lng: 105.6813 },
  'Khánh Hòa': { lat: 12.2388, lng: 109.1967 },
  'Bình Định': { lat: 13.7829, lng: 109.2197 },
  'Hưng Yên': { lat: 20.9373, lng: 106.0512 },
  'Hải Dương': { lat: 20.9373, lng: 106.3145 },
  'Quảng Ngãi': { lat: 15.3885, lng: 108.7985 },
  'Long An': { lat: 10.6086, lng: 106.5122 },
  'Remote toàn quốc': { lat: 10.7825, lng: 106.6989 },
};

type Batch3JobSpec = [
  companyId: string,
  title: string,
  category: string,
  location: keyof typeof COORDS,
  district: string,
  level: string,
  workMode: 'onsite' | 'hybrid' | 'remote',
  salaryMin: number,
  salaryMax: number,
  skills: string[],
  isUrgent?: boolean
];

const BATCH3_JOB_SPECS: Batch3JobSpec[] = [
  // 1. Samsung Vietnam (6)
  ['comp_samsung_vn', 'Senior Android Framework Engineer', 'Công nghệ thông tin', 'Hà Nội', 'SVMC Tower · Tây Hồ Tây', 'Senior', 'hybrid', 42, 68, ['Kotlin', 'C++', 'Android', 'AOSP'], true],
  ['comp_samsung_vn', 'AI Research Engineer', 'Trí tuệ nhân tạo & Dữ liệu', 'Hà Nội', 'SVMC Tower · Tây Hồ Tây', 'Middle', 'hybrid', 35, 58, ['Python', 'PyTorch', 'Computer Vision', 'LLM']],
  ['comp_samsung_vn', 'Manufacturing Process Engineer', 'Quản trị Sản phẩm', 'Bắc Ninh', 'KCN Yên Phong I', 'Junior', 'onsite', 18, 28, ['Six Sigma', 'SMT', 'Quality Control', 'Excel']],
  ['comp_samsung_vn', 'Supply Chain Planning Specialist', 'Kinh doanh & B2B Sales', 'Thái Nguyên', 'KCN Yên Bình · Phổ Yên', 'Middle', 'onsite', 22, 34, ['SAP', 'Demand Planning', 'Logistics', 'SQL']],
  ['comp_samsung_vn', 'Senior UX Designer', 'Thiết kế Sản phẩm (UI/UX)', 'TP. Hồ Chí Minh', 'Quận 1 · Bitexco', 'Senior', 'hybrid', 36, 55, ['Figma', 'One UI', 'Prototyping', 'User Research']],
  ['comp_samsung_vn', 'Fresher Software Engineer', 'Công nghệ thông tin', 'Hà Nội', 'SVMC Tower · Tây Hồ Tây', 'Fresher', 'onsite', 14, 20, ['Java', 'C++', 'Algorithms', 'Git'], true],

  // 2. Intel Products Vietnam (6)
  ['comp_intel_vn', 'Equipment Automation Engineer', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Khu Công nghệ cao · TP. Thủ Đức', 'Middle', 'onsite', 28, 45, ['Python', 'PLC', 'Semiconductor', 'Linux'], true],
  ['comp_intel_vn', 'Yield & Quality Data Engineer', 'Trí tuệ nhân tạo & Dữ liệu', 'TP. Hồ Chí Minh', 'Khu Công nghệ cao · TP. Thủ Đức', 'Senior', 'hybrid', 40, 65, ['SQL', 'Python', 'Spark', 'Statistical Analysis']],
  ['comp_intel_vn', 'Test Development Engineer', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Khu Công nghệ cao · TP. Thủ Đức', 'Junior', 'onsite', 20, 32, ['C#', 'C++', 'ATE', 'Debugging']],
  ['comp_intel_vn', 'Global Supply Chain Analyst', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Khu Công nghệ cao · TP. Thủ Đức', 'Middle', 'hybrid', 26, 40, ['PowerBI', 'ERP', 'Procurement', 'English']],
  ['comp_intel_vn', 'Cleanroom Operations Lead', 'Quản trị Sản phẩm', 'TP. Hồ Chí Minh', 'Khu Công nghệ cao · TP. Thủ Đức', 'Trưởng nhóm / Lead', 'onsite', 48, 72, ['Lean', 'Safety', 'Shift Management', 'KPI']],
  ['comp_intel_vn', 'Industrial Engineering Intern', 'Quản trị Sản phẩm', 'TP. Hồ Chí Minh', 'Khu Công nghệ cao · TP. Thủ Đức', 'Fresher', 'onsite', 10, 15, ['AutoCAD', 'Excel', 'Process Mapping', 'English']],

  // 3. LG Electronics Vietnam (6)
  ['comp_lg_vn', 'Embedded C++ Engineer (Automotive)', 'Công nghệ thông tin', 'Hà Nội', 'Keangnam Landmark · Cầu Giấy', 'Senior', 'hybrid', 38, 62, ['C++', 'AUTOSAR', 'Linux', 'CAN Bus'], true],
  ['comp_lg_vn', 'QA Automation Engineer', 'Công nghệ thông tin', 'Đà Nẵng', 'Hải Châu · DITP Tower', 'Middle', 'hybrid', 24, 38, ['Python', 'Appium', 'Selenium', 'CI/CD']],
  ['comp_lg_vn', 'Production Engineering Specialist', 'Quản trị Sản phẩm', 'Hải Phòng', 'KCN Tràng Duệ · An Dương', 'Middle', 'onsite', 22, 35, ['MES', 'Kaizen', 'Assembly Line', 'Korean']],
  ['comp_lg_vn', 'Kỹ sư Quản lý Chất lượng Linh kiện', 'Quản trị Sản phẩm', 'Hải Phòng', 'KCN Tràng Duệ · An Dương', 'Junior', 'onsite', 16, 24, ['ISO 9001', 'IQC', '8D Report', 'Excel']],
  ['comp_lg_vn', 'Product Marketing Manager', 'Marketing & Tăng trưởng', 'TP. Hồ Chí Minh', 'Quận 1 · Lim Tower', 'Lead / Manager', 'hybrid', 38, 58, ['GTM', 'Home Appliances', 'Digital Ads', 'ROI']],
  ['comp_lg_vn', 'Fresher Embedded Developer', 'Công nghệ thông tin', 'Đà Nẵng', 'Hải Châu · DITP Tower', 'Fresher', 'onsite', 12, 18, ['C', 'C++', 'RTOS', 'Git']],

  // 4. Foxconn Vietnam (6)
  ['comp_foxconn_vn', 'Smart Factory IT Engineer', 'Công nghệ thông tin', 'Bắc Giang', 'KCN Quang Châu · Việt Yên', 'Middle', 'onsite', 24, 38, ['MES', 'SQL', 'IoT', 'Java'], true],
  ['comp_foxconn_vn', 'Kỹ sư Tự động hóa Dây chuyền', 'Công nghệ thông tin', 'Bắc Ninh', 'KCN Quế Võ · TP. Bắc Ninh', 'Middle', 'onsite', 22, 36, ['PLC', 'Robotics', 'LabVIEW', 'Automation']],
  ['comp_foxconn_vn', 'Industrial Engineer', 'Quản trị Sản phẩm', 'Quảng Ninh', 'KCN Đông Mai · Quảng Yên', 'Junior', 'onsite', 16, 26, ['Time Study', 'Lean', 'Layout', 'Excel']],
  ['comp_foxconn_vn', 'Chuyên viên Mua hàng & Chuỗi cung ứng', 'Kinh doanh & B2B Sales', 'Nghệ An', 'KCN WHA Industrial Zone', 'Middle', 'onsite', 18, 28, ['Procurement', 'SAP', 'Negotiation', 'English']],
  ['comp_foxconn_vn', 'Senior Financial Controller', 'Tài chính & Fintech', 'Bắc Giang', 'KCN Vân Trung · Việt Yên', 'Senior', 'onsite', 38, 60, ['Cost Accounting', 'IFRS', 'ERP', 'Chinese']],
  ['comp_foxconn_vn', 'Head of Quality Assurance', 'Quản trị Sản phẩm', 'Bắc Ninh', 'KCN Yên Phong', 'Trưởng phòng / Head', 'onsite', 60, 92, ['ISO 14001', 'Audit', 'Six Sigma', 'Leadership']],

  // 5. Toyota Motor Vietnam (6)
  ['comp_toyota_vn', 'Kỹ sư Sản xuất & Cải tiến TPS', 'Quản trị Sản phẩm', 'Vĩnh Phúc', 'Phúc Thắng · Phúc Yên', 'Middle', 'onsite', 20, 32, ['TPS', 'Kaizen', 'AutoCAD', 'Safety']],
  ['comp_toyota_vn', 'Chuyên viên Kế hoạch Kinh doanh Xe', 'Kinh doanh & B2B Sales', 'Hà Nội', 'Cầu Giấy · Toyota Building', 'Middle', 'hybrid', 22, 34, ['Sales Planning', 'Forecasting', 'Excel', 'CRM']],
  ['comp_toyota_vn', 'Data Analytics Specialist', 'Trí tuệ nhân tạo & Dữ liệu', 'Hà Nội', 'Cầu Giấy · Toyota Building', 'Junior', 'hybrid', 18, 28, ['SQL', 'PowerBI', 'Python', 'Statistics']],
  ['comp_toyota_vn', 'Digital Marketing Specialist', 'Marketing & Tăng trưởng', 'TP. Hồ Chí Minh', 'Quận 1 · Me Linh Point', 'Middle', 'hybrid', 20, 30, ['Performance Ads', 'SEO', 'Content', 'GA4']],
  ['comp_toyota_vn', 'Trưởng nhóm Tài chính & Thuế', 'Tài chính & Fintech', 'Vĩnh Phúc', 'Phúc Thắng · Phúc Yên', 'Trưởng nhóm / Lead', 'onsite', 38, 56, ['Tax', 'CPA', 'SAP', 'Compliance']],
  ['comp_toyota_vn', 'Fresher Mechanical Engineer', 'Quản trị Sản phẩm', 'Vĩnh Phúc', 'Phúc Thắng · Phúc Yên', 'Fresher', 'onsite', 12, 17, ['SolidWorks', 'Quality', 'English', 'Teamwork']],

  // 6. Honda Vietnam (6)
  ['comp_honda_vn', 'Kỹ sư Thiết kế Khuôn mẫu Ô tô', 'Thiết kế Sản phẩm (UI/UX)', 'Vĩnh Phúc', 'Phúc Thắng · Phúc Yên', 'Middle', 'onsite', 20, 32, ['CATIA', 'CAD/CAM', 'Tooling', 'Kaizen']],
  ['comp_honda_vn', 'Chuyên viên Kiểm soát Chất lượng', 'Quản trị Sản phẩm', 'Hà Nam', 'KCN Đồng Văn II · Duy Tiên', 'Junior', 'onsite', 15, 22, ['QC', 'ISO 9001', 'Testing', 'Excel']],
  ['comp_honda_vn', 'Brand Marketing Executive', 'Marketing & Tăng trưởng', 'Hà Nội', 'Hoàn Kiếm · Sun Red River', 'Middle', 'hybrid', 20, 32, ['Brand', 'Event', 'Social Media', 'Agency']],
  ['comp_honda_vn', 'Dealer Network Manager', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'Quận 1 · Saigon Trade Center', 'Lead / Manager', 'onsite', 36, 54, ['Channel Sales', 'Retail Ops', 'B2B', 'KPI']],
  ['comp_honda_vn', 'IT Systems Engineer', 'Công nghệ thông tin', 'Vĩnh Phúc', 'Phúc Thắng · Phúc Yên', 'Middle', 'onsite', 22, 34, ['Windows Server', 'Network', 'Cloud', 'Security']],
  ['comp_honda_vn', 'Financial Planning Analyst', 'Tài chính & Fintech', 'Hà Nội', 'Hoàn Kiếm · Sun Red River', 'Junior', 'hybrid', 16, 25, ['FP&A', 'Budgeting', 'Excel', 'SAP']],

  // 7. Prudential Vietnam (6)
  ['comp_prudential_vn', 'Senior Fullstack Engineer', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Quận 1 · Saigon Trade Center', 'Senior', 'hybrid', 42, 65, ['React', 'Node.js', 'Azure', 'TypeScript'], true],
  ['comp_prudential_vn', 'Actuarial Pricing Analyst', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 1 · Saigon Trade Center', 'Middle', 'hybrid', 30, 48, ['Actuarial', 'Python', 'R', 'SQL']],
  ['comp_prudential_vn', 'Data Governance Manager', 'Trí tuệ nhân tạo & Dữ liệu', 'TP. Hồ Chí Minh', 'Quận 1 · Saigon Trade Center', 'Lead / Manager', 'hybrid', 52, 78, ['Data Catalog', 'PDPA', 'SQL', 'Cloud']],
  ['comp_prudential_vn', 'UX Researcher', 'Thiết kế Sản phẩm (UI/UX)', 'Hà Nội', 'Ba Đình · Lotte Center', 'Middle', 'hybrid', 26, 40, ['User Interview', 'Usability Test', 'Figma', 'Analytics']],
  ['comp_prudential_vn', 'Bancassurance Partnership Manager', 'Kinh doanh & B2B Sales', 'Đà Nẵng', 'Hải Châu · Bạch Đằng', 'Lead / Manager', 'onsite', 38, 60, ['Bancassurance', 'Key Account', 'Finance', 'Training']],
  ['comp_prudential_vn', 'CRM Campaign Specialist', 'Marketing & Tăng trưởng', 'TP. Hồ Chí Minh', 'Quận 1 · Saigon Trade Center', 'Junior', 'hybrid', 18, 28, ['Salesforce', 'Email', 'Retention', 'SQL']],

  // 8. Manulife Vietnam (6)
  ['comp_manulife_vn', 'Cloud DevOps Engineer', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Quận 7 · Manulife Plaza', 'Senior', 'hybrid', 40, 62, ['AWS', 'Terraform', 'Kubernetes', 'CI/CD']],
  ['comp_manulife_vn', 'Risk & Compliance Manager', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 7 · Manulife Plaza', 'Lead / Manager', 'hybrid', 48, 75, ['Compliance', 'AML', 'Governance', 'Insurance']],
  ['comp_manulife_vn', 'Digital Product Owner', 'Quản trị Sản phẩm', 'TP. Hồ Chí Minh', 'Quận 7 · Manulife Plaza', 'Middle', 'hybrid', 34, 52, ['Agile', 'Scrum', 'InsurTech', 'JIRA']],
  ['comp_manulife_vn', 'Agency Development Lead', 'Kinh doanh & B2B Sales', 'Cần Thơ', 'Ninh Kiều · Đại lộ Hòa Bình', 'Trưởng nhóm / Lead', 'onsite', 35, 55, ['Sales Coaching', 'Insurance', 'Recruitment', 'KPI']],
  ['comp_manulife_vn', 'Business Intelligence Analyst', 'Trí tuệ nhân tạo & Dữ liệu', 'Hà Nội', 'Hoàn Kiếm · CornerStone', 'Junior', 'hybrid', 18, 28, ['PowerBI', 'SQL', 'Tableau', 'Excel']],
  ['comp_manulife_vn', 'Content & Social Lead', 'Marketing & Tăng trưởng', 'TP. Hồ Chí Minh', 'Quận 7 · Manulife Plaza', 'Senior', 'hybrid', 30, 44, ['Brand Voice', 'Social', 'Video', 'PR']],

  // 9. Bảo Việt (6)
  ['comp_baoviet', 'Chuyên viên Thẩm định Bảo hiểm Tài sản', 'Tài chính & Fintech', 'Hà Nội', 'Hoàn Kiếm · 7 Lý Thường Kiệt', 'Middle', 'onsite', 20, 32, ['Underwriting', 'Risk Assessment', 'Finance', 'Contract']],
  ['comp_baoviet', 'Kỹ sư Phần mềm Java Core', 'Công nghệ thông tin', 'Hà Nội', 'Hoàn Kiếm · 7 Lý Thường Kiệt', 'Senior', 'hybrid', 34, 52, ['Java', 'Spring Boot', 'Oracle', 'Microservices']],
  ['comp_baoviet', 'Chuyên viên Phân tích Dữ liệu Bảo hiểm', 'Trí tuệ nhân tạo & Dữ liệu', 'TP. Hồ Chí Minh', 'Quận 1 · Bảo Việt Tower', 'Middle', 'hybrid', 24, 38, ['SQL', 'Python', 'PowerBI', 'Data Modeling']],
  ['comp_baoviet', 'Trưởng nhóm Kinh doanh Bảo hiểm Doanh nghiệp', 'Kinh doanh & B2B Sales', 'Hải Phòng', 'Hồng Bàng · Trung tâm', 'Trưởng nhóm / Lead', 'onsite', 32, 50, ['B2B Sales', 'Corporate Insurance', 'Negotiation', 'CRM']],
  ['comp_baoviet', 'Chuyên viên Truyền thông Thương hiệu', 'Marketing & Tăng trưởng', 'Nghệ An', 'TP. Vinh · Trung tâm', 'Junior', 'onsite', 14, 22, ['PR', 'Event', 'Content', 'Design']],
  ['comp_baoviet', 'Chuyên viên Quản lý Sản phẩm Số', 'Quản trị Sản phẩm', 'Hà Nội', 'Hoàn Kiếm · 7 Lý Thường Kiệt', 'Middle', 'hybrid', 25, 38, ['Product Management', 'UX', 'Agile', 'SQL']],

  // 10. AIA Vietnam (6)
  ['comp_aia_vn', 'Senior Data Engineer', 'Trí tuệ nhân tạo & Dữ liệu', 'TP. Hồ Chí Minh', 'Quận 1 · Saigon Centre', 'Senior', 'hybrid', 44, 68, ['Snowflake', 'DBT', 'Python', 'AWS'], true],
  ['comp_aia_vn', 'Head of Digital Health Ecosystem', 'Quản trị Sản phẩm', 'TP. Hồ Chí Minh', 'Quận 1 · Saigon Centre', 'Trưởng phòng / Head', 'hybrid', 78, 120, ['HealthTech', 'Vitality', 'Partnerships', 'P&L']],
  ['comp_aia_vn', 'UI/UX Product Designer', 'Thiết kế Sản phẩm (UI/UX)', 'TP. Hồ Chí Minh', 'Quận 1 · Saigon Centre', 'Middle', 'hybrid', 26, 40, ['Figma', 'Design System', 'Mobile App', 'Prototyping']],
  ['comp_aia_vn', 'Regional Training Manager', 'Kinh doanh & B2B Sales', 'Đà Nẵng', 'Hải Châu · Nguyễn Văn Linh', 'Lead / Manager', 'onsite', 32, 48, ['Training', 'Sales Enablement', 'Public Speaking', 'KPI']],
  ['comp_aia_vn', 'Performance Marketing Specialist', 'Marketing & Tăng trưởng', 'Hà Nội', 'Hoàn Kiếm · Pacific Place', 'Junior', 'hybrid', 18, 28, ['Meta Ads', 'Google Ads', 'GA4', 'A/B Testing']],
  ['comp_aia_vn', 'Actuarial Associate', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 1 · Saigon Centre', 'Junior', 'hybrid', 20, 32, ['Actuarial', 'Excel VBA', 'SQL', 'Statistics']],

  // 11. FWD Vietnam (6)
  ['comp_fwd_vn', 'Mobile Engineer (Flutter)', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Quận 1 · Diamond Plaza', 'Senior', 'hybrid', 38, 58, ['Flutter', 'Dart', 'iOS', 'Android'], true],
  ['comp_fwd_vn', 'Product Manager - InsurTech', 'Quản trị Sản phẩm', 'TP. Hồ Chí Minh', 'Quận 1 · Diamond Plaza', 'Senior', 'hybrid', 45, 70, ['Product Strategy', 'Funnel Optimization', 'SQL', 'API']],
  ['comp_fwd_vn', 'Cloud Security Architect', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Quận 1 · Diamond Plaza', 'Senior', 'hybrid', 50, 78, ['AWS Security', 'IAM', 'Zero Trust', 'Compliance']],
  ['comp_fwd_vn', 'Brand Partnership Executive', 'Marketing & Tăng trưởng', 'Hà Nội', 'Hoàn Kiếm · Sun City', 'Middle', 'hybrid', 22, 34, ['Partnerships', 'Event', 'Influencer', 'Brand']],
  ['comp_fwd_vn', 'Senior Financial Analyst', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 1 · Diamond Plaza', 'Senior', 'hybrid', 32, 48, ['FP&A', 'IFRS 17', 'Modeling', 'PowerBI']],
  ['comp_fwd_vn', 'Design System Specialist', 'Thiết kế Sản phẩm (UI/UX)', 'Remote toàn quốc', 'Linh hoạt Toàn quốc', 'Middle', 'remote', 28, 42, ['Figma Variables', 'Design Tokens', 'Accessibility', 'UI']],

  // 12. Deloitte Vietnam (6)
  ['comp_deloitte_vn', 'Audit Senior Associate', 'Tài chính & Fintech', 'Hà Nội', 'Đống Đa · Vinaplast Building', 'Middle', 'hybrid', 22, 36, ['Audit', 'IFRS', 'VAS', 'ACCA']],
  ['comp_deloitte_vn', 'Tax & Legal Manager', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 1 · Times Square', 'Lead / Manager', 'hybrid', 45, 70, ['Corporate Tax', 'Transfer Pricing', 'Advisory', 'English']],
  ['comp_deloitte_vn', 'SAP S/4HANA Consultant', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Quận 1 · Times Square', 'Senior', 'hybrid', 40, 65, ['SAP FI/CO', 'MM/SD', 'ERP', 'Consulting']],
  ['comp_deloitte_vn', 'Cyber Risk Analyst', 'Công nghệ thông tin', 'Hà Nội', 'Đống Đa · Vinaplast Building', 'Junior', 'hybrid', 18, 28, ['ISO 27001', 'PenTest', 'GRC', 'Cloud']],
  ['comp_deloitte_vn', 'Data & AI Strategy Consultant', 'Trí tuệ nhân tạo & Dữ liệu', 'TP. Hồ Chí Minh', 'Quận 1 · Times Square', 'Senior', 'hybrid', 42, 68, ['Data Strategy', 'Python', 'LLM', 'Client Advisory']],
  ['comp_deloitte_vn', 'Audit Associate (Graduate)', 'Tài chính & Fintech', 'Hà Nội', 'Đống Đa · Vinaplast Building', 'Fresher', 'onsite', 12, 18, ['Accounting', 'Excel', 'English', 'Teamwork']],

  // 13. PwC Vietnam (6)
  ['comp_pwc_vn', 'Deals & M&A Advisory Manager', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 1 · Saigon Tower', 'Lead / Manager', 'hybrid', 55, 88, ['M&A', 'Due Diligence', 'Valuation', 'CFA'], true],
  ['comp_pwc_vn', 'ESG Sustainability Consultant', 'Quản trị Sản phẩm', 'Hà Nội', 'Hoàn Kiếm · Keangnam', 'Middle', 'hybrid', 26, 42, ['ESG', 'GHG Accounting', 'Reporting', 'English']],
  ['comp_pwc_vn', 'Cloud Transformation Architect', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Quận 1 · Saigon Tower', 'Senior', 'hybrid', 48, 76, ['AWS', 'Azure', 'Enterprise Architecture', 'DevOps']],
  ['comp_pwc_vn', 'Senior Tax Consultant', 'Tài chính & Fintech', 'Hà Nội', 'Hoàn Kiếm · Keangnam', 'Senior', 'hybrid', 30, 46, ['PIT', 'CIT', 'M&A Tax', 'Advisory']],
  ['comp_pwc_vn', 'Assurance Associate', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 1 · Saigon Tower', 'Fresher', 'onsite', 12, 18, ['Accounting', 'Audit', 'English', 'Excel']],
  ['comp_pwc_vn', 'Digital Experience Consultant', 'Thiết kế Sản phẩm (UI/UX)', 'TP. Hồ Chí Minh', 'Quận 1 · Saigon Tower', 'Middle', 'hybrid', 28, 44, ['Service Design', 'CX', 'Figma', 'Workshop']],

  // 14. KPMG Vietnam (6)
  ['comp_kpmg_vn', 'IT Audit & Risk Senior', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Quận 1 · Sun Wah Tower', 'Senior', 'hybrid', 34, 52, ['ITGC', 'CISA', 'SAP Audit', 'SOX']],
  ['comp_kpmg_vn', 'Transfer Pricing Manager', 'Tài chính & Fintech', 'Hà Nội', 'Cầu Giấy · Keangnam Landmark', 'Lead / Manager', 'hybrid', 46, 72, ['Transfer Pricing', 'Tax Law', 'Benchmarking', 'English']],
  ['comp_kpmg_vn', 'Financial Modeling Analyst', 'Tài chính & Fintech', 'Đà Nẵng', 'Hải Châu · DITP Tower', 'Junior', 'hybrid', 18, 28, ['Excel Modeling', 'Valuation', 'PowerBI', 'CFA']],
  ['comp_kpmg_vn', 'Director of Deal Advisory', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 1 · Sun Wah Tower', 'Giám đốc / Director', 'onsite', 115, 175, ['M&A', 'Capital Markets', 'Advisory', 'P&L']],
  ['comp_kpmg_vn', 'Data Analytics Consultant', 'Trí tuệ nhân tạo & Dữ liệu', 'Hà Nội', 'Cầu Giấy · Keangnam Landmark', 'Middle', 'hybrid', 28, 44, ['Python', 'SQL', 'Alteryx', 'PowerBI']],
  ['comp_kpmg_vn', 'Brand & Communications Specialist', 'Marketing & Tăng trưởng', 'TP. Hồ Chí Minh', 'Quận 1 · Sun Wah Tower', 'Junior', 'hybrid', 16, 24, ['PR', 'Thought Leadership', 'Events', 'English']],

  // 15. EY Vietnam (6)
  ['comp_ey_vn', 'Strategy & Transactions Senior', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 1 · Bitexco Financial Tower', 'Senior', 'hybrid', 36, 56, ['Financial DD', 'Valuation', 'Excel', 'IFRS']],
  ['comp_ey_vn', 'Technology Risk Manager', 'Công nghệ thông tin', 'Hà Nội', 'Hoàn Kiếm · CornerStone', 'Lead / Manager', 'hybrid', 50, 78, ['GRC', 'Cybersecurity', 'ISO 27001', 'Banking']],
  ['comp_ey_vn', 'Business Consulting Analyst', 'Quản trị Sản phẩm', 'TP. Hồ Chí Minh', 'Quận 1 · Bitexco Financial Tower', 'Junior', 'hybrid', 18, 28, ['Process Design', 'Data', 'PowerPoint', 'SQL']],
  ['comp_ey_vn', 'Payroll & Mobility Specialist', 'Tài chính & Fintech', 'Hà Nội', 'Hoàn Kiếm · CornerStone', 'Middle', 'hybrid', 20, 30, ['PIT', 'Labor Law', 'Payroll', 'English']],
  ['comp_ey_vn', 'AI Transformation Lead', 'Trí tuệ nhân tạo & Dữ liệu', 'TP. Hồ Chí Minh', 'Quận 1 · Bitexco Financial Tower', 'Trưởng nhóm / Lead', 'hybrid', 54, 82, ['GenAI', 'RAG', 'Consulting', 'Python']],
  ['comp_ey_vn', 'Tax Intern / Associate', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 1 · Bitexco Financial Tower', 'Fresher', 'onsite', 10, 15, ['Accounting', 'Tax', 'English', 'Excel']],

  // 16. AEON Vietnam (6)
  ['comp_aeon_vn', 'Store Operations Manager', 'Kinh doanh & B2B Sales', 'Bình Dương', 'AEON Mall Bình Dương Canary', 'Lead / Manager', 'onsite', 34, 52, ['Retail Ops', 'Inventory', 'Team Leadership', 'KPI']],
  ['comp_aeon_vn', 'Category Buyer Specialist', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'AEON Tân Phú Celadon', 'Middle', 'onsite', 20, 32, ['Merchandising', 'Negotiation', 'FMCG', 'Pricing']],
  ['comp_aeon_vn', 'eCommerce Product Specialist', 'Quản trị Sản phẩm', 'TP. Hồ Chí Minh', 'AEON Tân Phú Celadon', 'Middle', 'hybrid', 24, 36, ['Omnichannel', 'App Funnel', 'SQL', 'Agile']],
  ['comp_aeon_vn', 'Regional Mall Marketing Lead', 'Marketing & Tăng trưởng', 'Hải Phòng', 'AEON Mall Hải Phòng Lê Chân', 'Trưởng nhóm / Lead', 'onsite', 30, 46, ['Event Activation', 'Social', 'CRM', 'Budgeting']],
  ['comp_aeon_vn', 'Data Analyst - Retail Insights', 'Trí tuệ nhân tạo & Dữ liệu', 'Hà Nội', 'AEON Mall Long Biên', 'Junior', 'hybrid', 16, 26, ['SQL', 'PowerBI', 'Excel', 'Cohort']],
  ['comp_aeon_vn', 'Chuyên viên Tài chính Siêu thị', 'Tài chính & Fintech', 'Hà Nội', 'AEON Mall Hà Đông', 'Junior', 'onsite', 14, 22, ['Accounting', 'SAP', 'Reconciliation', 'Excel']],

  // 17. Central Retail Vietnam (6)
  ['comp_central_retail', 'Head of Omnichannel Growth', 'Marketing & Tăng trưởng', 'TP. Hồ Chí Minh', 'Quận 1 · Mê Linh Point', 'Trưởng phòng / Head', 'hybrid', 70, 110, ['eCommerce', 'Retention', 'CRM', 'P&L'], true],
  ['comp_central_retail', 'Hypermarket General Manager', 'Kinh doanh & B2B Sales', 'Đồng Nai', 'GO! Tân Hiệp · Biên Hòa', 'Giám đốc / Director', 'onsite', 65, 98, ['Store P&L', 'Operations', 'Retail', 'Leadership']],
  ['comp_central_retail', 'Supply Chain Optimization Lead', 'Quản trị Sản phẩm', 'Cần Thơ', 'GO! Cần Thơ · Cái Răng', 'Trưởng nhóm / Lead', 'onsite', 32, 48, ['WMS', 'Cold Chain', 'Logistics', 'Excel']],
  ['comp_central_retail', 'Senior Backend Developer', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Quận 1 · Mê Linh Point', 'Senior', 'hybrid', 38, 58, ['Node.js', 'PostgreSQL', 'Redis', 'AWS']],
  ['comp_central_retail', 'Trade Marketing Specialist', 'Marketing & Tăng trưởng', 'Đà Nẵng', 'GO! Đà Nẵng · Thanh Khê', 'Middle', 'onsite', 18, 28, ['Trade Marketing', 'POSM', 'Promotion', 'Analytics']],
  ['comp_central_retail', 'Junior UI Designer', 'Thiết kế Sản phẩm (UI/UX)', 'TP. Hồ Chí Minh', 'Quận 1 · Mê Linh Point', 'Junior', 'hybrid', 15, 22, ['Figma', 'eCommerce UI', 'Banner', 'Design System']],

  // 18. Lotte Vietnam (6)
  ['comp_lotte_vn', 'Digital Transformation Manager', 'Công nghệ thông tin', 'Hà Nội', 'Lotte Mall West Lake · Tây Hồ', 'Lead / Manager', 'hybrid', 44, 68, ['ERP', 'POS', 'Cloud', 'Change Management']],
  ['comp_lotte_vn', 'Key Account Sales Specialist', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'Quận 7 · Lotte Mart Nam Sài Gòn', 'Middle', 'onsite', 20, 32, ['B2B', 'FMCG', 'Contract', 'CRM']],
  ['comp_lotte_vn', 'Loyalty & App Growth Specialist', 'Marketing & Tăng trưởng', 'Hà Nội', 'Lotte Center · Ba Đình', 'Middle', 'hybrid', 22, 34, ['CRM', 'AppsFlyer', 'Retention', 'A/B Testing']],
  ['comp_lotte_vn', 'Leasing Manager', 'Kinh doanh & B2B Sales', 'Khánh Hòa', 'Lotte Mart Nha Trang Gold Coast', 'Lead / Manager', 'onsite', 34, 52, ['Mall Leasing', 'Real Estate', 'Negotiation', 'English']],
  ['comp_lotte_vn', 'Quality Assurance Engineer', 'Quản trị Sản phẩm', 'Đồng Nai', 'KCN Amata · Biên Hòa', 'Junior', 'onsite', 15, 23, ['HACCP', 'ISO 22000', 'Food Safety', 'Audit']],
  ['comp_lotte_vn', 'Financial Reporting Accountant', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 7 · Lotte Mart Nam Sài Gòn', 'Junior', 'onsite', 16, 24, ['VAS', 'IFRS', 'SAP', 'Excel']],

  // 19. Saigon Co.op (6)
  ['comp_saigon_coop', 'Chuyên viên Quản trị Hệ thống ERP', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Quận 3 · Nguyễn Thị Minh Khai', 'Middle', 'onsite', 22, 34, ['SAP', 'SQL', 'Retail Systems', 'Support']],
  ['comp_saigon_coop', 'Trưởng nhóm Thu mua Hàng Tiêu dùng', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'Quận 3 · Nguyễn Thị Minh Khai', 'Trưởng nhóm / Lead', 'onsite', 30, 45, ['Buying', 'Supplier Mgmt', 'Pricing', 'FMCG']],
  ['comp_saigon_coop', 'Quản lý Siêu thị Khu vực ĐBSCL', 'Kinh doanh & B2B Sales', 'Cần Thơ', 'Co.opmart Cần Thơ · Ninh Kiều', 'Lead / Manager', 'onsite', 28, 42, ['Store Management', 'Sales KPI', 'Team', 'Customer Service']],
  ['comp_saigon_coop', 'Chuyên viên Phát triển Thương mại Điện tử', 'Marketing & Tăng trưởng', 'Long An', 'Co.opmart Bến Lức', 'Junior', 'hybrid', 14, 22, ['eCommerce', 'Order Ops', 'Facebook Ads', 'Excel']],
  ['comp_saigon_coop', 'Chuyên viên Phân tích Dữ liệu Bán hàng', 'Trí tuệ nhân tạo & Dữ liệu', 'Bình Định', 'Co.opmart Quy Nhơn', 'Middle', 'onsite', 18, 28, ['SQL', 'PowerBI', 'Forecasting', 'Excel']],
  ['comp_saigon_coop', 'Chuyên viên Thiết kế Bao bì & Trải nghiệm', 'Thiết kế Sản phẩm (UI/UX)', 'TP. Hồ Chí Minh', 'Quận 3 · Nguyễn Thị Minh Khai', 'Junior', 'onsite', 15, 22, ['Illustrator', 'Figma', 'Packaging', 'Branding']],

  // 20. Highlands Coffee (6)
  ['comp_highlands', 'Area Operations Manager', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'Quận 1 · Centec Tower', 'Lead / Manager', 'onsite', 36, 56, ['Multi-Unit Ops', 'F&B', 'P&L', 'Coaching'], true],
  ['comp_highlands', 'Mobile App Product Manager', 'Quản trị Sản phẩm', 'TP. Hồ Chí Minh', 'Quận 1 · Centec Tower', 'Senior', 'hybrid', 42, 65, ['Loyalty App', 'Order Ahead', 'GA4', 'Agile']],
  ['comp_highlands', 'Brand Activation Manager', 'Marketing & Tăng trưởng', 'Hà Nội', 'Hoàn Kiếm · Trung tâm', 'Lead / Manager', 'hybrid', 32, 48, ['Campaign', 'F&B', 'Social', 'Budget']],
  ['comp_highlands', 'Regional Store Manager', 'Kinh doanh & B2B Sales', 'Đà Nẵng', 'Hải Châu · Bạch Đằng', 'Middle', 'onsite', 18, 28, ['Store Ops', 'Staff Scheduling', 'Inventory', 'Service']],
  ['comp_highlands', 'Supply Chain Planner', 'Quản trị Sản phẩm', 'Khánh Hòa', 'Nha Trang · Trung tâm', 'Junior', 'onsite', 14, 22, ['Inventory', 'SAP', 'Logistics', 'Excel']],
  ['comp_highlands', 'Senior Data Analyst', 'Trí tuệ nhân tạo & Dữ liệu', 'TP. Hồ Chí Minh', 'Quận 1 · Centec Tower', 'Senior', 'hybrid', 32, 50, ['SQL', 'BigQuery', 'Looker', 'Retention']],

  // 21. Golden Gate Group (6)
  ['comp_goldengate', 'Head of Loyalty & CRM', 'Marketing & Tăng trưởng', 'Hà Nội', 'Hoàn Kiếm · Harbour View', 'Trưởng phòng / Head', 'hybrid', 60, 95, ['CRM', 'CDP', 'F&B Loyalty', 'Lifecycle']],
  ['comp_goldengate', 'Senior Flutter Developer', 'Công nghệ thông tin', 'Hà Nội', 'Cầu Giấy · Toyota Building', 'Senior', 'hybrid', 36, 56, ['Flutter', 'REST API', 'Firebase', 'POS Integration']],
  ['comp_goldengate', 'Giám đốc Chuỗi Thương hiệu Khu vực Bắc', 'Kinh doanh & B2B Sales', 'Hải Phòng', 'Ngô Quyền · Trung tâm', 'Giám đốc / Director', 'onsite', 68, 105, ['F&B P&L', 'Expansion', 'Operations', 'Leadership']],
  ['comp_goldengate', 'Quản lý Nhà hàng Cao cấp', 'Kinh doanh & B2B Sales', 'Quảng Ninh', 'Hạ Long · Bãi Cháy', 'Middle', 'onsite', 18, 28, ['Hospitality', 'Cost Control', 'Training', 'CSAT']],
  ['comp_goldengate', 'Product Designer', 'Thiết kế Sản phẩm (UI/UX)', 'TP. Hồ Chí Minh', 'Quận 3 · Pasteur', 'Middle', 'hybrid', 24, 38, ['Figma', 'Ordering UX', 'Design System', 'Prototyping']],
  ['comp_goldengate', 'Chuyên viên Kiểm soát Giá vốn F&B', 'Tài chính & Fintech', 'Hà Nội', 'Hoàn Kiếm · Harbour View', 'Junior', 'onsite', 14, 22, ['Cost Control', 'Excel', 'Accounting', 'F&B']],

  // 22. Acecook Vietnam (6)
  ['comp_acecook_vn', 'Kỹ sư Bảo trì & Tự động hóa Nhà máy', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'KCN Tân Bình · Tân Phú', 'Middle', 'onsite', 20, 32, ['PLC', 'SCADA', 'Mechanical', 'TPM']],
  ['comp_acecook_vn', 'Chuyên viên Phát triển Sản phẩm Thực phẩm', 'Quản trị Sản phẩm', 'Bắc Ninh', 'KCN Tiên Sơn · Từ Sơn', 'Middle', 'onsite', 18, 28, ['Food Tech', 'R&D', 'Sensory Test', 'HACCP']],
  ['comp_acecook_vn', 'Brand Manager', 'Marketing & Tăng trưởng', 'TP. Hồ Chí Minh', 'KCN Tân Bình · Tân Phú', 'Lead / Manager', 'onsite', 38, 58, ['FMCG', 'Brand Equity', 'Media', 'Launch']],
  ['comp_acecook_vn', 'Kỹ sư An toàn Môi trường HSE', 'Quản trị Sản phẩm', 'Hưng Yên', 'KCN Như Quỳnh · Văn Lâm', 'Junior', 'onsite', 14, 22, ['ISO 14001', 'Safety', 'Wastewater', 'Audit']],
  ['comp_acecook_vn', 'Chuyên viên Phân tích Kinh doanh', 'Trí tuệ nhân tạo & Dữ liệu', 'Đà Nẵng', 'KCN Hòa Khánh · Liên Chiểu', 'Middle', 'onsite', 18, 28, ['SQL', 'PowerBI', 'FMCG Sales', 'Excel']],
  ['comp_acecook_vn', 'Trưởng nhóm Kinh doanh Kênh GT', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'KCN Tân Bình · Tân Phú', 'Trưởng nhóm / Lead', 'onsite', 30, 46, ['General Trade', 'Distributor Mgmt', 'KPI', 'FMCG']],

  // 23. TH Group (6)
  ['comp_th_group', 'Trưởng phòng Quản trị Trang trại Công nghệ cao', 'Quản trị Sản phẩm', 'Nghệ An', 'Nghĩa Đàn · Cụm Trang trại TH', 'Trưởng phòng / Head', 'onsite', 55, 85, ['AgriTech', 'Operations', 'IoT Farm', 'Leadership']],
  ['comp_th_group', 'Chuyên viên Marketing Số & eCommerce', 'Marketing & Tăng trưởng', 'Hà Nội', 'Ba Đình · Hoàng Cầu', 'Middle', 'hybrid', 20, 32, ['Performance Ads', 'TikTok Shop', 'CRM', 'GA4']],
  ['comp_th_group', 'Data Engineer - Smart Agriculture', 'Trí tuệ nhân tạo & Dữ liệu', 'Nghệ An', 'Nghĩa Đàn · Cụm Trang trại TH', 'Middle', 'hybrid', 26, 40, ['Python', 'SQL', 'IoT Data', 'Cloud']],
  ['comp_th_group', 'Kỹ sư Điện - Điều khiển Nhà máy Sữa', 'Công nghệ thông tin', 'Thanh Hóa', 'Thọ Xuân · Cụm sản xuất', 'Junior', 'onsite', 15, 23, ['PLC', 'Inverter', 'SCADA', 'Maintenance']],
  ['comp_th_group', 'Senior Financial Analyst', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 1 · Nguyễn Thị Minh Khai', 'Senior', 'hybrid', 30, 46, ['FP&A', 'FMCG', 'Budgeting', 'SAP']],
  ['comp_th_group', 'Key Account Manager', 'Kinh doanh & B2B Sales', 'Hà Nội', 'Ba Đình · Hoàng Cầu', 'Lead / Manager', 'onsite', 34, 52, ['Modern Trade', 'Negotiation', 'FMCG', 'P&L']],

  // 24. C.P. Vietnam (6)
  ['comp_cp_vn', 'SAP ERP Support Specialist', 'Công nghệ thông tin', 'Đồng Nai', 'KCN Biên Hòa II · Biên Hòa', 'Middle', 'onsite', 22, 35, ['SAP', 'ABAP', 'SQL', 'Support']],
  ['comp_cp_vn', 'Kỹ sư Vận hành Nhà máy Thực phẩm', 'Quản trị Sản phẩm', 'Bình Dương', 'KCN Mỹ Phước II · Bến Cát', 'Junior', 'onsite', 15, 22, ['HACCP', 'ISO 22000', 'Production', 'Kaizen']],
  ['comp_cp_vn', 'Chuyên viên Tài chính Chuỗi trang trại', 'Tài chính & Fintech', 'Long An', 'KCN Nhựt Chánh · Bến Lức', 'Middle', 'onsite', 18, 28, ['Cost Accounting', 'Excel', 'ERP', 'Reporting']],
  ['comp_cp_vn', 'Export Sales Executive', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'Quận 1 · Centec Tower', 'Middle', 'onsite', 20, 34, ['Export', 'Logistics', 'B2B', 'English']],
  ['comp_cp_vn', 'Logistics & Cold Chain Lead', 'Quản trị Sản phẩm', 'Đồng Nai', 'KCN Biên Hòa II · Biên Hòa', 'Trưởng nhóm / Lead', 'onsite', 32, 48, ['Cold Chain', 'Fleet Mgmt', 'WMS', 'KPI']],
  ['comp_cp_vn', 'Management Trainee (AgriTech)', 'Quản trị Sản phẩm', 'Đồng Nai', 'KCN Biên Hòa II · Biên Hòa', 'Fresher', 'onsite', 14, 20, ['Leadership', 'Analytics', 'English', 'Problem Solving']],

  // 25. Vietjet Air (6)
  ['comp_vietjet', 'Aviation Software Engineer', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Tân Bình · Sân bay Tân Sơn Nhất', 'Senior', 'hybrid', 36, 56, ['Java', 'Node.js', 'AWS', 'Microservices'], true],
  ['comp_vietjet', 'Revenue Management Analyst', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Tân Bình · Vietjet Plaza', 'Middle', 'onsite', 22, 34, ['Pricing', 'SQL', 'Forecasting', 'Excel']],
  ['comp_vietjet', 'Digital Marketing Lead', 'Marketing & Tăng trưởng', 'Hà Nội', 'Hoàn Kiếm · Trung tâm', 'Trưởng nhóm / Lead', 'hybrid', 32, 48, ['Paid Media', 'SEO', 'AppsFlyer', 'Aviation']],
  ['comp_vietjet', 'Airport Station Manager', 'Quản trị Sản phẩm', 'Khánh Hòa', 'Sân bay Quốc tế Cam Ranh', 'Lead / Manager', 'onsite', 35, 55, ['Ground Ops', 'Safety', 'Team Leadership', 'English']],
  ['comp_vietjet', 'Data Scientist - Flight Optimization', 'Trí tuệ nhân tạo & Dữ liệu', 'Đà Nẵng', 'Sân bay Quốc tế Đà Nẵng', 'Senior', 'hybrid', 38, 60, ['Python', 'Optimization', 'ML', 'SQL']],
  ['comp_vietjet', 'Corporate Travel Sales Executive', 'Kinh doanh & B2B Sales', 'Hà Nội', 'Hoàn Kiếm · Trung tâm', 'Junior', 'onsite', 15, 25, ['B2B Sales', 'Aviation', 'CRM', 'Negotiation']],

  // 26. DHL Vietnam (6)
  ['comp_dhl_vn', 'Warehouse Automation Engineer', 'Công nghệ thông tin', 'Bình Dương', 'KCN VSIP II · Thủ Dầu Một', 'Middle', 'onsite', 26, 40, ['WMS', 'Robotics', 'SQL', 'Lean']],
  ['comp_dhl_vn', 'Freight Forwarding Operations Manager', 'Quản trị Sản phẩm', 'Hải Phòng', 'KCN Đình Vũ · Hải An', 'Lead / Manager', 'onsite', 38, 58, ['Sea/Air Freight', 'Customs', 'P&L', 'English']],
  ['comp_dhl_vn', 'Key Account Manager - Tech Sector', 'Kinh doanh & B2B Sales', 'Bắc Ninh', 'KCN Yên Phong', 'Lead / Manager', 'onsite', 36, 56, ['B2B Logistics', 'Contract', 'CRM', 'English']],
  ['comp_dhl_vn', 'Supply Chain Data Analyst', 'Trí tuệ nhân tạo & Dữ liệu', 'TP. Hồ Chí Minh', 'Tân Bình · e.town', 'Middle', 'hybrid', 24, 38, ['PowerBI', 'SQL', 'Python', 'KPI']],
  ['comp_dhl_vn', 'Senior Pricing Specialist', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Tân Bình · e.town', 'Senior', 'hybrid', 30, 46, ['Freight Pricing', 'Excel', 'Margin Analysis', 'English']],
  ['comp_dhl_vn', 'Customer Solutions Executive', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'Tân Bình · e.town', 'Junior', 'onsite', 15, 22, ['Customer Care', 'Export/Import', 'English', 'CRM']],

  // 27. Bệnh viện Tâm Anh (6)
  ['comp_tamanh', 'HealthTech Product Manager', 'Quản trị Sản phẩm', 'Hà Nội', 'Long Biên · 108 Hoàng Như Tiếp', 'Senior', 'onsite', 38, 58, ['HIS/EMR', 'Patient App', 'Agile', 'Healthcare']],
  ['comp_tamanh', 'AI Medical Imaging Engineer', 'Trí tuệ nhân tạo & Dữ liệu', 'TP. Hồ Chí Minh', 'Tân Bình · 2B Phổ Quang', 'Senior', 'hybrid', 45, 72, ['Python', 'PyTorch', 'DICOM', 'Computer Vision'], true],
  ['comp_tamanh', 'Senior Backend Engineer (.NET)', 'Công nghệ thông tin', 'Hà Nội', 'Long Biên · 108 Hoàng Như Tiếp', 'Senior', 'onsite', 32, 50, ['.NET Core', 'SQL Server', 'HL7/FHIR', 'Microservices']],
  ['comp_tamanh', 'Digital Communications Specialist', 'Marketing & Tăng trưởng', 'TP. Hồ Chí Minh', 'Tân Bình · 2B Phổ Quang', 'Middle', 'onsite', 18, 28, ['Content Medical', 'SEO', 'PR', 'Social']],
  ['comp_tamanh', 'Chuyên viên Tài chính Bệnh viện', 'Tài chính & Fintech', 'Hà Nội', 'Long Biên · 108 Hoàng Như Tiếp', 'Middle', 'onsite', 20, 30, ['BHYT', 'Accounting', 'Cost Analysis', 'Excel']],
  ['comp_tamanh', 'UX Designer - Digital Clinic', 'Thiết kế Sản phẩm (UI/UX)', 'TP. Hồ Chí Minh', 'Tân Bình · 2B Phổ Quang', 'Middle', 'hybrid', 24, 36, ['Figma', 'Mobile UX', 'Accessibility', 'Prototyping']],

  // 28. Dược Hậu Giang (6)
  ['comp_dhg_pharma', 'Trưởng phòng Đảm bảo Chất lượng QA', 'Quản trị Sản phẩm', 'Cần Thơ', 'Ninh Kiều · 288 Bis Nguyễn Văn Cừ', 'Trưởng phòng / Head', 'onsite', 50, 78, ['Japan-GMP', 'QA', 'Audit', 'Leadership']],
  ['comp_dhg_pharma', 'Chuyên viên Phân tích Dữ liệu Thị trường Dược', 'Trí tuệ nhân tạo & Dữ liệu', 'TP. Hồ Chí Minh', 'Quận 3 · Pasteur', 'Middle', 'hybrid', 22, 34, ['SQL', 'PowerBI', 'IQVIA', 'Excel']],
  ['comp_dhg_pharma', 'Kỹ sư Tự động hóa Dây chuyền Dược', 'Công nghệ thông tin', 'Cần Thơ', 'KCN Tân Phú Thạnh', 'Junior', 'onsite', 16, 24, ['PLC', 'SCADA', 'GMP', 'Maintenance']],
  ['comp_dhg_pharma', 'Brand Executive (OTC)', 'Marketing & Tăng trưởng', 'TP. Hồ Chí Minh', 'Quận 3 · Pasteur', 'Middle', 'onsite', 20, 30, ['Brand', 'Digital', 'Pharmacy Channel', 'Trade']],
  ['comp_dhg_pharma', 'Trình dược viên Kênh Bệnh viện', 'Kinh doanh & B2B Sales', 'Đà Nẵng', 'Hải Châu · Trung tâm', 'Middle', 'onsite', 18, 32, ['ETC Sales', 'Medical', 'Negotiation', 'CRM']],
  ['comp_dhg_pharma', 'Chuyên viên Kế toán Chi phí Sản xuất', 'Tài chính & Fintech', 'Cần Thơ', 'Ninh Kiều · 288 Bis Nguyễn Văn Cừ', 'Junior', 'onsite', 13, 20, ['Cost Accounting', 'ERP', 'Excel', 'VAS']],

  // 29. Tập đoàn Hoa Sen (6)
  ['comp_hoasen', 'Giám đốc Chi nhánh Vật liệu Xây dựng', 'Kinh doanh & B2B Sales', 'Nghệ An', 'TP. Vinh · Hoa Sen Home', 'Giám đốc / Director', 'onsite', 45, 72, ['Retail P&L', 'B2B', 'Branch Mgmt', 'Construction']],
  ['comp_hoasen', 'Kỹ sư Cơ khí Nhà máy Tôn mạ', 'Quản trị Sản phẩm', 'Bà Rịa - Vũng Tàu', 'KCN Phú Mỹ I · Phú Mỹ', 'Middle', 'onsite', 20, 30, ['Mechanical', 'Maintenance', 'Safety', 'TPM']],
  ['comp_hoasen', 'Trưởng nhóm Kinh doanh Xuất khẩu', 'Kinh doanh & B2B Sales', 'Bình Dương', 'KCN Sóng Thần II · Dĩ An', 'Trưởng nhóm / Lead', 'onsite', 34, 52, ['Steel Export', 'LC', 'International Sales', 'English']],
  ['comp_hoasen', 'Chuyên viên Triển khai ERP', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Quận 2 · Văn phòng Đại diện', 'Middle', 'onsite', 22, 34, ['ERP', 'SQL', 'BI', 'Retail Ops']],
  ['comp_hoasen', 'Chuyên viên Marketing Chuỗi Hoa Sen Home', 'Marketing & Tăng trưởng', 'Quảng Nam', 'Tam Kỳ · Trung tâm', 'Junior', 'onsite', 14, 22, ['Local Marketing', 'Event', 'Social Ads', 'Trade']],
  ['comp_hoasen', 'Chuyên viên Tài chính Tín dụng', 'Tài chính & Fintech', 'Bình Dương', 'KCN Sóng Thần II · Dĩ An', 'Middle', 'onsite', 20, 30, ['Treasury', 'Banking', 'Cashflow', 'Excel']],

  // 30. MobiFone (6)
  ['comp_mobifone', 'Kỹ sư Mạng 5G & Tối ưu Vô tuyến', 'Công nghệ thông tin', 'Hà Nội', 'Cầu Giấy · Duy Tân', 'Middle', 'onsite', 26, 40, ['5G NR', 'RAN', 'Linux', 'RF Optimization']],
  ['comp_mobifone', 'Chuyên viên AI & Phân tích Dữ liệu Viễn thông', 'Trí tuệ nhân tạo & Dữ liệu', 'TP. Hồ Chí Minh', 'Quận 10 · Tô Hiến Thành', 'Senior', 'hybrid', 36, 56, ['Python', 'Spark', 'ML', 'Telecom Churn']],
  ['comp_mobifone', 'Product Manager - Cloud B2B', 'Quản trị Sản phẩm', 'Hà Nội', 'Cầu Giấy · Duy Tân', 'Senior', 'hybrid', 38, 58, ['IaaS/PaaS', 'Enterprise', 'Pricing', 'Agile']],
  ['comp_mobifone', 'Chuyên viên Kinh doanh Giải pháp Số', 'Kinh doanh & B2B Sales', 'Đà Nẵng', 'Hải Châu · Nguyễn Văn Linh', 'Middle', 'onsite', 20, 34, ['B2B GovTech', 'ICT', 'Tender', 'CRM']],
  ['comp_mobifone', 'Chuyên viên An toàn Thông tin SOC', 'Công nghệ thông tin', 'Cần Thơ', 'Ninh Kiều · Trung tâm', 'Middle', 'onsite', 22, 34, ['SIEM', 'Firewall', 'PenTest', 'SOC']],
  ['comp_mobifone', 'Chuyên viên Digital Growth', 'Marketing & Tăng trưởng', 'Hà Nội', 'Cầu Giấy · Duy Tân', 'Junior', 'hybrid', 16, 25, ['Performance Ads', 'App Growth', 'GA4', 'Content']],

  // 31. Novaland (5)
  ['comp_novaland', 'Project Finance Manager', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Quận 3 · 65 Nguyễn Du', 'Lead / Manager', 'onsite', 45, 70, ['Real Estate Finance', 'Debt Structuring', 'Model', 'English']],
  ['comp_novaland', 'Trưởng nhóm Pháp lý Dự án BĐS', 'Quản trị Sản phẩm', 'Đồng Nai', 'Biên Hòa · Aqua City', 'Trưởng nhóm / Lead', 'onsite', 36, 54, ['Land Law', 'Permit', 'Contract', 'Compliance']],
  ['comp_novaland', 'Chuyên viên Quản lý Xây dựng Hạ tầng', 'Quản trị Sản phẩm', 'Bà Rịa - Vũng Tàu', 'Xuyên Mộc · Hồ Tràm', 'Middle', 'onsite', 22, 35, ['Civil Eng', 'AutoCAD', 'QS', 'Site Mgmt']],
  ['comp_novaland', 'Senior Marketing Manager - Hospitality', 'Marketing & Tăng trưởng', 'TP. Hồ Chí Minh', 'Quận 3 · 65 Nguyễn Du', 'Lead / Manager', 'onsite', 40, 62, ['Real Estate Mkt', 'PR', 'Events', 'Digital']],
  ['comp_novaland', 'Chuyên viên Kinh doanh Bất động sản Dự án', 'Kinh doanh & B2B Sales', 'TP. Hồ Chí Minh', 'TP. Thủ Đức · Gallery', 'Middle', 'onsite', 20, 50, ['Real Estate Sales', 'Consultative', 'CRM', 'Negotiation']],

  // 32. Tập đoàn Đất Xanh (5)
  ['comp_datxanh', 'PropTech Fullstack Engineer', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Bình Thạnh · 2W Ung Văn Khiêm', 'Senior', 'hybrid', 36, 55, ['React', 'Node.js', 'PostgreSQL', 'AWS']],
  ['comp_datxanh', 'Giám đốc Kinh doanh Dự án Khu Đông', 'Kinh doanh & B2B Sales', 'Bình Dương', 'TP. Thuận An · Trung tâm', 'Giám đốc / Director', 'onsite', 55, 95, ['Real Estate P&L', 'Sales Force', 'Brokerage', 'Closing']],
  ['comp_datxanh', 'Chuyên viên Thiết kế UI/UX PropTech', 'Thiết kế Sản phẩm (UI/UX)', 'TP. Hồ Chí Minh', 'Bình Thạnh · 2W Ung Văn Khiêm', 'Middle', 'hybrid', 22, 34, ['Figma', 'Map UX', 'Web App', 'Design System']],
  ['comp_datxanh', 'Chuyên viên Phân tích Đầu tư Dự án', 'Tài chính & Fintech', 'Quảng Nam', 'Hội An · Trung tâm', 'Middle', 'onsite', 22, 34, ['Feasibility Study', 'Financial Modeling', 'Land', 'Excel']],
  ['comp_datxanh', 'Performance Ads Lead', 'Marketing & Tăng trưởng', 'Hà Nội', 'Thanh Xuân · Trung tâm', 'Trưởng nhóm / Lead', 'hybrid', 28, 44, ['Meta Ads', 'Google Ads', 'Lead Gen', 'CRM']],

  // 33. Sanofi Vietnam (5)
  ['comp_sanofi_vn', 'Manufacturing Excellence Lead', 'Quản trị Sản phẩm', 'TP. Hồ Chí Minh', 'Khu Công nghệ cao · TP. Thủ Đức', 'Trưởng nhóm / Lead', 'onsite', 42, 65, ['EU-GMP', 'Lean Six Sigma', 'Pharma Ops', 'English']],
  ['comp_sanofi_vn', 'Regulatory Affairs Manager', 'Quản trị Sản phẩm', 'TP. Hồ Chí Minh', 'Quận 4 · 10 Hàm Nghi', 'Lead / Manager', 'hybrid', 46, 72, ['Pharma RA', 'MOH Filing', 'Compliance', 'English']],
  ['comp_sanofi_vn', 'Digital Data Analyst', 'Trí tuệ nhân tạo & Dữ liệu', 'TP. Hồ Chí Minh', 'Quận 4 · 10 Hàm Nghi', 'Middle', 'hybrid', 28, 44, ['Python', 'SQL', 'Tableau', 'Healthcare Data']],
  ['comp_sanofi_vn', 'Medical Science Liaison', 'Kinh doanh & B2B Sales', 'Hà Nội', 'Đống Đa · Lotte Center', 'Senior', 'hybrid', 35, 55, ['Clinical Data', 'KOL Engagement', 'Medicine', 'English']],
  ['comp_sanofi_vn', 'Supply Chain Planner', 'Tài chính & Fintech', 'TP. Hồ Chí Minh', 'Khu Công nghệ cao · TP. Thủ Đức', 'Middle', 'hybrid', 24, 38, ['SAP APO', 'Demand Planning', 'Cold Chain', 'Excel']],

  // 34. VUS (5)
  ['comp_vus', 'EdTech Product Manager', 'Quản trị Sản phẩm', 'TP. Hồ Chí Minh', 'Quận 1 · 189 Nguyễn Thị Minh Khai', 'Senior', 'hybrid', 38, 58, ['LMS', 'Gamification', 'Mobile App', 'SQL']],
  ['comp_vus', 'Senior React Native Developer', 'Công nghệ thông tin', 'TP. Hồ Chí Minh', 'Quận 1 · 189 Nguyễn Thị Minh Khai', 'Senior', 'hybrid', 36, 54, ['React Native', 'TypeScript', 'GraphQL', 'CI/CD']],
  ['comp_vus', 'Academic Campus Manager', 'Quản trị Sản phẩm', 'Bình Dương', 'Thủ Dầu Một · Cơ sở VUS', 'Lead / Manager', 'onsite', 28, 42, ['Education Mgmt', 'Operations', 'Customer Care', 'English']],
  ['comp_vus', 'Lead Generation Marketing Specialist', 'Marketing & Tăng trưởng', 'Đồng Nai', 'Biên Hòa · Cơ sở VUS', 'Middle', 'onsite', 18, 28, ['Facebook Ads', 'CRM', 'Events', 'Copywriting']],
  ['comp_vus', 'UI/UX Designer (Learning App)', 'Thiết kế Sản phẩm (UI/UX)', 'Hà Nội', 'Cầu Giấy · Trung tâm', 'Middle', 'hybrid', 22, 34, ['Figma', 'EdTech UX', 'Animation', 'User Research']],
];

function isEnglishTitle(title: string): boolean {
  return !/[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i.test(title);
}

function buildDescription(companyName: string, title: string, level: string, district: string, location: string, skills: string[]): string {
  if (isEnglishTitle(title)) {
    return `${companyName} is hiring a ${title} (${level}) in ${district}, ${location}. Join a high-impact team delivering real products, operational excellence, and measurable growth across Vietnam.\n\nKey focus areas: ${skills.join(', ')}.`;
  }
  return `${companyName} tuyển dụng vị trí ${title} (${level}) làm việc tại ${district}, ${location}. Tham gia đội ngũ chuyên nghiệp, trực tiếp tạo ra giá trị thực tế và phát triển sự nghiệp bền vững trên toàn quốc.\n\nKỹ năng trọng tâm: ${skills.join(', ')}.`;
}

function buildRequirements(title: string, level: string, skills: string[]): string[] {
  const en = isEnglishTitle(title);
  if (en) {
    const exp =
      /director|head|giám đốc|trưởng phòng/i.test(level)
        ? '6–10+ years of domain experience with proven people leadership'
        : /lead|manager|senior|trưởng nhóm/i.test(level)
        ? '3–6+ years of hands-on experience in a similar role'
        : /fresher/i.test(level)
        ? 'Recent graduate or up to 1 year of relevant internship/project experience'
        : '1–3+ years of practical industry experience';
    return [
      exp,
      `Solid command of ${skills.slice(0, 4).join(', ')}`,
      'Clear communication, ownership mindset, and cross-team collaboration',
    ];
  }
  const exp =
    /director|head|giám đốc|trưởng phòng/i.test(level)
      ? 'Tối thiểu 6–10 năm kinh nghiệm và năng lực dẫn dắt đội ngũ quy mô lớn'
      : /lead|manager|senior|trưởng nhóm/i.test(level)
      ? 'Từ 3–6 năm kinh nghiệm thực chiến ở vị trí tương đương'
      : /fresher/i.test(level)
      ? 'Sinh viên mới tốt nghiệp hoặc dưới 1 năm kinh nghiệm thực tập/dự án'
      : 'Từ 1–3 năm kinh nghiệm chuyên môn trong lĩnh vực liên quan';
  return [
    exp,
    `Thành thạo kỹ năng trọng tâm: ${skills.slice(0, 4).join(', ')}`,
    'Tư duy chủ động, giải quyết vấn đề linh hoạt và phối hợp nhóm tốt',
  ];
}

function buildBenefits(title: string, salaryLabel: string): string[] {
  if (isEnglishTitle(title)) {
    return [
      `Competitive package: ${salaryLabel} Gross + 13th-month bonus`,
      'Premium healthcare insurance and annual performance review',
      'Shuttle bus / allowance (for industrial parks) and training budget',
    ];
  }
  return [
    `Thu nhập cạnh tranh: ${salaryLabel} Gross + thưởng tháng 13 & KPI`,
    'Bảo hiểm sức khỏe cao cấp và xét tăng lương định kỳ hàng năm',
    'Hỗ trợ xe đưa đón / phụ cấp đi lại và ngân sách đào tạo chuyên môn',
  ];
}

export const BATCH3_JOBS: Job[] = BATCH3_JOB_SPECS.map((spec, idx) => {
  const [companyId, title, category, location, district, level, workMode, salaryMin, salaryMax, skills, isUrgent] = spec;
  const company = C_MAP.get(companyId)!;
  const coords = COORDS[location] || COORDS['TP. Hồ Chí Minh'];
  const jitterLat = ((idx % 9) - 4) * 0.006;
  const jitterLng = ((idx % 7) - 3) * 0.007;
  const salaryLabel = `${salaryMin} - ${salaryMax} triệu VNĐ`;
  const referralBonusVnd = salaryMax >= 80 ? 25000000 : salaryMax >= 50 ? 12000000 : salaryMax >= 30 ? 7000000 : 4000000;

  return {
    id: `real_b3_job_${String(idx + 1).padStart(3, '0')}`,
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
    description: buildDescription(company.name, title, level, district, location, skills),
    requirements: buildRequirements(title, level, skills),
    benefits: buildBenefits(title, salaryLabel),
    skills: skills.slice(0, 15),
    status: 'active',
    isUrgent: Boolean(isUrgent) || idx % 6 === 0,
    isFeatured: idx % 10 === 0,
    applicantsCount: 6 + (idx % 31),
    viewsCount: 310 + (idx % 18) * 65,
    deadline: idx % 3 === 0 ? '31/01/2027' : idx % 3 === 1 ? '20/02/2027' : '15/03/2027',
    responseRatePct: 84 + (idx % 14),
    avgResponseHours: 8 + (idx % 20),
    postedDaysAgo: 1 + (idx % 12),
    marketSalaryDeltaPct: 5 + (idx % 16),
    taxVerifiedCompany: true,
  };
});

export const BATCH3_OFFICIAL_URLS: Record<string, { source: string; url: string }> =
  BATCH3_JOBS.reduce<Record<string, { source: string; url: string }>>((acc, job) => {
    const company = C_MAP.get(job.companyId);
    if (company?.website) {
      acc[job.id] = { source: 'Careers', url: company.website };
    }
    return acc;
  }, {});
