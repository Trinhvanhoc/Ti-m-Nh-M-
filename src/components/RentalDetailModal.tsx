import React from 'react';
import { 
  X, 
  User, 
  Phone, 
  Calendar, 
  Package, 
  CreditCard, 
  Clock, 
  ShieldCheck,
  Printer,
  Edit2,
  Trash2,
  ChevronRight
} from 'lucide-react';
import { RentalOrder } from '../types';
import { formatCurrency, cn } from '../lib/utils';
import { StatusBadge } from './StatusBadge';

interface RentalDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: RentalOrder | null;
}

export const RentalDetailModal: React.FC<RentalDetailModalProps> = ({ isOpen, onClose, order }) => {
  if (!isOpen || !order) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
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
            <button className="p-2 hover:bg-white/10 rounded-full transition-colors text-slate-300 hover:text-white">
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
                <div className="flex items-center gap-2 text-slate-600">
                  <Phone size={14} className="text-slate-400" />
                  <span className="text-xs font-medium">{order.customerPhone}</span>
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
              <div className="p-4 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                <div className="w-12 h-16 bg-slate-100 rounded-lg overflow-hidden shrink-0">
                  <img src="https://picsum.photos/seed/aodai/100/150" alt="Product" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">Áo dài cách tân Cổ Ngọc</p>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] font-bold px-1.5 py-0.5 bg-pink-50 text-pink-600 rounded">Hồng</span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded">Size M</span>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-slate-900">{formatCurrency(order.rentalTotal)}</p>
                  <p className="text-[10px] text-slate-400">Cọc: {formatCurrency(order.depositTotal)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Financial Details */}
          <div className="space-y-4">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <CreditCard size={14} />
              Chi tiết thanh toán
            </h4>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-4 space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Tiền thuê sản phẩm</span>
                  <span className="font-bold text-slate-900">{formatCurrency(order.rentalTotal)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Tiền cọc</span>
                  <span className="font-bold text-slate-900">{formatCurrency(order.depositTotal)}</span>
                </div>
                {order.overdueFee > 0 && (
                  <div className="flex justify-between text-sm text-rose-600">
                    <span className="font-medium">Phí quá hạn</span>
                    <span className="font-bold">+{formatCurrency(order.overdueFee)}</span>
                  </div>
                )}
                {order.damageFee > 0 && (
                  <div className="flex justify-between text-sm text-rose-600">
                    <span className="font-medium">Phí hư hại</span>
                    <span className="font-bold">+{formatCurrency(order.damageFee)}</span>
                  </div>
                )}
              </div>
              <div className="bg-slate-50 p-4 flex justify-between items-center">
                <span className="text-sm font-bold text-slate-900">Tổng cộng thanh toán</span>
                <span className="text-lg font-black text-pink-600">{formatCurrency(order.grandTotal)}</span>
              </div>
            </div>
          </div>

          {/* Staff Info */}
          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-medium">
            <ShieldCheck size={14} />
            <span>Nhân viên lập đơn: {order.staffName}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 flex justify-between items-center shrink-0">
          <div className="flex gap-2">
            <button className="px-4 py-2 bg-white border border-slate-200 text-rose-600 rounded-xl text-xs font-bold hover:bg-rose-50 transition-all flex items-center gap-2">
              <Trash2 size={14} />
              Hủy đơn
            </button>
            <button className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all flex items-center gap-2">
              <Edit2 size={14} />
              Sửa đơn
            </button>
          </div>
          <button 
            onClick={onClose}
            className="px-8 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
