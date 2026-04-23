import React from 'react';
import { 
  AlertCircle, 
  Clock, 
  User, 
  Package, 
  ChevronRight, 
  Search,
  Filter,
  AlertTriangle,
  Calendar,
  MessageSquare,
  Smartphone
} from 'lucide-react';
import { MOCK_ORDERS } from '../services/mockData';
import { formatCurrency } from '../lib/utils';
import { differenceInDays, parseISO } from 'date-fns';
import { sendZaloReminder, sendSMS } from '../services/messagingService';

export const OverdueList: React.FC = () => {
  const overdueOrders = MOCK_ORDERS.filter(order => order.status === 'Quá hạn');

  const getOverdueDays = (returnDate: string) => {
    const today = new Date();
    const returnD = parseISO(returnDate);
    return Math.abs(differenceInDays(today, returnD));
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-3">
            <AlertCircle className="text-rose-600" size={28} />
            Danh sách quá hạn
          </h2>
          <p className="text-slate-500 text-sm">Quản lý các đơn thuê đã quá hạn trả đồ.</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-rose-50 border border-rose-100 rounded-xl">
          <AlertTriangle size={18} className="text-rose-600 animate-pulse" />
          <span className="text-sm font-bold text-rose-700">{overdueOrders.length} đơn đang quá hạn</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm border-l-4 border-l-rose-500">
          <p className="text-xs text-slate-500 font-medium mb-1">Tổng tiền phụ thu dự kiến</p>
          <h3 className="text-2xl font-bold text-rose-600">
            {formatCurrency(overdueOrders.reduce((sum, o) => sum + (o.overdueFee || 0), 0))}
          </h3>
          <p className="mt-2 text-[10px] text-slate-400 font-medium italic">
            * Tính dựa trên số ngày quá hạn hiện tại
          </p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-xs text-slate-500 font-medium mb-1">Thời gian quá hạn lâu nhất</p>
          <h3 className="text-2xl font-bold text-slate-900">5 ngày</h3>
          <div className="mt-2 flex items-center gap-1 text-[10px] text-amber-600 font-bold">
            <span>Cần liên hệ khách ngay</span>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-xs text-slate-500 font-medium mb-1">Tỷ lệ quá hạn</p>
          <h3 className="text-2xl font-bold text-indigo-600">2.5%</h3>
          <div className="mt-2 flex items-center gap-1 text-[10px] text-indigo-500 font-medium">
            <span>Thấp hơn mức trung bình (5%)</span>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[300px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Tìm theo mã đơn, tên khách..." 
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-rose-500 transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1 px-3 py-2 bg-slate-50 rounded-xl text-slate-600 text-sm font-medium cursor-pointer hover:bg-slate-100 transition-colors">
            <Filter size={16} />
            <span>Bộ lọc</span>
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {overdueOrders.length === 0 ? (
          <div className="bg-white py-16 rounded-3xl border border-dashed border-slate-200 flex flex-col items-center justify-center text-center">
            <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 mb-4">
              <CheckCircle2 size={32} />
            </div>
            <h4 className="font-bold text-slate-900">Tuyệt vời!</h4>
            <p className="text-sm text-slate-500">Hiện tại không có đơn hàng nào quá hạn.</p>
          </div>
        ) : (
          overdueOrders.map((order) => {
            const overdueDays = getOverdueDays(order.returnDate);
            return (
              <div key={order.id} className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-all group border-l-4 border-l-rose-500">
                <div className="p-6 flex flex-wrap items-center gap-6">
                  <div className="flex-1 min-w-[200px]">
                    <div className="flex items-center gap-3 mb-2">
                      <span className="px-2 py-0.5 bg-rose-100 text-rose-700 text-[10px] font-bold rounded uppercase tracking-wider">
                        Quá hạn {overdueDays} ngày
                      </span>
                      <span className="text-xs font-bold text-slate-400">{order.id}</span>
                    </div>
                    <h4 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                      {order.customerName}
                      <span className="text-xs font-normal text-slate-400">| {order.customerPhone}</span>
                    </h4>
                    <div className="flex items-center gap-4 mt-3">
                      <div className="flex items-center gap-1.5 text-xs text-slate-500">
                        <Calendar size={14} className="text-slate-400" />
                        Hẹn trả: <span className="font-bold text-slate-700">{order.returnDate}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-rose-600 font-bold">
                        <Clock size={14} />
                        Trễ: {overdueDays} ngày
                      </div>
                    </div>
                  </div>

                  <div className="w-px h-12 bg-slate-100 hidden md:block"></div>

                  <div className="flex-1 min-w-[200px]">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-2">Sản phẩm thuê</p>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400">
                        <Package size={16} />
                      </div>
                      <span className="text-xs font-medium text-slate-700">Áo dài cách tân Cổ Ngọc (Hồng, S)</span>
                    </div>
                  </div>

                  <div className="w-px h-12 bg-slate-100 hidden md:block"></div>

                  <div className="text-right min-w-[120px]">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Phụ thu dự kiến</p>
                    <p className="text-lg font-bold text-rose-600">{formatCurrency(order.overdueFee || 0)}</p>
                    <button 
                      onClick={() => sendZaloReminder(order)}
                      className="mt-2 text-[10px] font-bold text-indigo-600 hover:underline flex items-center gap-1 ml-auto"
                    >
                      Liên hệ khách (Zalo)
                      <ChevronRight size={12} />
                    </button>
                  </div>
                </div>
                
                <div className="bg-rose-50/50 px-6 py-3 flex items-center justify-between border-t border-rose-100/50">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1 text-[10px] text-slate-500">
                      <User size={12} />
                      Nhân viên: <span className="font-bold">{order.staffName}</span>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] text-slate-500">
                      <AlertTriangle size={12} className="text-amber-500" />
                      Tình trạng: <span className="font-bold text-amber-600">Chưa liên hệ được</span>
                    </div>
                  </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => sendZaloReminder(order)}
                        className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-[10px] font-bold hover:bg-blue-100 transition-all flex items-center gap-1.5"
                      >
                        <MessageSquare size={12} />
                        Nhắc Zalo
                      </button>
                      <button 
                        onClick={() => sendSMS(order, 'reminder')}
                        className="px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-lg text-[10px] font-bold hover:bg-emerald-100 transition-all flex items-center gap-1.5"
                      >
                        <Smartphone size={12} />
                        Gửi SMS
                      </button>
                      <button className="px-3 py-1.5 bg-white border border-slate-200 text-slate-600 rounded-lg text-[10px] font-bold hover:bg-slate-50 transition-all">
                        Ghi chú
                      </button>
                    <button className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-[10px] font-bold hover:bg-rose-700 transition-all shadow-sm shadow-rose-200">
                      Xử lý trả đồ
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

const CheckCircle2 = ({ size, className }: { size: number, className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/>
  </svg>
);
