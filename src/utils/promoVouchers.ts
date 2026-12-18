/**
 * Promo voucher store shared between Admin CMS Voucher Manager and Employer Package Checkout.
 */

export interface PromoVoucher {
  id: string;
  code: string;
  label: string;
  discountType: 'percent' | 'fixed';
  value: number; // percent (1..80) or fixed VND
  minOrderVnd: number;
  maxUses: number;
  usedCount: number;
  expiresAt: string; // YYYY-MM-DD
  active: boolean;
}

const STORAGE_KEY = 'viecai_promo_vouchers_v1';

export const DEFAULT_PROMO_VOUCHERS: PromoVoucher[] = [
  {
    id: 'vch-viecai20',
    code: 'VIECAI20',
    label: 'Giảm 20% gói đăng tin Pro & Enterprise',
    discountType: 'percent',
    value: 20,
    minOrderVnd: 1_000_000,
    maxUses: 200,
    usedCount: 34,
    expiresAt: '2027-06-30',
    active: true,
  },
  {
    id: 'vch-pro500k',
    code: 'PRO500K',
    label: 'Trừ thẳng 500.000đ cho doanh nghiệp xác thực MST',
    discountType: 'fixed',
    value: 500_000,
    minOrderVnd: 1_500_000,
    maxUses: 100,
    usedCount: 19,
    expiresAt: '2027-03-31',
    active: true,
  },
  {
    id: 'vch-startup30',
    code: 'STARTUP30',
    label: 'Ưu đãi 30% dành riêng cho Startup công nghệ',
    discountType: 'percent',
    value: 30,
    minOrderVnd: 2_000_000,
    maxUses: 50,
    usedCount: 12,
    expiresAt: '2027-12-31',
    active: true,
  },
];

export function loadPromoVouchers(): PromoVoucher[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROMO_VOUCHERS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_PROMO_VOUCHERS;
    return parsed as PromoVoucher[];
  } catch {
    return DEFAULT_PROMO_VOUCHERS;
  }
}

export function savePromoVouchers(vouchers: PromoVoucher[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(vouchers));
  } catch {
    // ignore storage errors
  }
}

export function evaluateVoucherCode(
  codeInput: string,
  orderAmountVnd: number,
  vouchersList?: PromoVoucher[]
): {
  valid: boolean;
  voucher?: PromoVoucher;
  discountVnd: number;
  finalAmountVnd: number;
  message: string;
} {
  const normalized = codeInput.trim().toUpperCase();
  if (!normalized) {
    return {
      valid: false,
      discountVnd: 0,
      finalAmountVnd: orderAmountVnd,
      message: 'Vui lòng nhập mã khuyến mãi.',
    };
  }

  const list = vouchersList || loadPromoVouchers();
  const found = list.find((v) => v.code.toUpperCase() === normalized);
  if (!found) {
    return {
      valid: false,
      discountVnd: 0,
      finalAmountVnd: orderAmountVnd,
      message: `Mã "${normalized}" không tồn tại. Thử VIECAI20 hoặc PRO500K.`,
    };
  }
  if (!found.active) {
    return {
      valid: false,
      discountVnd: 0,
      finalAmountVnd: orderAmountVnd,
      message: `Mã "${normalized}" hiện đã tạm ngưng áp dụng.`,
    };
  }
  if (found.usedCount >= found.maxUses) {
    return {
      valid: false,
      discountVnd: 0,
      finalAmountVnd: orderAmountVnd,
      message: `Mã "${normalized}" đã hết lượt sử dụng.`,
    };
  }
  const today = new Date().toISOString().slice(0, 10);
  if (found.expiresAt && found.expiresAt < today) {
    return {
      valid: false,
      discountVnd: 0,
      finalAmountVnd: orderAmountVnd,
      message: `Mã "${normalized}" đã hết hạn vào ${found.expiresAt}.`,
    };
  }
  if (orderAmountVnd < found.minOrderVnd) {
    return {
      valid: false,
      discountVnd: 0,
      finalAmountVnd: orderAmountVnd,
      message: `Mã "${normalized}" áp dụng cho gói từ ${found.minOrderVnd.toLocaleString('vi-VN')} ₫ trở lên.`,
    };
  }

  const rawDiscount =
    found.discountType === 'percent'
      ? Math.round((orderAmountVnd * found.value) / 100)
      : found.value;
  const discountVnd = Math.min(rawDiscount, Math.max(0, orderAmountVnd - 100_000));
  const finalAmountVnd = Math.max(100_000, orderAmountVnd - discountVnd);

  return {
    valid: true,
    voucher: found,
    discountVnd,
    finalAmountVnd,
    message: `Áp dụng thành công ${found.code}: giảm ${discountVnd.toLocaleString('vi-VN')} ₫.`,
  };
}

export function incrementVoucherUsage(code: string): void {
  const normalized = code.trim().toUpperCase();
  const list = loadPromoVouchers();
  const next = list.map((v) =>
    v.code.toUpperCase() === normalized ? { ...v, usedCount: v.usedCount + 1 } : v
  );
  savePromoVouchers(next);
}
