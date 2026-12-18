import React, { useEffect, useState } from 'react';
import {
  Send,
  CheckCircle2,
  Loader2,
  BellRing,
  ShieldCheck,
  MessageCircle,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { sendBotAlertNotification } from '../services/aiService';

interface BotAlertsConfig {
  channel: 'telegram' | 'zalo';
  telegramChatId: string;
  telegramBotToken: string;
  zaloWebhookUrl: string;
  minMatchScore: number;
  enabled: boolean;
}

const STORAGE_KEY = 'viecai_bot_alerts_cfg_v1';

const DEFAULT_CFG: BotAlertsConfig = {
  channel: 'telegram',
  telegramChatId: '',
  telegramBotToken: '',
  zaloWebhookUrl: '',
  minMatchScore: 85,
  enabled: true,
};

interface BotAlertsPanelProps {
  mode: 'candidate' | 'admin';
  compact?: boolean;
  defaultTitle?: string;
  defaultMessage?: string;
  recipientLabel?: string;
}

export const BotAlertsPanel: React.FC<BotAlertsPanelProps> = ({
  mode,
  compact = false,
  defaultTitle,
  defaultMessage,
  recipientLabel,
}) => {
  const [cfg, setCfg] = useState<BotAlertsConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return DEFAULT_CFG;
      return { ...DEFAULT_CFG, ...(JSON.parse(raw) as Partial<BotAlertsConfig>) };
    } catch {
      return DEFAULT_CFG;
    }
  });

  const [showPreview, setShowPreview] = useState(!compact);
  const [sending, setSending] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{
    ok: boolean;
    mode: string;
    detail: string;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
    } catch {
      // ignore storage errors
    }
  }, [cfg]);

  const previewTitle =
    defaultTitle ||
    (mode === 'admin'
      ? 'Cảnh báo Gói Tuyển dụng sắp/đã hết hạn'
      : `Việc làm AI khớp ${cfg.minMatchScore}%+ vừa mở tuyển`);

  const previewMessage =
    defaultMessage ||
    (mode === 'admin'
      ? 'Có doanh nghiệp sắp hết hạn gói trong 3 ngày tới hoặc vừa hết lượt gia hạn 2×3 ngày. Mở Admin CMS ViecAi.asia để duyệt gia hạn 1 chạm.'
      : `Vị trí Senior Product / Tech Lead (Lương Net 42–62 Triệu · HR phản hồi 96% <12h) khớp ${cfg.minMatchScore}% hồ sơ của bạn trên ViecAi.asia.`);

  const handleSendTest = async () => {
    setSending(true);
    setStatusMsg(null);
    try {
      const res = await sendBotAlertNotification({
        channel: cfg.channel,
        telegramChatId: cfg.telegramChatId.trim() || undefined,
        telegramBotToken: cfg.telegramBotToken.trim() || undefined,
        zaloWebhookUrl: cfg.zaloWebhookUrl.trim() || undefined,
        title: previewTitle,
        message: `${recipientLabel ? `[${recipientLabel}] ` : ''}${previewMessage}`,
      });
      setStatusMsg({
        ok: true,
        mode: res.mode,
        detail: res.notice,
      });
    } catch (err) {
      setStatusMsg({
        ok: false,
        mode: 'error',
        detail:
          err instanceof Error
            ? err.message
            : 'Không thể gửi tin nhắn Bot lúc này. Kiểm tra lại Chat ID hoặc Webhook.',
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      className={`rounded-xl border border-blue-200/80 dark:border-blue-900/60 bg-blue-50/50 dark:bg-blue-950/20 ${
        compact ? 'p-2.5 sm:p-3 space-y-2' : 'p-3.5 sm:p-4 space-y-3'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0">
            <BellRing className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-bold text-slate-950 dark:text-white truncate">
              {mode === 'admin'
                ? 'Bot Zalo / Telegram Admin'
                : 'Bot Zalo / Telegram — Báo việc tức thì'}
            </div>
            {!compact && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {mode === 'admin'
                  ? 'Tự động báo khi NTD còn 3 ngày hoặc hết hạn gia hạn 2×3 ngày.'
                  : 'Nhận tin nhắn ngay khi có JD khớp cao hoặc HR xem hồ sơ.'}
              </div>
            )}
          </div>
        </div>

        <div className="inline-flex items-center p-0.5 bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg shrink-0">
          {(
            [
              ['telegram', 'Telegram'],
              ['zalo', 'Zalo OA'],
            ] as const
          ).map(([ch, label]) => (
            <button
              key={ch}
              type="button"
              onClick={() => setCfg((prev) => ({ ...prev, channel: ch }))}
              className={`px-2 py-1 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                cfg.channel === ch
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {cfg.channel === 'telegram' ? (
        <div className="grid grid-cols-2 gap-2">
          <div className="min-w-0">
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1 truncate">
              Telegram Chat ID
            </label>
            <input
              type="text"
              value={cfg.telegramChatId}
              onChange={(e) =>
                setCfg((prev) => ({ ...prev, telegramChatId: e.target.value }))
              }
              placeholder="VD: 5912839102"
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
            />
          </div>
          <div className="min-w-0">
            <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1 truncate">
              Bot Token (tùy chọn)
            </label>
            <input
              type="password"
              value={cfg.telegramBotToken}
              onChange={(e) =>
                setCfg((prev) => ({ ...prev, telegramBotToken: e.target.value }))
              }
              placeholder="Để trống để xem thử"
              className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>
      ) : (
        <div>
          <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Zalo OA / Webhook URL (HTTPS)
          </label>
          <input
            type="url"
            value={cfg.zaloWebhookUrl}
            onChange={(e) =>
              setCfg((prev) => ({ ...prev, zaloWebhookUrl: e.target.value }))
            }
            placeholder="https://hook.your-zalo-oa-bridge.vn/viecai-alerts"
            className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#090E1A] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-600"
          />
        </div>
      )}

      {mode === 'candidate' && (
        <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs">
          <span className="text-slate-700 dark:text-slate-300 font-medium truncate">
            Ngưỡng AI khớp báo Bot:
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <input
              type="range"
              min={70}
              max={95}
              step={5}
              value={cfg.minMatchScore}
              onChange={(e) =>
                setCfg((prev) => ({ ...prev, minMatchScore: Number(e.target.value) }))
              }
              className="w-20 sm:w-24 accent-blue-700"
            />
            <span className="font-mono font-bold text-blue-700 dark:text-blue-400 w-9 text-right">
              ≥{cfg.minMatchScore}%
            </span>
          </div>
        </div>
      )}

      {showPreview && (
        <div className="p-2 rounded-lg bg-white dark:bg-[#090E1A] border border-slate-200/80 dark:border-slate-800 text-[11px] space-y-0.5">
          <div className="inline-flex items-center gap-1 font-bold text-slate-800 dark:text-slate-200">
            <MessageCircle className="w-3 h-3 text-blue-600 shrink-0" />
            <span className="truncate">{previewTitle}</span>
          </div>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">{previewMessage}</p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-emerald-600 shrink-0" />
            Chống SSRF · Bảo mật cục bộ
          </span>
          {compact && (
            <button
              type="button"
              onClick={() => setShowPreview((v) => !v)}
              className="inline-flex items-center gap-0.5 text-blue-700 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
            >
              {showPreview ? 'Ẩn mẫu' : 'Xem mẫu'}
              {showPreview ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={handleSendTest}
          disabled={sending}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-[11px] sm:text-xs font-semibold disabled:opacity-60 cursor-pointer"
        >
          {sending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3 h-3" />
          )}
          {mode === 'admin' ? 'Đẩy Bot ngay' : 'Gửi thử Bot'}
        </button>
      </div>

      {statusMsg && (
        <div
          className={`flex items-start gap-1.5 p-2 rounded-lg text-[11px] border ${
            statusMsg.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
          }`}
        >
          {statusMsg.ok ? (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          )}
          <span>{statusMsg.detail}</span>
        </div>
      )}
    </div>
  );
};
