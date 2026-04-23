import React, { useState } from 'react';
import { Search, Filter, Plus, Eye, Edit2, Trash2, RotateCcw } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { MOCK_ORDERS } from '../services/mockData';
import { formatCurrency, cn } from '../lib/utils';
import { RentalCreateModal } from '../components/RentalCreateModal';
import { RentalReturnModal } from '../components/RentalReturnModal';
import { RentalOrder } from '../types';
import { RentalDetailModal } from '../components/RentalDetailModal';
import { Printer, MessageSquare, Smartphone } from 'lucide-react';
import { sendZaloBill, sendSMS } from '../services/messagingService';

export const RentalList: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<RentalOrder | null>(null);

  const handleReturnClick = (order: RentalOrder) => {
    setSelectedOrder(order);
    setIsReturnModalOpen(true);
  };

  const handleDetailClick = (order: RentalOrder) => {
    setSelectedOrder(order);
    setIsDetailModalOpen(true);
  };

  const handlePrintClick = (order: RentalOrder) => {
    setSelectedOrder(order);
    // We could either open the modal and trigger print, or just trigger print if we had a global print state.
    // For now, let's open details and the user can click print there, or we can automate it.
    setIsDetailModalOpen(true);
    // Small delay to ensure modal is rendered if we wanted to auto-trigger
  };

  const handleReturnSuccess = (orderId: string) => {
    console.log("Order returned successfully:", orderId);
    // In a real app, we would update the state or refetch data
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Quản lý đơn thuê</h2>
          <p className="text-slate-500 text-sm">Theo dõi và xử lý các đơn đặt thuê trang phục.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2 bg-pink-600 text-white rounded-xl text-sm font-medium hover:bg-pink-700 shadow-sm shadow-pink-200 flex items-center gap-2 transition-all active:scale-95"
        >
          <Plus size={18} />
          Tạo đơn mới
        </button>
      </div>

      {/* ... rest of the table ... */}

      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[300px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Tìm kiếm theo mã đơn, tên khách, SĐT..." 
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 px-3 py-2 bg-slate-50 rounded-xl text-slate-600 text-sm font-medium cursor-pointer hover:bg-slate-100 transition-colors">
            <Filter size={16} />
            <span>Bộ lọc</span>
          </div>
          <select className="bg-slate-50 border-none rounded-xl text-sm font-medium text-slate-600 focus:ring-2 focus:ring-pink-500">
            <option>Tất cả trạng thái</option>
            <option>Mới tạo</option>
            <option>Đang thuê</option>
            <option>Quá hạn</option>
            <option>Hoàn tất</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Mã đơn</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Khách hàng</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Thời gian thuê</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Tổng tiền</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Trạng thái</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Thanh toán</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {MOCK_ORDERS.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <span className="text-sm font-bold text-slate-900">{order.id}</span>
                    <div className="text-[10px] text-slate-400 mt-0.5">{order.type}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-900">{order.customerName}</span>
                      <span className="text-xs text-slate-500">{order.customerPhone}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-slate-600">Lấy: {order.pickupDate}</span>
                      <span className="text-xs font-medium text-slate-400">Trả: {order.returnDate}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-bold text-slate-900">{formatCurrency(order.grandTotal)}</span>
                    {order.overdueFee > 0 && (
                      <div className="text-[10px] text-rose-500 font-bold">+{formatCurrency(order.overdueFee)} phụ thu</div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "text-[10px] font-bold px-2 py-0.5 rounded-md",
                      order.paymentStatus === 'Đã cọc' ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600"
                    )}>
                      {order.paymentStatus}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {(order.status === 'Đã giao đồ' || order.status === 'Quá hạn') && (
                        <button 
                          onClick={() => handleReturnClick(order)}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all" 
                          title="Trả đồ"
                        >
                          <RotateCcw size={16} />
                        </button>
                      )}
                      <button 
                        onClick={() => handlePrintClick(order)}
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all" 
                        title="In hóa đơn"
                      >
                        <Printer size={16} />
                      </button>
                      <button 
                        onClick={() => sendZaloBill(order)}
                        className="p-2 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all" 
                        title="Gửi Zalo"
                      >
                        <MessageSquare size={16} />
                      </button>
                      <button 
                        onClick={() => sendSMS(order, 'bill')}
                        className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all" 
                        title="Gửi SMS"
                      >
                        <Smartphone size={16} />
                      </button>
                      <button 
                        onClick={() => handleDetailClick(order)}
                        className="p-2 text-slate-400 hover:text-pink-600 hover:bg-pink-50 rounded-lg transition-all" 
                        title="Xem chi tiết"
                      >
                        <Eye size={16} />
                      </button>
                      <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all" title="Chỉnh sửa">
                        <Edit2 size={16} />
                      </button>
                      <button className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all" title="Hủy đơn">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="p-6 bg-slate-50/50 border-t border-slate-50 flex items-center justify-between">
          <p className="text-xs text-slate-500 font-medium">Hiển thị 2 trong số 120 đơn hàng</p>
          <div className="flex gap-2">
            <button className="px-3 py-1 bg-white border border-slate-200 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-50 disabled:opacity-50" disabled>Trước</button>
            <button className="px-3 py-1 bg-white border border-slate-200 text-slate-600 rounded-lg text-xs font-bold hover:bg-slate-50">Sau</button>
          </div>
        </div>
      </div>

      <RentalCreateModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />

      <RentalReturnModal 
        isOpen={isReturnModalOpen}
        onClose={() => setIsReturnModalOpen(false)}
        order={selectedOrder}
        onSuccess={handleReturnSuccess}
      />

      <RentalDetailModal 
        isOpen={isDetailModalOpen}
        onClose={() => setIsDetailModalOpen(false)}
        order={selectedOrder}
      />
    </div>
  );
};
