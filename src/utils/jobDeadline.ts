export type DeadlineStatus = 'expired' | 'urgent' | 'normal' | 'unknown';

export interface JobDeadlineInfo {
  dateText: string;
  daysRemaining: number | null;
  status: DeadlineStatus;
  shortLabel: string;
  detailLabel: string;
}

export function parseDeadlineDate(deadline?: string): Date | null {
  if (!deadline || typeof deadline !== 'string') return null;
  const trimmed = deadline.trim();
  if (!trimmed) return null;

  // Match DD/MM/YYYY or D/M/YYYY
  const dmy = trimmed.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]);
    const year = Number(dmy[3]);
    const d = new Date(year, month - 1, day, 23, 59, 59, 999);
    if (!Number.isNaN(d.getTime()) && d.getDate() === day && d.getMonth() === month - 1) {
      return d;
    }
  }

  // Match YYYY-MM-DD
  const ymd = trimmed.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (ymd) {
    const year = Number(ymd[1]);
    const month = Number(ymd[2]);
    const day = Number(ymd[3]);
    const d = new Date(year, month - 1, day, 23, 59, 59, 999);
    if (!Number.isNaN(d.getTime()) && d.getDate() === day && d.getMonth() === month - 1) {
      return d;
    }
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    parsed.setHours(23, 59, 59, 999);
    return parsed;
  }
  return null;
}

export function formatDateDMY(date: Date): string {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function addDaysFormatted(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return formatDateDMY(d);
}

export function toIsoDateInput(deadline?: string): string {
  const d = parseDeadlineDate(deadline);
  if (!d) return '';
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function fromIsoDateInput(iso: string): string {
  const d = parseDeadlineDate(iso);
  if (!d) return iso;
  return formatDateDMY(d);
}

export function getJobDeadlineInfo(deadline?: string): JobDeadlineInfo {
  const date = parseDeadlineDate(deadline);
  if (!date) {
    return {
      dateText: deadline?.trim() || 'Đang mở tuyển',
      daysRemaining: null,
      status: 'unknown',
      shortLabel: deadline?.trim() ? `Hạn: ${deadline.trim()}` : 'Đang nhận hồ sơ',
      detailLabel: deadline?.trim() ? `Hạn nộp: ${deadline.trim()}` : 'Đang nhận hồ sơ liên tục',
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffMs = target.getTime() - today.getTime();
  const daysRemaining = Math.round(diffMs / 86400000);
  const dateText = formatDateDMY(date);

  if (daysRemaining < 0) {
    return {
      dateText,
      daysRemaining,
      status: 'expired',
      shortLabel: `Hết hạn ${dateText}`,
      detailLabel: `Đã hết hiệu lực (${dateText})`,
    };
  }

  if (daysRemaining === 0) {
    return {
      dateText,
      daysRemaining: 0,
      status: 'urgent',
      shortLabel: 'Hết hạn hôm nay',
      detailLabel: `Hết hiệu lực hôm nay (${dateText})`,
    };
  }

  if (daysRemaining <= 14) {
    return {
      dateText,
      daysRemaining,
      status: 'urgent',
      shortLabel: `Còn ${daysRemaining} ngày (${dateText})`,
      detailLabel: `Sắp hết hạn · Còn ${daysRemaining} ngày (${dateText})`,
    };
  }

  return {
    dateText,
    daysRemaining,
    status: 'normal',
    shortLabel: `Hạn ${dateText} (còn ${daysRemaining}d)`,
    detailLabel: `Hết hiệu lực ${dateText} · Còn ${daysRemaining} ngày`,
  };
}
