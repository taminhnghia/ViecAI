import { Company } from '../types';

export const OFFICE_PHOTOS = {
  hero: '/src/assets/images/hero_vietnam_career_1797479738977.jpg',
  techCampus: '/src/assets/images/office_tech_campus_1797479738896.jpg',
  digitalStudio: '/src/assets/images/office_digital_studio_1797479740100.jpg',
  fintechHq: '/src/assets/images/office_fintech_hq_1797479739087.jpg',
  commerceHub: '/src/assets/images/office_commerce_hub_1797479740870.jpg',
  semiconductorPlant: '/src/assets/images/office_semiconductor_plant_1797752156350.jpg',
  automotiveFactory: '/src/assets/images/office_automotive_factory_1797752155654.jpg',
  bankingTower: '/src/assets/images/office_banking_tower_1797752156184.jpg',
  retailFlagship: '/src/assets/images/office_retail_flagship_1797752159163.jpg',
  healthcareCenter: '/src/assets/images/office_healthcare_center_1797752159329.jpg',
  logisticsAviation: '/src/assets/images/office_logistics_aviation_1797752157654.jpg',
} as const;

export type OfficePhotoKey = keyof typeof OFFICE_PHOTOS;

export const HR_AVATAR_BASE = [
  '/src/assets/images/avatar_thao_hr_1797482560419.jpg',
  '/src/assets/images/avatar_minh_pm_1797482561449.jpg',
  '/src/assets/images/avatar_linh_fe_1797482561438.jpg',
  '/src/assets/images/avatar_khoa_ai_1797482565478.jpg',
] as const;

export interface CompanyBrandIdentity {
  monogram: string;
  primary: string;
  secondary: string;
  cover: OfficePhotoKey;
  gallery: [OfficePhotoKey, OfficePhotoKey, OfficePhotoKey];
  facilityLabel: string;
}

const FOCAL_CROPS = [
  '15% 40%',
  '85% 35%',
  '50% 25%',
  '25% 65%',
  '75% 60%',
  '40% 50%',
  '65% 30%',
  '30% 20%',
  '80% 70%',
  '50% 75%',
  '20% 55%',
  '60% 45%',
] as const;

