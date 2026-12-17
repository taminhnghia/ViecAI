import React, { useEffect, useRef, useState } from 'react';
import {
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
} from 'firebase/firestore';
import { Send, MessageSquare, Building2, User } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { ChatMessage, ChatThread, UserProfile } from '../types';

interface DirectMessagesViewProps {
  userProfile: UserProfile | null;
  threads: ChatThread[];
  activeThreadId: string | null;
  onSelectThread: (threadId: string) => void;
  onSendMessage: (thread: ChatThread, text: string) => Promise<void>;
  onRequireAuth: () => void;
}

export const DirectMessagesView: React.FC<DirectMessagesViewProps> = ({
  userProfile,
  threads,
  activeThreadId,
  onSelectThread,
  onSendMessage,
  onRequireAuth,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeThread =
    threads.find((t) => t.id === activeThreadId) || threads[0] || null;

  useEffect(() => {
    if (!userProfile || !activeThread) {
      setMessages([]);
      return;
    }

    const msgPath = `chatThreads/${activeThread.id}/messages`;
    const q = query(collection(db, msgPath), orderBy('createdAt', 'asc'), limit(100));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: ChatMessage[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        }));
        setMessages(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, msgPath);
      }
    );
    return unsub;
  }, [userProfile, activeThread?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread || !draft.trim() || sending) return;
    setSending(true);
    try {
      await onSendMessage(activeThread, draft.trim());
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  if (!userProfile) {
    return (
      <div className="viecai-card rounded-2xl p-12 text-center space-y-4">
        <MessageSquare className="w-10 h-10 text-blue-700 dark:text-blue-400 mx-auto" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Chat trực tiếp giữa Ứng viên & Nhà tuyển dụng</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
          Đăng nhập 1 chạm để trao đổi thời gian thực về lộ trình phỏng vấn, phúc lợi và giải đáp trực tiếp cùng bộ phận nhân sự.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="px-5 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 shadow-sm shadow-blue-900/20 cursor-pointer"
        >
          Đăng nhập ngay
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Tin nhắn trực tiếp thời gian thực
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Kết nối trao đổi tức thì giữa ứng viên và nhà tuyển dụng kèm thông báo đẩy thời gian thực.
        </p>
      </div>

      <div className="viecai-card rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[560px]">
        {/* Thread list */}
        <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300">
            Cuộc trò chuyện ({threads.length})
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {threads.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Chưa có cuộc hội thoại nào. Hãy nhấn nút <strong>Chat HR</strong> tại bất kỳ tin tuyển dụng nào để bắt đầu trao đổi trực tiếp.
              </div>
            ) : (
              threads.map((thread) => {
                const isSelected = activeThread?.id === thread.id;
                const isCandidate = thread.candidateId === userProfile.uid;
                const counterpartName = isCandidate ? thread.companyName : thread.candidateName;
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => onSelectThread(thread.id)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/75 dark:bg-blue-950/35'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-white truncate">{counterpartName}</span>
                    </div>
                    <div className="text-xs font-semibold text-blue-700 dark:text-blue-400 truncate mt-0.5">
                      {thread.jobTitle}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate mt-1">{thread.lastMessage}</div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Active Conversation */}
        <div className="lg:col-span-8 flex flex-col bg-slate-50/60 dark:bg-[#090E1A]">
          {activeThread ? (
            <>
              <div className="px-5 py-4 bg-white dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-[#090E1A] dark:bg-blue-700 text-white flex items-center justify-center shrink-0">
                    {activeThread.candidateId === userProfile.uid ? (
                      <Building2 className="w-4 h-4" />
                    ) : (
                      <User className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {activeThread.candidateId === userProfile.uid
                        ? `${activeThread.companyName} (${activeThread.employerName})`
                        : activeThread.candidateName}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">Vị trí: {activeThread.jobTitle}</div>
                  </div>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-5 space-y-3 max-h-[420px]">
                {messages.length === 0 ? (
                  <div className="text-center py-10 text-xs text-slate-500 dark:text-slate-400">
                    Bắt đầu cuộc trò chuyện bằng lời chào ngắn gọn về vị trí {activeThread.jobTitle}.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const mine = msg.senderId === userProfile.uid;
                    return (
                      <div key={msg.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[78%] px-4 py-2.5 rounded-xl text-sm leading-relaxed ${
                            mine
                              ? 'bg-blue-700 text-white shadow-sm'
                              : 'bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <div
                            className={`text-[11px] font-semibold mb-0.5 ${
                              mine ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {msg.senderName}
                          </div>
                          <div className="whitespace-pre-wrap">{msg.text}</div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={bottomRef} />
              </div>

              <form
                onSubmit={handleSend}
                className="p-4 bg-white dark:bg-[#0D1424] border-t border-slate-200 dark:border-slate-800 flex items-center gap-2.5"
              >
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={2000}
                  placeholder="Nhập tin nhắn trao đổi trực tiếp..."
                  className="flex-1 px-4 py-2.5 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-600"
                />
                <button
                  type="submit"
                  disabled={!draft.trim() || sending}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-blue-700 text-white text-sm font-semibold rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  Gửi
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center text-slate-500 dark:text-slate-400 space-y-2">
              <MessageSquare className="w-8 h-8 text-slate-300 dark:text-slate-600" />
              <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">Chọn một cuộc trò chuyện</div>
              <p className="text-xs max-w-sm">
                Tất cả tin nhắn giữa bạn và nhà tuyển dụng được bảo mật hai chiều và đồng bộ thời gian thực.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
