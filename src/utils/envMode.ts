export type RuntimeEnvironment = 'production' | 'staging' | 'demo';

export function detectRuntimeEnvironment(hostname?: string, overrideEnv?: string): RuntimeEnvironment {
  const explicit = (overrideEnv || import.meta.env?.VITE_APP_ENV || '').trim().toLowerCase();
  if (explicit === 'production' || explicit === 'staging' || explicit === 'demo') {
    return explicit;
  }
  const host = (hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '')).toLowerCase();
  if (host === 'viecai.asia' || host === 'www.viecai.asia') {
    return 'production';
  }
  if (host.includes('ais-pre-') || host.includes('staging') || host.includes('vercel.app')) {
    return 'staging';
  }
  return 'demo';
}

export function getEnvironmentMeta(env: RuntimeEnvironment): {
  label: string;
  description: string;
  allowsRealPayment: boolean;
  allowsExternalBotAlerts: boolean;
  badgeClass: string;
} {
  if (env === 'production') {
    return {
      label: 'Production',
      description: 'Môi trường vận hành thật — xác thực tài khoản, bảo vệ dữ liệu & thanh toán qua webhook.',
      allowsRealPayment: true,
      allowsExternalBotAlerts: true,
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
    };
  }
  if (env === 'staging') {
    return {
      label: 'Staging',
      description: 'Môi trường kiểm thử trước phát hành — không hiển thị số liệu thử nghiệm như số liệu kinh doanh thật.',
      allowsRealPayment: false,
      allowsExternalBotAlerts: false,
      badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
    };
  }
  return {
    label: 'Demo / Sandbox',
    description: 'Môi trường trải nghiệm nội bộ — không thanh toán thật, không gửi thông báo thật ra ngoài.',
    allowsRealPayment: false,
    allowsExternalBotAlerts: false,
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
  };
}
