import React, { useState } from 'react';
import { Download, Share, X, WifiOff, Smartphone } from 'lucide-react';
import { usePWAInstall, useOnlineStatus } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'dark' | 'light' }> = ({ variant = 'dark' }) => {
  const { canInstall, isIOS, isInstalled, promptInstall } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || (!canInstall && !isIOS)) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => (isIOS ? setShowIOSGuide(true) : void promptInstall())}
        className={`inline-flex items-center gap-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
          variant === 'dark'
            ? 'text-blue-400 hover:text-blue-300'
            : 'text-blue-700 hover:text-blue-800'
        }`}
      >
        {isIOS ? <Share className="w-3.5 h-3.5" /> : <Download className="w-3.5 h-3.5" />}
        Cài đặt App ViecAi.asia
      </button>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 bg-[#050811]/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0D1424] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-sm w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-5 h-5 text-blue-700 dark:text-blue-400" />
                <h3 className="text-base font-bold">Cài đặt ViecAi.asia lên màn hình chính</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="Đóng hướng dẫn"
                className="p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Trên iPhone hoặc iPad (Safari), thực hiện 2 bước nhanh để mở ViecAi.asia toàn màn hình như ứng dụng gốc:
            </p>
            <ol className="text-xs text-slate-700 dark:text-slate-300 space-y-2 list-decimal pl-4">
              <li>
                Nhấn vào biểu tượng <strong>Chia sẻ (Share)</strong> ở thanh dưới cùng của trình duyệt Safari.
              </li>
              <li>
                Cuộn xuống chọn <strong>Thêm vào MH chính (Add to Home Screen)</strong> rồi nhấn <strong>Thêm</strong>.
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold rounded-xl cursor-pointer"
            >
              Đã hiểu
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white border border-slate-700 rounded-xl shadow-lg text-xs font-medium">
      <WifiOff className="w-4 h-4 text-amber-400 shrink-0" />
      <span>Bạn đang ngoại tuyến — Dữ liệu đã lưu vẫn hiển thị ổn định.</span>
    </div>
  );
};
