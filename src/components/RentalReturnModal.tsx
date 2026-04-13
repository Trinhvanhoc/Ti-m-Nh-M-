import React, { useState, useEffect } from 'react';
import { 
  X, 
  RotateCcw, 
  AlertCircle, 
  CheckCircle2, 
  Loader2, 
  DollarSign, 
  Calendar,
  User,
  Package,
  AlertTriangle,
  QrCode
} from 'lucide-react';
import { RentalOrder } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { QRScanner } from './QRScanner';

interface RentalReturnModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: RentalOrder | null;
  onSuccess: (orderId: string) => void;
}

export const RentalReturnModal: React.FC<RentalReturnModalProps> = ({ 
  isOpen, 
  onClose, 
  order,
  onSuccess
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [damageFee, setDamageFee] = useState<number>(0);
  const [notes, setNotes] = useState('');
  const [showScanner, setShowScanner] = useState(false);

  if (!isOpen || !order) return null;

  const handleReturn = () => {
    setIsSaving(true);
    // Simulate API call
    setTimeout(() => {
      setIsSaving(false);
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        onSuccess(order.id);
        onClose();
      }, 1500);
    }, 1000);
  };

  const refundAmount = order.depositTotal - damageFee;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      {showScanner && (
        <QRScanner 
          onScanSuccess={(code) => {
            console.log("Scanned item for return:", code);
            setShowScanner(false);
          }}
          onClose={() => setShowScanner(false)}
          title="Quét mã đồ trả"
        />
      )}

      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
              <RotateCcw size={22} />
            </div>
            <div>
              <h3 className="font-bold text-lg">Xử lý trả đồ</h3>
              <p className="text-xs text-slate-400">Mã đơn: {order.id}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Order Summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-2 mb-3 text-slate-500">
                <User size={16} />
                <span className="text-xs font-bold uppercase tracking-wider">Thông tin khách hàng</span>
              </div>
              <p className="font-bold text-slate-900">{order.customerName}</p>
              <p className="text-sm text-slate-500">{order.customerPhone}</p>
            </div>
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="flex items-center gap-2 mb-3 text-slate-500">
                <Calendar size={16} />
                <span className="text-xs font-bold uppercase tracking-wider">Thời gian thuê</span>
              </div>
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-[10px] text-slate-400 uppercase">Ngày lấy</p>
                  <p className="text-sm font-bold text-slate-700">{order.pickupDate}</p>
                </div>
                <div className="w-8 h-px bg-slate-200"></div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-400 uppercase">Hạn trả</p>
                  <p className="text-sm font-bold text-rose-600">{order.returnDate}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Items List (Mock) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-500">
                <Package size={16} />
                <span className="text-xs font-bold uppercase tracking-wider">Danh sách đồ thuê</span>
              </div>
              <button 
                onClick={() => setShowScanner(true)}
                className="flex items-center gap-1.5 text-xs font-bold text-pink-600 hover:text-pink-700"
              >
                <QrCode size={14} />
                Quét mã trả đồ
              </button>
            </div>
            <div className="border border-slate-100 rounded-2xl overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-2 text-left font-bold text-slate-500 text-[10px] uppercase">Sản phẩm</th>
                    <th className="px-4 py-2 text-center font-bold text-slate-500 text-[10px] uppercase">Size</th>
                    <th className="px-4 py-2 text-right font-bold text-slate-500 text-[10px] uppercase">Tiền cọc</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  <tr>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">Áo dài cách tân Cổ Ngọc</p>
                      <p className="text-[10px] text-slate-400">SKU: ADCT-HONG-S-01</p>
                    </td>
                    <td className="px-4 py-3 text-center font-medium text-slate-600">S</td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900">{formatCurrency(250000)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Return Processing */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                  <AlertTriangle size={14} className="text-amber-500" />
                  Phí hư hỏng / Bẩn (nếu có)
                </label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="number" 
                    value={damageFee}
                    onChange={(e) => setDamageFee(Number(e.target.value))}
                    placeholder="0"
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl text-sm font-bold focus:ring-2 focus:ring-pink-500 transition-all"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Ghi chú tình trạng</label>
                <textarea 
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ví dụ: Rách tà áo, dính vết bẩn cứng đầu..."
                  className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all h-[46px] resize-none"
                />
              </div>
            </div>

            {/* Financial Summary */}
            <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-100 space-y-3">
              <div className="flex justify-between items-center text-sm">
                <span className="text-emerald-700 font-medium">Tổng tiền cọc đã nhận:</span>
                <span className="font-bold text-emerald-900">{formatCurrency(order.depositTotal)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-rose-600 font-medium">Trừ phí hư hỏng:</span>
                <span className="font-bold text-rose-700">-{formatCurrency(damageFee)}</span>
              </div>
              {order.overdueFee > 0 && (
                <div className="flex justify-between items-center text-sm">
                  <span className="text-rose-600 font-medium">Trừ phí quá hạn:</span>
                  <span className="font-bold text-rose-700">-{formatCurrency(order.overdueFee)}</span>
                </div>
              )}
              <div className="pt-3 border-t border-emerald-200 flex justify-between items-center">
                <span className="text-emerald-800 font-bold">Tiền hoàn trả khách:</span>
                <span className="text-xl font-black text-emerald-600">{formatCurrency(refundAmount - order.overdueFee)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 shrink-0">
          <button 
            onClick={handleReturn}
            disabled={isSaving}
            className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold shadow-lg shadow-slate-200 hover:bg-slate-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Đang xử lý...
              </>
            ) : showSuccess ? (
              <>
                <CheckCircle2 size={18} />
                Hoàn tất trả đồ
              </>
            ) : (
              <>
                Xác nhận trả đồ & Hoàn cọc
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
