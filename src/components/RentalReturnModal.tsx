import React, { useState } from 'react';
import { 
  X, 
  RotateCcw, 
  Loader2, 
  DollarSign, 
  Calendar,
  User,
  Package,
  AlertTriangle,
  QrCode,
  Printer
} from 'lucide-react';
import { RentalOrder, Transaction } from '../types';
import { formatCurrency } from '../lib/utils';
import { QRScanner } from './QRScanner';
import { addTransaction, updateOrder } from '../services/mockData';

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

  const refundAmountValue = order.depositTotal - damageFee - (order.overdueFee || 0);

  const handleReturn = async () => {
    setIsSaving(true);
    try {
      // 1. Update order status
      const updatedOrder: RentalOrder = {
        ...order,
        status: 'Hoàn tất',
        actualReturnDate: new Date().toISOString().split('T')[0],
        damageFee: damageFee,
        notes: notes ? `${order.notes || ''}\n[Trả đồ]: ${notes}` : order.notes,
        returnStatus: damageFee > 0 ? 'Trả có hư hỏng' : 'Đã trả'
      };
      await updateOrder(updatedOrder);

      // 2. Create damage fee transaction if any
      if (damageFee > 0) {
        const damageTx: Transaction = {
          id: `TXD${Date.now().toString().slice(-6)}`,
          orderId: order.id,
          type: 'Thu phụ thu',
          amount: damageFee,
          method: 'Tiền mặt', // Default info
          category: 'Đền bù',
          description: `Phí hư hại đơn ${order.id}: ${notes}`,
          date: new Date().toLocaleString('vi-VN'),
          status: 'Thành công'
        };
        await addTransaction(damageTx);
      }

      // 3. Create refund transaction if any
      if (refundAmountValue > 0) {
        const refundTx: Transaction = {
          id: `TXR${Date.now().toString().slice(-6)}`,
          orderId: order.id,
          type: 'Hoàn cọc',
          amount: refundAmountValue,
          method: 'Tiền mặt',
          category: 'Tiền cọc',
          description: `Hoàn cọc đơn ${order.id}`,
          date: new Date().toLocaleString('vi-VN'),
          status: 'Thành công'
        };
        await addTransaction(refundTx);
      }

      setShowSuccess(true);
    } catch (error) {
      console.error("Return processing failed:", error);
      alert("Cỗ lỗi xảy ra khi xử lý trả đồ.");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 no-print">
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
          <div className="flex items-center gap-2">
            {showSuccess && (
              <button 
                onClick={handlePrint}
                className="p-2 hover:bg-white/10 rounded-full transition-colors text-emerald-400 hover:text-white"
                title="In biên lai trả đồ"
              >
                <Printer size={20} />
              </button>
            )}
            <button 
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-full transition-colors"
            >
              <X size={20} />
            </button>
          </div>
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
                  {order.items && order.items.length > 0 ? order.items.map((item, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-900">{item.name}</p>
                        <p className="text-[10px] text-slate-400">{item.color} / Size {item.size}</p>
                      </td>
                      <td className="px-4 py-3 text-center font-medium text-slate-600">{item.size}</td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900">{formatCurrency(item.deposit)}</td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={3} className="px-4 py-3 text-center text-slate-400 italic">Không có chi tiết sản phẩm</td>
                    </tr>
                  )}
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
                <span className="text-xl font-black text-emerald-600">{formatCurrency(refundAmountValue)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 shrink-0">
          {showSuccess ? (
            <div className="flex gap-3">
              <button 
                onClick={handlePrint}
                className="flex-1 py-4 bg-emerald-600 text-white rounded-2xl font-bold shadow-lg shadow-emerald-100 hover:bg-emerald-700 transition-all flex items-center justify-center gap-2"
              >
                <Printer size={18} />
                In biên lai trả đồ
              </button>
              <button 
                onClick={() => {
                  onSuccess(order.id);
                  onClose();
                }}
                className="px-8 py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all"
              >
                Hoàn tất
              </button>
            </div>
          ) : (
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
              ) : (
                <>Xác nhận trả đồ & Hoàn cọc</>
              )}
            </button>
          )}
        </div>
      </div>
    </div>

    {/* Return Receipt Template */}
      <div className="print-only p-8 text-black bg-white font-sans">
        <div className="text-center space-y-2 mb-8">
          <h1 className="text-xl font-black uppercase tracking-widest">TIỆM NHÀ MỊ</h1>
          <p className="text-[10px] font-medium tracking-wider">BIÊN LAI TRẢ ĐỒ & HOÀN CỌC</p>
          <div className="h-px bg-slate-200 w-16 mx-auto my-3"></div>
          <p className="text-xs text-slate-500">Mã đơn: {order.id}</p>
        </div>

        <div className="space-y-4 mb-8">
          <div className="flex justify-between items-center italic">
            <span className="text-xs text-slate-500 font-medium">Khách hàng:</span>
            <span className="text-sm font-bold">{order.customerName}</span>
          </div>
          <div className="flex justify-between items-center italic">
            <span className="text-xs text-slate-500 font-medium">Thời gian thuê:</span>
            <span className="text-xs">{order.pickupDate} - {order.returnDate}</span>
          </div>
        </div>

        <div className="bg-slate-50 p-6 rounded-2xl border-2 border-slate-900 border-dashed space-y-3 mb-8 italic">
          <div className="flex justify-between text-xs">
            <span className="text-slate-500">Tổng tiền cọc đã nhận:</span>
            <span className="font-bold">{formatCurrency(order.depositTotal)}</span>
          </div>
          {damageFee > 0 && (
            <div className="flex justify-between text-xs text-rose-600">
              <span className="font-medium">Phí hư hỏng / vệ sinh:</span>
              <span className="font-bold">-{formatCurrency(damageFee)}</span>
            </div>
          )}
          {order.overdueFee > 0 && (
            <div className="flex justify-between text-xs text-rose-600">
              <span className="font-medium">Phí quá hạn:</span>
              <span className="font-bold">-{formatCurrency(order.overdueFee)}</span>
            </div>
          )}
          <div className="h-px bg-slate-400 my-2"></div>
          <div className="flex justify-between items-center pt-2">
            <span className="text-sm font-black uppercase">Tiền hoàn trả:</span>
            <span className="text-xl font-black text-emerald-600">{formatCurrency(refundAmountValue)}</span>
          </div>
        </div>
        
        {notes && (
          <div className="mb-8 italic">
            <p className="text-[10px] font-bold text-slate-400 uppercase mb-1 italic">Ghi chú tình trạng trả đồ:</p>
            <p className="text-xs text-slate-600 italic">{notes}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-12 text-center text-xs mb-10 italic">
          <div className="space-y-12 italic">
            <p className="font-bold uppercase italic">Khách hàng ký nhận</p>
            <p className="text-[8px] text-slate-400 italic">(Ký và ghi rõ họ tên)</p>
          </div>
          <div className="space-y-12 italic">
            <p className="font-bold uppercase italic">Nhân viên xác nhận</p>
            <p className="font-bold italic">Admin Mị</p>
          </div>
        </div>

        <div className="text-center pt-6 border-t border-slate-100 italic">
          <p className="text-xs font-bold italic">Cảm ơn quý khách!</p>
          <p className="text-[9px] text-slate-500 mt-1 italic">Hẹn gặp lại quý khách tại Tiệm Nhà Mị</p>
        </div>
      </div>
    </>
  );
};