export const COMPANY_BRAND_MAP: Record<string, CompanyBrandIdentity> = {
  // 4 Base Flagships
  comp_saigon_cloud: { monogram: 'SC', primary: '#1D4ED8', secondary: '#0F172A', cover: 'techCampus', gallery: ['techCampus', 'digitalStudio', 'hero'], facilityLabel: 'Cloud Campus · Quận 1' },
  comp_vietpay_fintech: { monogram: 'VP', primary: '#047857', secondary: '#064E3B', cover: 'bankingTower', gallery: ['bankingTower', 'fintechHq', 'commerceHub'], facilityLabel: 'FinTech HQ · Cầu Giấy' },
  comp_novacraft_studio: { monogram: 'NC', primary: '#7C3AED', secondary: '#312E81', cover: 'digitalStudio', gallery: ['digitalStudio', 'retailFlagship', 'techCampus'], facilityLabel: 'Product Studio · Đà Nẵng' },
  comp_khangviet_commerce: { monogram: 'KV', primary: '#EA580C', secondary: '#7C2D12', cover: 'commerceHub', gallery: ['commerceHub', 'retailFlagship', 'techCampus'], facilityLabel: 'AI Hub · Quận 7' },

  // 16 Real External Enterprises
  comp_momo_mservice: { monogram: 'MM', primary: '#A50064', secondary: '#6D0042', cover: 'fintechHq', gallery: ['fintechHq', 'retailFlagship', 'bankingTower'], facilityLabel: 'Phú Mỹ Hưng HQ · Q.7' },
  comp_vng_corp: { monogram: 'VNG', primary: '#F37021', secondary: '#B45309', cover: 'techCampus', gallery: ['techCampus', 'hero', 'digitalStudio'], facilityLabel: 'VNG Campus · Q.7' },
  comp_grab_vn: { monogram: 'GR', primary: '#00B14F', secondary: '#065F46', cover: 'logisticsAviation', gallery: ['logisticsAviation', 'techCampus', 'retailFlagship'], facilityLabel: 'R&D Hub · TP.HCM' },
  comp_nab_vn: { monogram: 'NAB', primary: '#C8102E', secondary: '#111827', cover: 'bankingTower', gallery: ['bankingTower', 'fintechHq', 'hero'], facilityLabel: 'Innovation Centre · Q.4' },
  comp_techcombank: { monogram: 'TCB', primary: '#ED1C24', secondary: '#7F1D1D', cover: 'bankingTower', gallery: ['bankingTower', 'hero', 'fintechHq'], facilityLabel: 'Techcombank Tower · HN' },
  comp_mbbank: { monogram: 'MB', primary: '#141ED2', secondary: '#1E1B4B', cover: 'fintechHq', gallery: ['fintechHq', 'bankingTower', 'techCampus'], facilityLabel: 'MB Tower · Lê Văn Lương' },
  comp_fpt_software: { monogram: 'FPT', primary: '#0066B3', secondary: '#F37021', cover: 'techCampus', gallery: ['techCampus', 'semiconductorPlant', 'hero'], facilityLabel: 'F-Town Campus · TP.HCM' },
  comp_viettel_group: { monogram: 'VT', primary: '#EE0033', secondary: '#881337', cover: 'semiconductorPlant', gallery: ['semiconductorPlant', 'techCampus', 'logisticsAviation'], facilityLabel: 'Viettel HQ · Cầu Giấy' },
  comp_axon_vn: { monogram: 'AX', primary: '#111827', secondary: '#F59E0B', cover: 'digitalStudio', gallery: ['digitalStudio', 'techCampus', 'hero'], facilityLabel: 'R&D Center · Tân Bình' },
  comp_opswat_vn: { monogram: 'OW', primary: '#0284C7', secondary: '#0C4A6E', cover: 'semiconductorPlant', gallery: ['semiconductorPlant', 'techCampus', 'fintechHq'], facilityLabel: 'Cybersecurity Lab · HCM' },
  comp_katalon: { monogram: 'KT', primary: '#3B82F6', secondary: '#1E3A8A', cover: 'digitalStudio', gallery: ['digitalStudio', 'commerceHub', 'techCampus'], facilityLabel: 'SaaS HQ · TP.HCM' },
  comp_money_forward: { monogram: 'MF', primary: '#0EA5E9', secondary: '#0369A1', cover: 'fintechHq', gallery: ['fintechHq', 'retailFlagship', 'digitalStudio'], facilityLabel: 'Japan FinTech Hub · HCM' },
  comp_chotot_carousell: { monogram: 'CT', primary: '#EAB308', secondary: '#92400E', cover: 'retailFlagship', gallery: ['retailFlagship', 'commerceHub', 'digitalStudio'], facilityLabel: 'E-Commerce HQ · Q.1' },
  comp_misa_jsc: { monogram: 'MS', primary: '#005BAC', secondary: '#1E3A8A', cover: 'commerceHub', gallery: ['commerceHub', 'bankingTower', 'techCampus'], facilityLabel: 'MISA Tower · Cầu Giấy' },
  comp_bosch_vn: { monogram: 'BS', primary: '#E20015', secondary: '#005691', cover: 'automotiveFactory', gallery: ['automotiveFactory', 'semiconductorPlant', 'techCampus'], facilityLabel: 'BGSW Campus · Tân Bình' },
  comp_rikkeisoft: { monogram: 'RK', primary: '#B91C1C', secondary: '#450A0A', cover: 'techCampus', gallery: ['techCampus', 'digitalStudio', 'commerceHub'], facilityLabel: 'Handico Tower · HN' },

  // 24 More Real Enterprises
  comp_kms_tech: { monogram: 'KMS', primary: '#00629B', secondary: '#0C4A6E', cover: 'digitalStudio', gallery: ['digitalStudio', 'techCampus', 'hero'], facilityLabel: 'KMS Campus · Tân Bình' },
  comp_nashtech: { monogram: 'NT', primary: '#D91A2A', secondary: '#7F1D1D', cover: 'techCampus', gallery: ['techCampus', 'fintechHq', 'digitalStudio'], facilityLabel: 'Etown Hub · TP.HCM' },
  comp_tma_solutions: { monogram: 'TMA', primary: '#0072CE', secondary: '#0F172A', cover: 'semiconductorPlant', gallery: ['semiconductorPlant', 'techCampus', 'commerceHub'], facilityLabel: 'TMA Lab · Q.12 & QN' },
  comp_cmc_global: { monogram: 'CMC', primary: '#0066B3', secondary: '#0369A1', cover: 'hero', gallery: ['hero', 'techCampus', 'bankingTower'], facilityLabel: 'CMC Tower · Duy Tân' },
  comp_sun_asterisk: { monogram: 'SUN', primary: '#E11D48', secondary: '#9F1239', cover: 'retailFlagship', gallery: ['retailFlagship', 'digitalStudio', 'techCampus'], facilityLabel: 'Creative Studio · HN' },
  comp_ntq_solution: { monogram: 'NTQ', primary: '#2563EB', secondary: '#1E3A8A', cover: 'commerceHub', gallery: ['commerceHub', 'techCampus', 'digitalStudio'], facilityLabel: 'NTQ Hub · Phạm Hùng' },
  comp_sotatek: { monogram: 'ST', primary: '#4F46E5', secondary: '#312E81', cover: 'digitalStudio', gallery: ['digitalStudio', 'hero', 'techCampus'], facilityLabel: 'Sota Holdings · HN' },
  comp_onemount: { monogram: '1M', primary: '#0F766E', secondary: '#115E59', cover: 'hero', gallery: ['hero', 'commerceHub', 'bankingTower'], facilityLabel: 'One Mount · Times City' },
  comp_cake_vpbank: { monogram: 'CK', primary: '#EC4899', secondary: '#BE185D', cover: 'fintechHq', gallery: ['fintechHq', 'digitalStudio', 'retailFlagship'], facilityLabel: 'AI Bank · Cầu Giấy' },
  comp_vnpay: { monogram: 'VNP', primary: '#005BAA', secondary: '#E31837', cover: 'bankingTower', gallery: ['bankingTower', 'fintechHq', 'commerceHub'], facilityLabel: 'VNPAY HQ · Đống Đa' },
  comp_vietcombank: { monogram: 'VCB', primary: '#00703C', secondary: '#064E3B', cover: 'bankingTower', gallery: ['bankingTower', 'hero', 'fintechHq'], facilityLabel: 'VCB Tower · Hoàn Kiếm' },
  comp_bidv: { monogram: 'BIDV', primary: '#006B68', secondary: '#D97706', cover: 'bankingTower', gallery: ['bankingTower', 'fintechHq', 'hero'], facilityLabel: 'BIDV Tower · HN' },
  comp_kiotviet: { monogram: 'KV', primary: '#0070F4', secondary: '#1E3A8A', cover: 'retailFlagship', gallery: ['retailFlagship', 'commerceHub', 'techCampus'], facilityLabel: 'Citigo HQ · Hai Bà Trưng' },
  comp_sapo: { monogram: 'SP', primary: '#0088FF', secondary: '#0369A1', cover: 'commerceHub', gallery: ['commerceHub', 'retailFlagship', 'digitalStudio'], facilityLabel: 'Sapo HQ · Đống Đa' },
  comp_ghn: { monogram: 'GHN', primary: '#F26522', secondary: '#9A3412', cover: 'logisticsAviation', gallery: ['logisticsAviation', 'commerceHub', 'automotiveFactory'], facilityLabel: 'Smart Hub · Q.10' },
  comp_viettel_post: { monogram: 'VTP', primary: '#EE0033', secondary: '#7F1D1D', cover: 'logisticsAviation', gallery: ['logisticsAviation', 'semiconductorPlant', 'commerceHub'], facilityLabel: 'Logistics HQ · HN' },
  comp_vinamilk: { monogram: 'VNM', primary: '#0213B0', secondary: '#1E3A8A', cover: 'retailFlagship', gallery: ['retailFlagship', 'healthcareCenter', 'automotiveFactory'], facilityLabel: 'Vinamilk Tower · Q.7' },
  comp_pnj: { monogram: 'PNJ', primary: '#003A70', secondary: '#D4AF37', cover: 'retailFlagship', gallery: ['retailFlagship', 'bankingTower', 'hero'], facilityLabel: 'PNJ Flagship · Phú Nhuận' },
  comp_mwg: { monogram: 'MWG', primary: '#EAB308', secondary: '#111827', cover: 'commerceHub', gallery: ['commerceHub', 'retailFlagship', 'logisticsAviation'], facilityLabel: 'MWG Campus · Thủ Đức' },
  comp_amanotes: { monogram: 'AM', primary: '#7C3AED', secondary: '#4C1D95', cover: 'digitalStudio', gallery: ['digitalStudio', 'retailFlagship', 'techCampus'], facilityLabel: 'Music Tech · Q.10' },
  comp_coccoc: { monogram: 'CC', primary: '#16A34A', secondary: '#14532D', cover: 'techCampus', gallery: ['techCampus', 'digitalStudio', 'hero'], facilityLabel: 'Search HQ · Cầu Giấy' },
  comp_traveloka_vn: { monogram: 'TV', primary: '#0194F3', secondary: '#0369A1', cover: 'logisticsAviation', gallery: ['logisticsAviation', 'retailFlagship', 'commerceHub'], facilityLabel: 'Travel Hub · Q.1' },
  comp_skymavis: { monogram: 'SM', primary: '#2563EB', secondary: '#0F172A', cover: 'hero', gallery: ['hero', 'digitalStudio', 'techCampus'], facilityLabel: 'Ronin Studio · Q.1' },
  comp_gameloft_vn: { monogram: 'GL', primary: '#111827', secondary: '#374151', cover: 'digitalStudio', gallery: ['digitalStudio', 'techCampus', 'commerceHub'], facilityLabel: 'Game Studio · Q.10' },

  // 26 Executive & Nationwide Conglomerates
  comp_vingroup: { monogram: 'VG', primary: '#1E3A8A', secondary: '#B45309', cover: 'hero', gallery: ['hero', 'automotiveFactory', 'bankingTower'], facilityLabel: 'Technopark · Gia Lâm' },
  comp_masan: { monogram: 'MSN', primary: '#004C97', secondary: '#1E3A8A', cover: 'retailFlagship', gallery: ['retailFlagship', 'commerceHub', 'bankingTower'], facilityLabel: 'MPlaza · Lê Duẩn Q.1' },
  comp_hoaphat: { monogram: 'HPG', primary: '#005BAC', secondary: '#0F172A', cover: 'automotiveFactory', gallery: ['automotiveFactory', 'logisticsAviation', 'semiconductorPlant'], facilityLabel: 'Dung Quất & Hải Dương' },
  comp_fpt_telecom: { monogram: 'FTEL', primary: '#F37021', secondary: '#0066B3', cover: 'semiconductorPlant', gallery: ['semiconductorPlant', 'techCampus', 'commerceHub'], facilityLabel: 'FPT Tower · Cầu Giấy' },
  comp_vnpt: { monogram: 'VNPT', primary: '#0066B3', secondary: '#0C4A6E', cover: 'techCampus', gallery: ['techCampus', 'hero', 'bankingTower'], facilityLabel: 'VNPT HQ · Huỳnh Thúc Kháng' },
  comp_vietnam_airlines: { monogram: 'VNA', primary: '#006885', secondary: '#D4AF37', cover: 'logisticsAviation', gallery: ['logisticsAviation', 'hero', 'bankingTower'], facilityLabel: 'Long Biên · Nội Bài' },
  comp_unilever_vn: { monogram: 'UL', primary: '#1F36C7', secondary: '#005EFF', cover: 'retailFlagship', gallery: ['retailFlagship', 'healthcareCenter', 'commerceHub'], facilityLabel: 'Home Office · Q.7' },
  comp_nestle_vn: { monogram: 'NS', primary: '#6B4423', secondary: '#451A03', cover: 'healthcareCenter', gallery: ['healthcareCenter', 'retailFlagship', 'automotiveFactory'], facilityLabel: 'Empress Tower · Q.1' },
  comp_heineken_vn: { monogram: 'HK', primary: '#008200', secondary: '#14532D', cover: 'retailFlagship', gallery: ['retailFlagship', 'automotiveFactory', 'logisticsAviation'], facilityLabel: 'Vietcombank Tower · Q.1' },
  comp_suntory_pepsico: { monogram: 'SPB', primary: '#004B93', secondary: '#DC2626', cover: 'commerceHub', gallery: ['commerceHub', 'retailFlagship', 'automotiveFactory'], facilityLabel: 'Sheraton Plaza · Q.1' },
  comp_sabeco: { monogram: 'SAB', primary: '#DC2626', secondary: '#B45309', cover: 'automotiveFactory', gallery: ['automotiveFactory', 'retailFlagship', 'logisticsAviation'], facilityLabel: 'SABECO HQ · Q.5' },
  comp_ssi: { monogram: 'SSI', primary: '#DC2626', secondary: '#0F172A', cover: 'bankingTower', gallery: ['bankingTower', 'fintechHq', 'hero'], facilityLabel: 'SSI Building · Q.1' },
  comp_vpbank: { monogram: 'VPB', primary: '#00B14F', secondary: '#065F46', cover: 'bankingTower', gallery: ['bankingTower', 'hero', 'fintechHq'], facilityLabel: 'VPBank Tower · Láng Hạ' },
  comp_acb: { monogram: 'ACB', primary: '#0066B3', secondary: '#0C4A6E', cover: 'bankingTower', gallery: ['bankingTower', 'fintechHq', 'commerceHub'], facilityLabel: 'ACB HQ · Nguyễn Thị Minh Khai' },
  comp_sacombank: { monogram: 'STB', primary: '#005BAA', secondary: '#1D4ED8', cover: 'fintechHq', gallery: ['fintechHq', 'bankingTower', 'hero'], facilityLabel: 'Sacombank HQ · Q.3' },
  comp_hdbank: { monogram: 'HDB', primary: '#DA2128', secondary: '#F59E0B', cover: 'bankingTower', gallery: ['bankingTower', 'commerceHub', 'hero'], facilityLabel: 'HD Tower · Q.1' },
  comp_vib: { monogram: 'VIB', primary: '#0066B3', secondary: '#F37021', cover: 'fintechHq', gallery: ['fintechHq', 'bankingTower', 'techCampus'], facilityLabel: 'Sailing Tower · Q.1' },
  comp_coteccons: { monogram: 'CTD', primary: '#004A99', secondary: '#0F172A', cover: 'hero', gallery: ['hero', 'automotiveFactory', 'logisticsAviation'], facilityLabel: 'Coteccons · Bình Thạnh' },
  comp_sungroup: { monogram: 'SG', primary: '#B45309', secondary: '#78350F', cover: 'hero', gallery: ['hero', 'retailFlagship', 'logisticsAviation'], facilityLabel: 'Sun City · Đà Nẵng & HN' },
  comp_ree: { monogram: 'REE', primary: '#0369A1', secondary: '#0F766E', cover: 'semiconductorPlant', gallery: ['semiconductorPlant', 'automotiveFactory', 'hero'], facilityLabel: 'Etown Central · Q.4' },
  comp_gelex: { monogram: 'GEX', primary: '#003B7E', secondary: '#1E293B', cover: 'automotiveFactory', gallery: ['automotiveFactory', 'semiconductorPlant', 'bankingTower'], facilityLabel: 'GELEX Tower · HN' },
  comp_begroup: { monogram: 'BE', primary: '#FACC15', secondary: '#111827', cover: 'commerceHub', gallery: ['commerceHub', 'logisticsAviation', 'techCampus'], facilityLabel: 'Be HQ · Q.3' },
  comp_gemadept: { monogram: 'GMD', primary: '#0284C7', secondary: '#0C4A6E', cover: 'logisticsAviation', gallery: ['logisticsAviation', 'automotiveFactory', 'hero'], facilityLabel: 'Gemalink · Hải Phòng & HCM' },
  comp_frt: { monogram: 'FRT', primary: '#005BAC', secondary: '#16A34A', cover: 'healthcareCenter', gallery: ['healthcareCenter', 'retailFlagship', 'commerceHub'], facilityLabel: 'Long Châu HQ · Q.1' },
  comp_vinacapital: { monogram: 'VC', primary: '#0F172A', secondary: '#B45309', cover: 'bankingTower', gallery: ['bankingTower', 'hero', 'fintechHq'], facilityLabel: 'Sun Wah Tower · Q.1' },
  comp_shopee_vn: { monogram: 'SHP', primary: '#EE4D2D', secondary: '#B91C1C', cover: 'commerceHub', gallery: ['commerceHub', 'logisticsAviation', 'retailFlagship'], facilityLabel: 'Saigon Centre · Q.1' },

  // 34 Batch 3 Nationwide Industrial & Enterprise Leaders
  comp_samsung_vn: { monogram: 'SS', primary: '#1428A0', secondary: '#0F172A', cover: 'semiconductorPlant', gallery: ['semiconductorPlant', 'automotiveFactory', 'techCampus'], facilityLabel: 'SEV/SRV · Bắc Ninh & HN' },
  comp_intel_vn: { monogram: 'INT', primary: '#0071C5', secondary: '#0C4A6E', cover: 'semiconductorPlant', gallery: ['semiconductorPlant', 'techCampus', 'automotiveFactory'], facilityLabel: 'SHTP · TP. Thủ Đức' },
  comp_lg_vn: { monogram: 'LG', primary: '#A50034', secondary: '#4C0519', cover: 'semiconductorPlant', gallery: ['semiconductorPlant', 'automotiveFactory', 'digitalStudio'], facilityLabel: 'Tràng Duệ · Hải Phòng' },
  comp_foxconn_vn: { monogram: 'FXC', primary: '#003B7E', secondary: '#1E293B', cover: 'automotiveFactory', gallery: ['automotiveFactory', 'semiconductorPlant', 'logisticsAviation'], facilityLabel: 'Smart Factory · Bắc Giang' },
  comp_toyota_vn: { monogram: 'TYT', primary: '#EB0A1E', secondary: '#7F1D1D', cover: 'automotiveFactory', gallery: ['automotiveFactory', 'logisticsAviation', 'hero'], facilityLabel: 'Nhà máy · Vĩnh Phúc' },
  comp_honda_vn: { monogram: 'HND', primary: '#CC0000', secondary: '#450A0A', cover: 'automotiveFactory', gallery: ['automotiveFactory', 'semiconductorPlant', 'commerceHub'], facilityLabel: 'Vĩnh Phúc & Hà Nam' },
  comp_prudential_vn: { monogram: 'PRU', primary: '#ED1B2E', secondary: '#991B1B', cover: 'bankingTower', gallery: ['bankingTower', 'fintechHq', 'healthcareCenter'], facilityLabel: 'Saigon Trade · Q.1' },
  comp_manulife_vn: { monogram: 'MNL', primary: '#00A758', secondary: '#065F46', cover: 'bankingTower', gallery: ['bankingTower', 'hero', 'retailFlagship'], facilityLabel: 'Manulife Plaza · Q.7' },
  comp_baoviet: { monogram: 'BV', primary: '#005BAC', secondary: '#D97706', cover: 'bankingTower', gallery: ['bankingTower', 'fintechHq', 'hero'], facilityLabel: 'Bảo Việt HQ · Hoàn Kiếm' },
  comp_aia_vn: { monogram: 'AIA', primary: '#D31145', secondary: '#881337', cover: 'fintechHq', gallery: ['fintechHq', 'healthcareCenter', 'bankingTower'], facilityLabel: 'AIA Exchange · Bitexco' },
  comp_fwd_vn: { monogram: 'FWD', primary: '#E87722', secondary: '#9A3412', cover: 'digitalStudio', gallery: ['digitalStudio', 'fintechHq', 'retailFlagship'], facilityLabel: 'Diamond Plaza · Q.1' },
  comp_deloitte_vn: { monogram: 'DLT', primary: '#65A30D', secondary: '#111827', cover: 'bankingTower', gallery: ['bankingTower', 'hero', 'fintechHq'], facilityLabel: 'Times Square · Q.1' },
  comp_pwc_vn: { monogram: 'PwC', primary: '#D04A02', secondary: '#7C2D12', cover: 'bankingTower', gallery: ['bankingTower', 'fintechHq', 'commerceHub'], facilityLabel: 'Saigon Tower · Q.1' },
  comp_kpmg_vn: { monogram: 'KPMG', primary: '#00338D', secondary: '#0C4A6E', cover: 'fintechHq', gallery: ['fintechHq', 'bankingTower', 'hero'], facilityLabel: 'Sun Wah · TP.HCM & HN' },
  comp_ey_vn: { monogram: 'EY', primary: '#CA8A04', secondary: '#111827', cover: 'hero', gallery: ['hero', 'bankingTower', 'fintechHq'], facilityLabel: 'Bitexco · TP.HCM & HN' },
  comp_aeon_vn: { monogram: 'AEON', primary: '#B5007D', secondary: '#701A75', cover: 'retailFlagship', gallery: ['retailFlagship', 'commerceHub', 'logisticsAviation'], facilityLabel: 'AEON Mall · Bình Tân' },
  comp_central_retail: { monogram: 'CR', primary: '#C8102E', secondary: '#7F1D1D', cover: 'retailFlagship', gallery: ['retailFlagship', 'commerceHub', 'hero'], facilityLabel: 'GO! & Tops · TP.HCM' },
  comp_lotte_vn: { monogram: 'LT', primary: '#ED1C24', secondary: '#991B1B', cover: 'hero', gallery: ['hero', 'retailFlagship', 'bankingTower'], facilityLabel: 'Lotte Center · Ba Đình' },
  comp_saigon_coop: { monogram: 'COOP', primary: '#0066B3', secondary: '#0369A1', cover: 'commerceHub', gallery: ['commerceHub', 'retailFlagship', 'logisticsAviation'], facilityLabel: 'Co.opmart HQ · Q.1' },
  comp_highlands: { monogram: 'HL', primary: '#B22830', secondary: '#450A0A', cover: 'retailFlagship', gallery: ['retailFlagship', 'commerceHub', 'digitalStudio'], facilityLabel: 'Highlands HQ · Q.1' },
  comp_goldengate: { monogram: 'GG', primary: '#B45309', secondary: '#111827', cover: 'retailFlagship', gallery: ['retailFlagship', 'commerceHub', 'hero'], facilityLabel: 'Golden Gate · HN & HCM' },
  comp_acecook_vn: { monogram: 'ACK', primary: '#E30613', secondary: '#991B1B', cover: 'automotiveFactory', gallery: ['automotiveFactory', 'retailFlagship', 'logisticsAviation'], facilityLabel: 'Tân Bình · Hưng Yên' },
  comp_th_group: { monogram: 'TH', primary: '#0082CA', secondary: '#0369A1', cover: 'healthcareCenter', gallery: ['healthcareCenter', 'retailFlagship', 'automotiveFactory'], facilityLabel: 'Nghệ An & Hà Nội' },
  comp_cp_vn: { monogram: 'CP', primary: '#00843D', secondary: '#14532D', cover: 'logisticsAviation', gallery: ['logisticsAviation', 'automotiveFactory', 'healthcareCenter'], facilityLabel: 'Long Đức · Đồng Nai' },
  comp_vietjet: { monogram: 'VJ', primary: '#E31837', secondary: '#CA8A04', cover: 'logisticsAviation', gallery: ['logisticsAviation', 'hero', 'commerceHub'], facilityLabel: 'Sân bay Tân Sơn Nhất' },
  comp_dhl_vn: { monogram: 'DHL', primary: '#D40511', secondary: '#CA8A04', cover: 'logisticsAviation', gallery: ['logisticsAviation', 'automotiveFactory', 'commerceHub'], facilityLabel: 'Air Hub · Tân Bình' },
  comp_tamanh: { monogram: 'TA', primary: '#005A9C', secondary: '#0F766E', cover: 'healthcareCenter', gallery: ['healthcareCenter', 'bankingTower', 'techCampus'], facilityLabel: 'Tân Bình & Long Biên' },
  comp_dhg_pharma: { monogram: 'DHG', primary: '#008B45', secondary: '#065F46', cover: 'healthcareCenter', gallery: ['healthcareCenter', 'semiconductorPlant', 'automotiveFactory'], facilityLabel: 'Japan-GMP · Cần Thơ' },
  comp_hoasen: { monogram: 'HSG', primary: '#B45309', secondary: '#7C2D12', cover: 'automotiveFactory', gallery: ['automotiveFactory', 'logisticsAviation', 'commerceHub'], facilityLabel: 'Bình Dương & Nghệ An' },
  comp_mobifone: { monogram: 'MBF', primary: '#005BAA', secondary: '#DC2626', cover: 'techCampus', gallery: ['techCampus', 'semiconductorPlant', 'hero'], facilityLabel: 'MobiFone Tower · HN' },
  comp_novaland: { monogram: 'NVL', primary: '#047857', secondary: '#064E3B', cover: 'hero', gallery: ['hero', 'bankingTower', 'retailFlagship'], facilityLabel: 'Novaland · Q.3 & Đồng Nai' },
  comp_datxanh: { monogram: 'DXG', primary: '#0284C7', secondary: '#0C4A6E', cover: 'hero', gallery: ['hero', 'commerceHub', 'bankingTower'], facilityLabel: 'DXG HQ · Bình Thạnh' },
  comp_sanofi_vn: { monogram: 'SNF', primary: '#7A00E6', secondary: '#4C1D95', cover: 'healthcareCenter', gallery: ['healthcareCenter', 'semiconductorPlant', 'digitalStudio'], facilityLabel: 'SHTP · TP. Thủ Đức' },
  comp_vus: { monogram: 'VUS', primary: '#C8102E', secondary: '#1D4ED8', cover: 'retailFlagship', gallery: ['retailFlagship', 'digitalStudio', 'commerceHub'], facilityLabel: 'VUS HQ · Q.1 & Toàn quốc' },
};

