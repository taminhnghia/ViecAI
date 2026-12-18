import React, { useState } from 'react';
import { X, Printer, FileCheck2, Building2, ShieldCheck } from 'lucide-react';
import { PaymentRecord } from '../types';

interface VatInvoiceModalProps {
  payment: PaymentRecord | null;
  defaultTaxCode?: string;
  defaultEmail?: string;
  onClose: () => void;
}

export const VatInvoiceModal: React.FC<VatInvoiceModalProps> = ({
  payment,
  defaultTaxCode = '0316892451',
  defaultEmail = 'ketoan@doanhnghiep.vn',
  onClose,
}) => {
  const [buyerCompany, setBuyerCompany] = useState(payment?.companyName || 'Doanh nghiệp Khách hàng');
  const [buyerTaxCode, setBuyerTaxCode] = useState(defaultTaxCode);
  const [buyerAddress, setBuyerAddress] = useState('Quận 1, TP. Hồ Chí Minh, Việt Nam');
  const [buyerEmail, setBuyerEmail] = useState(defaultEmail);

  if (!payment) return null;

  // Compute VAT 8% inclusive breakdown
  const totalVnd = Math.max(0, payment.amountVnd);
  const subtotalBeforeVat = Math.round(totalVnd / 1.08);
  const vatAmount = totalVnd - subtotalBeforeVat;
  const issueDate = new Date().toLocaleDateString('vi-VN');

  return (
    <div
      className="fixed inset-0 z-50 bg-[#050811]/80 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex-none flex items-center justify-between px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            <FileCheck2 className="w-4 h-4 text-blue-700 dark:text-blue-400 shrink-0" />
            <h3 className="text-sm font-bold text-slate-950 dark:text-white truncate">
              Biên lai & Đề nghị xuất Hóa đơn VAT (8%) — {payment.transactionRef}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hóa đơn VAT"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Editable Buyer Legal Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-[#090E1A] border border-slate-200 dark:border-slate-800">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Tên pháp nhân xuất hóa đơn
              </label>
              <input
                type="text"
                value={buyerCompany}
                onChange={(e) => setBuyerCompany(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Mã số thuế (MST)
              </label>
              <input
                type="text"
                value={buyerTaxCode}
                onChange={(e) => setBuyerTaxCode(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Địa chỉ đăng ký kinh doanh
              </label>
              <input
                type="text"
                value={buyerAddress}
                onChange={(e) => setBuyerAddress(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">
                Email nhận hóa đơn điện tử XML/PDF
              </label>
              <input
                type="email"
                value={buyerEmail}
                onChange={(e) => setBuyerEmail(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-[#0D1424] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* Printable Official Receipt / VAT Proforma */}
          <div
            id="cv-print-area"
            className="bg-white text-slate-900 border border-slate-300 rounded-xl p-5 space-y-4 shadow-xs"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-3">
              <div>
                <div className="text-base font-extrabold text-blue-800 tracking-tight">
                  VIECAI.ASIA — NỀN TẢNG TUYỂN DỤNG AI VIỆT NAM
                </div>
                <div className="text-[11px] text-slate-600 mt-0.5">
                  Đơn vị phát hành: Công ty Cổ phần Công nghệ ViecAi.asia · MST: 0319888666
                </div>
                <div className="text-[11px] text-slate-600">
                  Trụ sở: Tầng 18, Tòa nhà Bitexco Financial, Quận 1, TP. Hồ Chí Minh
                </div>
              </div>
              <div className="text-right font-mono shrink-0">
                <div className="text-xs font-extrabold text-slate-950">BIÊN LAI / HÓA ĐƠN VAT</div>
                <div className="text-[11px] text-slate-600">Số: {payment.transactionRef}</div>
                <div className="text-[11px] text-slate-600">Ngày: {issueDate}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-500">Đơn vị mua hàng: </span>
                <strong className="text-slate-950">{buyerCompany}</strong>
              </div>
              <div>
                <span className="text-slate-500">Mã số thuế: </span>
                <strong className="font-mono text-slate-950">{buyerTaxCode || '—'}</strong>
              </div>
              <div className="sm:col-span-2">
                <span className="text-slate-500">Địa chỉ: </span>
                <span>{buyerAddress}</span>
              </div>
              <div>
                <span className="text-slate-500">Hình thức thanh toán: </span>
                <strong className="uppercase">{payment.method}</strong>
              </div>
              <div>
                <span className="text-slate-500">Email e-Invoice: </span>
                <span>{buyerEmail}</span>
              </div>
            </div>

            <table className="w-full text-xs border-collapse border border-slate-200">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="border border-slate-200 px-2.5 py-2 text-left">STT</th>
                  <th className="border border-slate-200 px-2.5 py-2 text-left">Tên dịch vụ tuyển dụng</th>
                  <th className="border border-slate-200 px-2.5 py-2 text-center">ĐVT</th>
                  <th className="border border-slate-200 px-2.5 py-2 text-right">Thành tiền (VNĐ)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-200 px-2.5 py-2">01</td>
                  <td className="border border-slate-200 px-2.5 py-2 font-semibold">
                    {payment.packageName}
                  </td>
                  <td className="border border-slate-200 px-2.5 py-2 text-center">Gói</td>
                  <td className="border border-slate-200 px-2.5 py-2 text-right font-mono">
                    {subtotalBeforeVat.toLocaleString('vi-VN')}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="flex flex-col items-end space-y-1 text-xs font-mono">
              <div className="flex justify-between w-64">
                <span className="text-slate-600">Cộng tiền hàng (trước VAT):</span>
                <span>{subtotalBeforeVat.toLocaleString('vi-VN')} ₫</span>
              </div>
              <div className="flex justify-between w-64">
                <span className="text-slate-600">Thuế suất GTGT (8%):</span>
                <span>{vatAmount.toLocaleString('vi-VN')} ₫</span>
              </div>
              <div className="flex justify-between w-64 pt-1.5 border-t border-slate-300 text-sm font-extrabold text-blue-800">
                <span>TỔNG THANH TOÁN:</span>
                <span>{totalVnd.toLocaleString('vi-VN')} ₫</span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                Trạng thái: {payment.status === 'refunded' ? 'Đã hoàn tiền' : 'Đã thanh toán · Hợp lệ xuất VAT'}
              </span>
              <span className="inline-flex items-center gap-1">
                <Building2 className="w-3.5 h-3.5" />
                Ký điện tử bởi ViecAi.asia
              </span>
            </div>
          </div>
        </div>

        {/* Sticky Footer */}
        <div className="flex-none flex items-center justify-end gap-2 px-4 sm:px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#090E1A]">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            In / Lưu Hóa đơn VAT PDF
          </button>
        </div>
      </div>
    </div>
  );
};
