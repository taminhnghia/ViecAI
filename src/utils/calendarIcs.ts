/**
 * Pure client-side RFC-5545 iCalendar (.ics) & Google Calendar link generator for ViecAi.asia interviews.
 * Compatible with Google Calendar, Apple Calendar, and Microsoft Outlook, with 30-minute VALARM reminder.
 */

function escapeIcsText(input: string): string {
  return input
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatIcsUtcDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

/**
 * Best-effort parser for Vietnamese interview schedule strings like "14:00 Thứ Năm, 24/12/2026"
 * or ISO timestamps. Falls back to next business day at 10:00 local time.
 */
export function parseInterviewDate(raw: string): Date {
  const trimmed = raw.trim();
  const isoCandidate = new Date(trimmed);
  if (!Number.isNaN(isoCandidate.getTime()) && /\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    return isoCandidate;
  }

  const timeMatch = trimmed.match(/(\d{1,2})[:h](\d{2})/);
  const dateMatch = trimmed.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);

  const now = new Date();
  const fallback = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  fallback.setHours(10, 0, 0, 0);

  if (dateMatch) {
    const day = Number(dateMatch[1]);
    const month = Number(dateMatch[2]) - 1;
    const year = Number(dateMatch[3]);
    const hour = timeMatch ? Number(timeMatch[1]) : 10;
    const minute = timeMatch ? Number(timeMatch[2]) : 0;
    const parsed = new Date(year, month, day, hour, minute, 0, 0);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  } else if (timeMatch) {
    fallback.setHours(Number(timeMatch[1]), Number(timeMatch[2]), 0, 0);
  }

  return fallback;
}

const VI_WEEKDAYS = [
  'Chủ Nhật',
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
];

/**
 * Generates 3 smart next-business-day interview slot labels for 1-click HR proposal.
 */
export function generateSmartInterviewSlots(): string[] {
  const slots: string[] = [];
  const cursor = new Date();
  cursor.setDate(cursor.getDate() + 1);
  const times = ['09:30', '14:00', '16:00'];

  let added = 0;
  let guard = 0;
  while (added < 3 && guard < 10) {
    guard++;
    const dow = cursor.getDay();
    if (dow !== 0 && dow !== 6) {
      const dd = String(cursor.getDate()).padStart(2, '0');
      const mm = String(cursor.getMonth() + 1).padStart(2, '0');
      const yyyy = cursor.getFullYear();
      slots.push(`${times[added]} ${VI_WEEKDAYS[dow]}, ${dd}/${mm}/${yyyy}`);
      added++;
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return slots;
}

export interface InterviewCalendarParams {
  title: string;
  companyName: string;
  candidateName?: string;
  scheduledAtText: string;
  locationOrLink: string;
  notes?: string;
  durationMinutes?: number;
}

/**
 * Builds a direct Google Calendar template URL so candidates/HR can add the interview in 1 click.
 */
export function buildGoogleCalendarUrl(params: InterviewCalendarParams): string {
  const start = parseInterviewDate(params.scheduledAtText);
  const end = new Date(start.getTime() + (params.durationMinutes ?? 60) * 60 * 1000);
  const summary = `Phỏng vấn: ${params.title} — ${params.companyName}`;
  const details = [
    'Đặt lịch qua ViecAi.asia (nhắc trước 30 phút)',
    params.candidateName ? `Ứng viên: ${params.candidateName}` : '',
    `Thời gian: ${params.scheduledAtText}`,
    `Địa điểm / Link: ${params.locationOrLink}`,
    params.notes ? `Ghi chú: ${params.notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const query = new URLSearchParams({
    action: 'TEMPLATE',
    text: summary,
    dates: `${formatIcsUtcDate(start)}/${formatIcsUtcDate(end)}`,
    location: params.locationOrLink,
    details,
  });

  return `https://calendar.google.com/calendar/render?${query.toString()}`;
}

export function downloadInterviewIcs(params: InterviewCalendarParams) {
  const start = parseInterviewDate(params.scheduledAtText);
  const end = new Date(start.getTime() + (params.durationMinutes ?? 60) * 60 * 1000);
  const now = new Date();
  const uid = `viecai-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@viecai.asia`;

  const summary = `Phỏng vấn: ${params.title} — ${params.companyName}`;
  const descriptionLines = [
    `Nền tảng: ViecAi.asia`,
    params.candidateName ? `Ứng viên: ${params.candidateName}` : '',
    `Thời gian gốc: ${params.scheduledAtText}`,
    `Địa điểm / Link họp: ${params.locationOrLink}`,
    params.notes ? `Ghi chú: ${params.notes}` : '',
  ].filter(Boolean);

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ViecAi.asia//Interview Scheduler//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatIcsUtcDate(now)}`,
    `DTSTART:${formatIcsUtcDate(start)}`,
    `DTEND:${formatIcsUtcDate(end)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(params.locationOrLink)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines.join('\n'))}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Nhắc lịch phỏng vấn ViecAi.asia trong 30 phút nữa',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const safeSlug = params.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32);
  link.href = url;
  link.download = `lich-phong-van-${safeSlug || 'viecai'}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