function hashIndex(id: string, mod: number): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0;
  }
  return h % mod;
}

export function getCompanyBrandIdentity(company: Pick<Company, 'id' | 'name' | 'industry' | 'location'>): CompanyBrandIdentity & {
  objectPosition: string;
  coverUrl: string;
  galleryUrls: string[];
  hrAvatarUrl: string;
} {
  const mapped = COMPANY_BRAND_MAP[company.id];
  const fallbackWords = company.name
    .replace(/[().,/]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 0);
  const fallbackMonogram = fallbackWords
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'VA';

  const FALLBACK_PALETTES = [
    ['#1D4ED8', '#0F172A'],
    ['#047857', '#064E3B'],
    ['#B91C1C', '#450A0A'],
    ['#7C3AED', '#312E81'],
    ['#B45309', '#451A03'],
    ['#0369A1', '#0C4A6E'],
  ];
  const PHOTO_KEYS: OfficePhotoKey[] = [
    'techCampus',
    'bankingTower',
    'semiconductorPlant',
    'retailFlagship',
    'automotiveFactory',
    'healthcareCenter',
    'logisticsAviation',
    'fintechHq',
    'digitalStudio',
    'commerceHub',
    'hero',
  ];

  const h = hashIndex(company.id, 1000);
  const fallbackPalette = FALLBACK_PALETTES[h % FALLBACK_PALETTES.length];
  const fallbackCoverKey = PHOTO_KEYS[h % PHOTO_KEYS.length];
  const fallbackGallery: [OfficePhotoKey, OfficePhotoKey, OfficePhotoKey] = [
    fallbackCoverKey,
    PHOTO_KEYS[(h + 3) % PHOTO_KEYS.length],
    PHOTO_KEYS[(h + 6) % PHOTO_KEYS.length],
  ];

  const identity: CompanyBrandIdentity = mapped || {
    monogram: fallbackMonogram,
    primary: fallbackPalette[0],
    secondary: fallbackPalette[1],
    cover: fallbackCoverKey,
    gallery: fallbackGallery,
    facilityLabel: company.location.split('·')[0].trim() || 'Việt Nam',
  };

  const crop = FOCAL_CROPS[hashIndex(company.id, FOCAL_CROPS.length)];
  const baseAvatar = HR_AVATAR_BASE[hashIndex(company.id, HR_AVATAR_BASE.length)];

  return {
    ...identity,
    objectPosition: crop,
    coverUrl: `${OFFICE_PHOTOS[identity.cover]}#${company.id}`,
    galleryUrls: identity.gallery.map((key, idx) => `${OFFICE_PHOTOS[key]}#${company.id}-${idx + 1}`),
    hrAvatarUrl: `${baseAvatar}#${company.id}`,
  };
}

export function applyUniqueCompanyVisuals(companies: Company[]): Company[] {
  return companies.map((company) => {
    const identity = getCompanyBrandIdentity(company);
    return {
      ...company,
      coverImage: identity.coverUrl,
      galleryImages: identity.galleryUrls,
      hrContactAvatar: identity.hrAvatarUrl,
    };
  });
}

export function getInitials(name?: string): string {
  if (!name) return 'HR';
  const cleaned = name
    .replace(/Recruiting|Talent|Acquisition|Team|Group|Vietnam|JSC|Corporation/gi, '')
    .trim();
  const parts = (cleaned || name).split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}
