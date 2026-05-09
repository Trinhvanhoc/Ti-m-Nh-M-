import React, { useState } from 'react';
import { 
  X, 
  User, 
  Phone, 
  Calendar, 
  Package, 
  CreditCard, 
  ShieldCheck,
  Printer,
  Edit2,
  Trash2,
  MessageSquare,
  Smartphone,
  Check,
  Plus,
  Loader2
} from 'lucide-react';
import { RentalOrder, Transaction } from '../types';
import { formatCurrency } from '../lib/utils';
import { StatusBadge } from './StatusBadge';
import { sendZaloBill, sendZaloReminder, sendSMS } from '../services/messagingService';
import { updateOrder, addTransaction } from '../services/mockData';

interface RentalDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: RentalOrder | null;
}

export const RentalDetailModal: React.FC<RentalDetailModalProps> = ({ isOpen, onClose, order }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isAddingPayment, setIsAddingPayment] = useState(false);
  const [paymentData, setPaymentData] = useState({ amount: 0, method: 'Chuyển khoản' as Transaction['method'], type: 'Thu tiền thuê' as Transaction['type'] });
  const [isSavingPayment, setIsSavingPayment] = useState(false);
  const [editData, setEditData] = useState<Partial<RentalOrder>>({});
  const [showConfirmCancel, setShowConfirmCancel] = useState(false);

  if (!isOpen || !order) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleAddPayment = async () => {
    if (paymentData.amount <= 0) return;
    
    setIsSavingPayment(true);
    try {
      const newTx: Transaction = {
        id: `TX${Date.now().toString().slice(-6)}`,
        orderId: order.id,
        type: paymentData.type,
        amount: paymentData.amount,
        method: paymentData.method,
        category: paymentData.type === 'Thu cọc' ? 'Tiền cọc' : 'Doanh thu thuê',
        description: `${paymentData.type} đơn hàng ${order.id}`,
        date: new Date().toLocaleString('vi-VN'),
        status: 'Thành công'
      };
      
      await addTransaction(newTx);
      setIsAddingPayment(false);
      setPaymentData({ amount: 0, method: 'Chuyển khoản', type: 'Thu tiền thuê' });
    } catch (error) {
      console.error("Payment add failed:", error);
    } finally {
      setIsSavingPayment(false);
    }
  };

  const handleCancelOrder = async () => {
    const canceledOrder: RentalOrder = { ...order, status: 'Đã hủy' };
    await updateOrder(canceledOrder);
    setShowConfirmCancel(false);
    onClose();
  };

  const startEdit = () => {
    setEditData({
      rentalTotal: order.rentalTotal,
      depositTotal: order.depositTotal,
      overdueFee: order.overdueFee,
      damageFee: order.damageFee,
      notes: order.notes,
      pickupDate: order.pickupDate,
      returnDate: order.returnDate
    });
    setIsEditing(true);
  };

  const saveEdit = async () => {
    const updated = {
      ...order,
      ...editData,
      grandTotal: (editData.rentalTotal || 0) + (editData.depositTotal || 0) + (editData.overdueFee || 0) + (editData.damageFee || 0)
    };
    await updateOrder(updated as RentalOrder);
    setIsEditing(false);
    onClose();
    alert("Đã cập nhật đơn hàng thành công!");
  };

  return (
    <>
      <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200 no-print">
        {showConfirmCancel && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm rounded-3xl p-6 print:hidden">
            <div className="bg-white p-6 rounded-2xl shadow-xl max-w-sm text-center animate-in zoom-in-95">
              <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 size={32} />
              </div>
              <h3 className="font-bold text-lg text-slate-900 mb-2">Xác nhận hủy đơn?</h3>
              <p className="text-sm text-slate-500 mb-6">Bạn có chắc chắn muốn hủy đơn hàng này không? Quá trình này không thể hoàn tác.</p>
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setShowConfirmCancel(false)}
                  className="flex-1 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-colors"
                >
                  Không
                </button>
                <button 
                  onClick={handleCancelOrder}
                  className="flex-1 py-2.5 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 shadow-lg shadow-rose-200 transition-all"
                >
                  Hủy đơn
                </button>
              </div>
            </div>
          </div>
        )}

      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh] relative">
        {/* Header */}
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-pink-500 rounded-xl flex items-center justify-center shadow-lg shadow-pink-500/20">
              <Package size={22} />
            </div>
            <div>
              <h3 className="font-bold text-lg">Chi tiết đơn thuê</h3>
              <p className="text-xs text-slate-400">Mã đơn: {order.id}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={handlePrint}
              className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-300 hover:text-white"
              title="In hóa đơn"
            >
              <Printer size={20} />
            </button>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-white/10 rounded-full transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Status & Summary */}
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <div className="flex items-center gap-4">
              <StatusBadge status={order.status} />
              <div className="h-8 w-px bg-slate-200"></div>
              <div>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Loại đơn</p>
                <p className="text-sm font-bold text-slate-900">{order.type}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Tổng cộng</p>
              <p className="text-xl font-black text-pink-600">{formatCurrency(order.grandTotal)}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Customer Info */}
            <div className="space-y-4">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <User size={14} />
                Thông tin khách hàng
              </h4>
              <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center font-bold">
                    {order.customerName.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{order.customerName}</p>
                    <p className="text-xs text-slate-500">{order.customerId}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <div className="flex items-center gap-2">
                    <Phone size={14} className="text-slate-400" />
                    <span className="text-xs font-medium">{order.customerPhone}</span>
                  </div>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => order.status === 'Quá hạn' ? sendZaloReminder(order) : sendZaloBill(order)}
                      className="p-1.5 hover:bg-blue-50 text-blue-600 rounded-lg transition-all"
                      title="Gửi Zalo"
                    >
                      <MessageSquare size={14} />
                    </button>
                    <button 
                      onClick={() => sendSMS(order, order.status === 'Quá hạn' ? 'reminder' : 'bill')}
                      className="p-1.5 hover:bg-emerald-50 text-emerald-600 rounded-lg transition-all"
                      title="Gửi SMS"
                    >
                      <Smartphone size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Timeline Info */}
            <div className="space-y-4">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Calendar size={14} />
                Thời gian thuê
              </h4>
              <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                    <span className="text-xs text-slate-500 font-medium">Ngày lấy</span>
                  </div>
                  <span className="text-sm font-bold text-slate-900">{order.pickupDate}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-rose-500"></div>
                    <span className="text-xs text-slate-500 font-medium">Ngày trả</span>
                  </div>
                  <span className="text-sm font-bold text-slate-900">{order.returnDate}</span>
                </div>
                <div className="pt-2 border-t border-slate-50 flex items-center justify-between text-[10px]">
                  <span className="text-slate-400">Ngày tạo đơn:</span>
                  <span className="font-medium text-slate-600">{order.orderDate}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Financial Details */}
          <div className="space-y-4">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Package size={14} />
              Danh sách sản phẩm
            </h4>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden divide-y divide-slate-50">
              {order.items && order.items.length > 0 ? order.items.map((item, idx) => (
                <div key={idx} className="p-4 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                  <div className="w-12 h-16 bg-slate-100 rounded-lg overflow-hidden shrink-0">
                    <img 
                      src={item.image || "https://picsum.photos/seed/aodai/100/150"} 
                      alt="Product" 
                      className="w-full h-full object-cover" 
                      referrerPolicy="no-referrer" 
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{item.name}</p>
                    <div className="flex items-center gap-2 mt-1">
                      {item.color && <span className="text-[10px] font-bold px-1.5 py-0.5 bg-pink-50 text-pink-600 rounded">{item.color}</span>}
                      {item.size && <span className="text-[10px] font-bold px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded">Size {item.size}</span>}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-900">{formatCurrency(item.rentalPrice)}</p>
                    <p className="text-[10px] text-slate-400">Cọc: {formatCurrency(item.deposit)}</p>
                  </div>
                </div>
              )) : (
                <div className="p-4 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                  <div className="w-12 h-16 bg-slate-100 rounded-lg overflow-hidden shrink-0">
                    <img src="https://picsum.photos/seed/aodai/100/150" alt="Product" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">Dữ liệu đơn hàng cũ</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded">Chưa lưu chi tiết phẩm</span>
                    </div>
                  </div>
                  <div className="text-right flex flex-col justify-center">
                    <p className="text-[10px] text-slate-400 italic">Tổng thuê: {formatCurrency(order.rentalTotal)}</p>
                    <p className="text-[10px] text-slate-400 italic">Tổng cọc: {formatCurrency(order.depositTotal)}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Financial Details */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <CreditCard size={14} />
                Chi tiết thanh toán
              </h4>
              <button 
                onClick={() => setIsAddingPayment(true)}
                className="text-[10px] font-bold text-pink-600 hover:text-pink-700 flex items-center gap-1"
              >
                <Plus size={12} />
                Thêm thanh toán
              </button>
            </div>
            
            {isAddingPayment && (
              <div className="p-4 bg-pink-50 rounded-2xl border border-pink-100 space-y-4 animate-in slide-in-from-top-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-pink-600 uppercase">Loại thu</label>
                    <select 
                      value={paymentData.type}
                      onChange={e => setPaymentData({...paymentData, type: e.target.value as Transaction['type']})}
                      className="w-full px-3 py-2 bg-white border-none rounded-xl text-xs focus:ring-1 focus:ring-pink-500"
                    >
                      <option value="Thu cọc">Thu cọc</option>
                      <option value="Thu tiền thuê">Thu tiền thuê</option>
                      <option value="Thu phụ thu">Thu phụ thu</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-pink-600 uppercase">Hình thức</label>
                    <select 
                      value={paymentMethod}
                      onChange={e => setPaymentData({...paymentData, method: e.target.value as Transaction['method']})}
                      className="w-full px-3 py-2 bg-white border-none rounded-xl text-xs focus:ring-1 focus:ring-pink-500"
                    >
                      <option value="Chuyển khoản">Chuyển khoản</option>
                      <option value="Tiền mặt">Tiền mặt</option>
                      <option value="QR Ngân hàng">QR Bank</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-pink-600 uppercase">Số tiền</label>
                  <div className="relative">
                    <input 
                      type="number" 
                      value={paymentData.amount}
                      onChange={e => setPaymentData({...paymentData, amount: Number(e.target.value)})}
                      className="w-full px-3 py-2 bg-white border-none rounded-xl text-sm font-bold focus:ring-1 focus:ring-pink-500"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">đ</span>
                  </div>
                </div>
                <div className="flex gap-2 pt-2">
                  <button 
                    onClick={() => setIsAddingPayment(false)}
                    className="flex-1 py-2 text-xs font-bold text-slate-500 hover:bg-white rounded-xl transition-all"
                  >
                    Hủy
                  </button>
                  <button 
                    onClick={handleAddPayment}
                    disabled={isSavingPayment || paymentData.amount <= 0}
                    className="flex-1 py-2 bg-pink-600 text-white rounded-xl text-xs font-bold shadow-sm shadow-pink-200 hover:bg-pink-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSavingPayment ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                    Xác nhận thu
                  </button>
                </div>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-4 space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500">Tiền thuê sản phẩm</span>
                  {isEditing ? (
                    <input type="number" value={editData.rentalTotal} onChange={e => setEditData({...editData, rentalTotal: Number(e.target.value)})} className="border p-1 rounded text-right w-24" />
                  ) : (
                    <span className="font-bold text-slate-900">{formatCurrency(order.rentalTotal)}</span>
                  )}
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500">Tiền cọc</span>
                  {isEditing ? (
                    <input type="number" value={editData.depositTotal} onChange={e => setEditData({...editData, depositTotal: Number(e.target.value)})} className="border p-1 rounded text-right w-24" />
                  ) : (
                    <span className="font-bold text-slate-900">{formatCurrency(order.depositTotal)}</span>
                  )}
                </div>
                
                {(order.overdueFee > 0 || isEditing) && (
                  <div className="flex justify-between items-center text-sm text-rose-600">
                    <span className="font-medium">Phí quá hạn</span>
                    {isEditing ? (
                      <input type="number" value={editData.overdueFee} onChange={e => setEditData({...editData, overdueFee: Number(e.target.value)})} className="border p-1 rounded border-rose-200 text-right w-24" />
                    ) : (
                      <span className="font-bold">+{formatCurrency(order.overdueFee)}</span>
                    )}
                  </div>
                )}
                
                {(order.damageFee > 0 || isEditing) && (
                  <div className="flex justify-between items-center text-sm text-rose-600">
                    <span className="font-medium">Phí hư hại</span>
                    {isEditing ? (
                      <input type="number" value={editData.damageFee} onChange={e => setEditData({...editData, damageFee: Number(e.target.value)})} className="border p-1 rounded border-rose-200 text-right w-24" />
                    ) : (
                      <span className="font-bold">+{formatCurrency(order.damageFee)}</span>
                    )}
                  </div>
                )}
              </div>
              <div className="bg-slate-50 p-4 flex justify-between items-center border-t border-slate-100">
                <span className="text-sm font-bold text-slate-900">Tổng cộng thanh toán</span>
                <span className="text-lg font-black text-pink-600">
                  {formatCurrency(isEditing ? ((editData.rentalTotal || 0) + (editData.depositTotal || 0) + (editData.overdueFee || 0) + (editData.damageFee || 0)) : order.grandTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Notes */}
          {(order.notes || isEditing) && (
            <div className="space-y-4">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest">Ghi chú & Yêu cầu riêng</h4>
              <div className="bg-amber-50 p-4 rounded-xl border border-amber-100 text-sm text-amber-900">
                {isEditing ? (
                  <textarea 
                    value={editData.notes || ''} 
                    onChange={e => setEditData({...editData, notes: e.target.value})}
                    className="w-full bg-white border border-amber-200 p-2 rounded" 
                    rows={3} 
                  />
                ) : (
                  <p>{order.notes}</p>
                )}
              </div>
            </div>
          )}

          {/* Staff Info */}
          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium">
            <ShieldCheck size={14} />
            <span>Nhân viên lập đơn: {order.staffName}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-between items-center shrink-0 print:hidden">
          <div className="flex gap-2">
            {!isEditing && (
              <>
                <button onClick={() => setShowConfirmCancel(true)} className="px-4 py-2 bg-white border border-slate-200 text-rose-600 rounded-xl text-xs font-bold hover:bg-rose-50 transition-all flex items-center gap-2 disabled:opacity-50" disabled={order.status === 'Đã hủy' || order.status === 'Hoàn tất'}>
                  <Trash2 size={14} />
                  Hủy đơn
                </button>
                <button onClick={startEdit} className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all flex items-center gap-2 disabled:opacity-50" disabled={order.status === 'Đã hủy' || order.status === 'Hoàn tất'}>
                  <Edit2 size={14} />
                  Sửa đơn
                </button>
              </>
            )}
            {isEditing && (
              <button onClick={() => setIsEditing(false)} className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all">
                Hủy bỏ sửa
              </button>
            )}
          </div>
          
          {isEditing ? (
            <button onClick={saveEdit} className="px-8 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-bold shadow-lg shadow-emerald-200 hover:bg-emerald-700 transition-all flex items-center gap-2">
              <Check size={18} />
              Lưu thay đổi
            </button>
          ) : (
            <button 
              onClick={onClose}
              className="px-8 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
            >
              Đóng
            </button>
          )}
        </div>
      </div>
    </div>

    {/* Print Template */}
      <div className="print-only p-8 text-black bg-white font-sans">
        <div className="text-center space-y-2 mb-8">
          <h1 className="text-2xl font-black uppercase tracking-widest">TIỆM NHÀ MỊ</h1>
          <p className="text-sm font-medium">Cho thuê trang phục & Phụ kiện cao cấp</p>
          <div className="h-px bg-slate-200 w-32 mx-auto my-4"></div>
          <h2 className="text-xl font-bold uppercase">HÓA ĐƠN THANH TOÁN</h2>
          <p className="text-xs text-slate-500">Mã đơn: {order.id}</p>
        </div>

        <div className="grid grid-cols-2 gap-8 mb-8">
          <div className="space-y-1">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Thông tin khách hàng</p>
            <p className="text-sm font-bold">{order.customerName}</p>
            <p className="text-xs">{order.customerPhone}</p>
            <p className="text-xs text-slate-500">{order.customerId}</p>
          </div>
          <div className="space-y-1 text-right">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Thông tin đơn hàng</p>
            <p className="text-xs"><span className="font-medium">Ngày lập:</span> {order.orderDate}</p>
            <p className="text-xs"><span className="font-medium">Ngày lấy:</span> {order.pickupDate}</p>
            <p className="text-xs"><span className="font-medium">Ngày trả:</span> {order.returnDate}</p>
          </div>
        </div>

        <table className="w-full mb-8">
          <thead className="border-b-2 border-slate-900">
            <tr>
              <th className="py-2 text-left text-xs font-black uppercase tracking-widest">Sản phẩm</th>
              <th className="py-2 text-center text-xs font-black uppercase tracking-widest">Phân loại</th>
              <th className="py-2 text-right text-xs font-black uppercase tracking-widest">Đơn giá</th>
              <th className="py-2 text-right text-xs font-black uppercase tracking-widest">Tiền cọc</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 italic">
            {order.items && order.items.length > 0 ? order.items.map((item, idx) => (
              <tr key={idx}>
                <td className="py-3 text-sm font-bold italic">{item.name}</td>
                <td className="py-3 text-center text-xs italic">{item.color} / Size {item.size}</td>
                <td className="py-3 text-right text-sm font-bold italic">{formatCurrency(item.rentalPrice)}</td>
                <td className="py-3 text-right text-sm font-bold italic">{formatCurrency(item.deposit)}</td>
              </tr>
            )) : (
              <tr>
                <td className="py-3 text-sm font-bold italic">Đơn hàng tổng</td>
                <td className="py-3 text-center text-xs italic">-</td>
                <td className="py-3 text-right text-sm font-bold italic">{formatCurrency(order.rentalTotal)}</td>
                <td className="py-3 text-right text-sm font-bold italic">{formatCurrency(order.depositTotal)}</td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="flex justify-end mb-12">
          <div className="w-64 space-y-3">
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 italic">Tiền thuê:</span>
              <span className="font-bold italic">{formatCurrency(order.rentalTotal)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-slate-500 italic">Tổng tiền cọc:</span>
              <span className="font-bold italic">{formatCurrency(order.depositTotal)}</span>
            </div>
            {order.overdueFee > 0 && (
              <div className="flex justify-between text-xs text-rose-600">
                <span className="font-medium italic">Phí quá hạn:</span>
                <span className="font-bold italic">+{formatCurrency(order.overdueFee)}</span>
              </div>
            )}
            {order.damageFee > 0 && (
              <div className="flex justify-between text-xs text-rose-600">
                <span className="font-medium italic">Phí hư hại:</span>
                <span className="font-bold italic">+{formatCurrency(order.damageFee)}</span>
              </div>
            )}
            <div className="h-px bg-slate-900 my-2"></div>
            <div className="flex justify-between items-center pt-2">
              <span className="text-sm font-black uppercase leading-none">Tổng thanh toán:</span>
              <span className="text-lg font-black text-pink-600 leading-none">{formatCurrency(order.grandTotal)}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-12 text-center text-xs mb-12">
          <div className="space-y-16">
            <p className="font-bold uppercase italic">Khách hàng ký tên</p>
            <p className="text-[10px] text-slate-400 font-medium italic">(Ký và ghi rõ họ tên)</p>
          </div>
          <div className="space-y-16">
            <p className="font-bold uppercase italic">Người lập hóa đơn</p>
            <p className="font-bold italic">{order.staffName}</p>
          </div>
        </div>

        <div className="text-center space-y-1 border-t border-slate-100 pt-8">
          <p className="text-sm font-bold italic">Cảm ơn quý khách đã tin tưởng Tiệm Nhà Mị!</p>
          <p className="text-[10px] text-slate-500 italic">Mọi thắc mắc xin vui lòng liên hệ: 09xx.xxx.xxx</p>
        </div>
      </div>
    </>
  );
};
