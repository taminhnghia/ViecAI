import React, { useState, useRef, useEffect } from 'react';
import { MessageCircle, X, Send, Bot, Loader2 } from 'lucide-react';
import { sendCareerAdvisorMessage } from '../services/aiService';
import { UserProfile } from '../types';

interface CareerChatbotProps {
  profile: UserProfile | null;
}

interface BotMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const QUICK_PROMPTS = [
  'Mức lương Senior React tại TP.HCM hiện nay?',
  'Cách đàm phán lương khi có 2 offer?',
  'Góp ý viết phần tóm tắt CV chuẩn ATS',
  'Lộ trình chuyển sang AI Engineer trong 6 tháng',
];

export const CareerChatbot: React.FC<CareerChatbotProps> = ({ profile }) => {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<BotMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Chào bạn! Tôi là Cố vấn Nghề nghiệp 24/7 của ViecAi.asia. Tôi có thể hỗ trợ bạn định hướng sự nghiệp, tư vấn mức lương thị trường Việt Nam, tối ưu CV chuẩn ATS hoặc luyện phỏng vấn ngay bây giờ.',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const handleSend = async (customText?: string) => {
    const content = (customText ?? input).trim();
    if (!content || loading) return;

    const userMsg: BotMessage = { id: `u_${Date.now()}`, role: 'user', text: content };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);

    try {
      const ctx = profile
        ? `Họ tên: ${profile.displayName}, Vai trò: ${profile.role}, Vị trí: ${profile.headline || 'Chưa rõ'}, Kỹ năng: ${(profile.skills || []).join(', ')}, Khu vực: ${profile.location || 'Việt Nam'}`
        : 'Khách vãng lai đang tìm hiểu cơ hội nghề nghiệp tại Việt Nam';

      const { reply } = await sendCareerAdvisorMessage(
        nextHistory.map((m) => ({ role: m.role, text: m.text })),
        ctx
      );
      setMessages((prev) => [
        ...prev,
        { id: `a_${Date.now()}`, role: 'assistant', text: reply },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'assistant',
          text:
            err instanceof Error
              ? `Không thể kết nối cố vấn AI lúc này: ${err.message}`
              : 'Đã có lỗi khi gửi câu hỏi, vui lòng thử lại.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="viecai-chatbot-wrap fixed bottom-15 md:bottom-5 right-3 md:right-5 z-40">
      {open ? (
        <div className="w-[min(94vw,390px)] h-[min(74vh,540px)] bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3.5 bg-[#090E1A] text-white border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div>
                <div className="text-sm font-semibold leading-tight">Cố vấn Nghề nghiệp 24/7</div>
                <div className="text-[11px] text-amber-400">Tư vấn CV, lương & phỏng vấn bằng AI</div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Thu gọn trợ lý"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#F5F7FB] dark:bg-[#060A14]">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-xl text-sm leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-blue-700 text-white'
                      : 'bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-700 dark:text-blue-400" />
                  Đang phân tích câu hỏi...
                </div>
              </div>
            )}
          </div>

          {messages.length <= 2 && (
            <div className="px-4 py-2.5 bg-white dark:bg-[#0D1424] border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSend(q)}
                  className="text-left text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800/80 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700 dark:hover:text-blue-300 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3 bg-white dark:bg-[#0D1424] border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Hỏi về lương, CV, chuyển ngành..."
              maxLength={800}
              className="flex-1 px-3 py-2 text-sm bg-transparent border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Gửi tin nhắn"
              className="p-2.5 bg-blue-700 hover:bg-blue-800 text-white rounded-xl disabled:opacity-50 transition-colors cursor-pointer shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Mở Cố vấn Nghề nghiệp AI 24/7"
          className="viecai-chatbot-fab inline-flex items-center justify-center md:gap-2.5 w-11 h-11 md:w-auto md:h-auto md:px-4 md:py-3 bg-[#090E1A] hover:bg-blue-700 text-white text-sm font-semibold rounded-full md:rounded-2xl border border-blue-500/35 shadow-xl shadow-slate-950/25 transition-all cursor-pointer"
        >
          <MessageCircle className="w-5 h-5 md:w-4 md:h-4 text-amber-400" />
          <span className="viecai-chatbot-fab-label hidden md:inline whitespace-nowrap">Tư vấn AI 24/7</span>
        </button>
      )}
    </div>
  );
};
