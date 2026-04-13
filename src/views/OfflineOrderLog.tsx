import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  Plus, 
  Book, 
  Download, 
  Calendar, 
  User, 
  CreditCard,
  CheckCircle2,
  Clock,
  AlertCircle,
  MoreVertical,
  Printer,
  FileText
} from 'lucide-react';
import { MOCK_ORDERS } from '../services/mockData';
import { formatCurrency, cn } from '../lib/utils';
import { StatusBadge } from '../components/StatusBadge';
import { RentalCreateModal } from '../components/RentalCreateModal';

const DailyLogPrint: React.FC<{ orders: typeof MOCK_ORDERS, total: number }> = ({ orders, total }) => {
  return (
    <div className="hidden print:block p-8 bg-white text-black min-h-screen font-sans">
      <div className="text-center mb-8 border-b-2 border-slate-900 pb-6">
        <h1 className="text-3xl font-black uppercase tracking-tighter">TIỆM NHÀ MỊ</h1>
        <p className="text-sm font-bold text-slate-600 mt-1">SỔ THEO DÕI ĐƠN HÀNG OFFLINE - NGÀY {new Date().toLocaleDateString('vi-VN')}</p>
        <p className="text-xs text-slate-400 mt-1 italic">Địa chỉ: 123 Đường ABC, Quận XYZ, TP.HCM | Hotline: 090.xxx.xxxx</p>
      </div>

      <table className="w-full border-collapse border border-slate-300 text-sm">
        <thead>
          <tr className="bg-slate-100">
            <th className="border border-slate-300 px-4 py-2 text-left">Thời gian</th>
            <th className="border border-slate-300 px-4 py-2 text-left">Mã đơn</th>
            <th className="border border-slate-300 px-4 py-2 text-left">Khách hàng</th>
            <th className="border border-slate-300 px-4 py-2 text-left">Số điện thoại</th>
            <th className="border border-slate-300 px-4 py-2 text-right">Tổng tiền</th>
            <th className="border border-slate-300 px-4 py-2 text-center">Trạng thái</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td className="border border-slate-300 px-4 py-2">{order.orderDate.split(' ')[1]}</td>
              <td className="border border-slate-300 px-4 py-2 font-mono">{order.id}</td>
              <td className="border border-slate-300 px-4 py-2 font-bold">{order.customerName}</td>
              <td className="border border-slate-300 px-4 py-2">{order.customerPhone}</td>
              <td className="border border-slate-300 px-4 py-2 text-right font-bold">{formatCurrency(order.grandTotal)}</td>
              <td className="border border-slate-300 px-4 py-2 text-center text-xs">{order.status}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="bg-slate-50 font-black">
            <td colSpan={4} className="border border-slate-300 px-4 py-3 text-right uppercase tracking-wider">Tổng doanh thu trong ngày:</td>
            <td className="border border-slate-300 px-4 py-3 text-right text-pink-600">{formatCurrency(total)}</td>
            <td className="border border-slate-300 px-4 py-3"></td>
          </tr>
        </tfoot>
      </table>

      <div className="mt-12 grid grid-cols-2 gap-8 text-center">
        <div>
          <p className="font-bold mb-16">Người lập sổ</p>
          <p className="text-slate-400 italic">(Ký và ghi rõ họ tên)</p>
        </div>
        <div>
          <p className="font-bold mb-16">Chủ tiệm</p>
          <p className="text-slate-400 italic">(Ký và ghi rõ họ tên)</p>
        </div>
      </div>

      <div className="mt-20 text-center text-[10px] text-slate-400">
        <p>Trang 1/1 | In lúc: {new Date().toLocaleString('vi-VN')}</p>
        <p>Hệ thống quản lý Tiệm Nhà Mị - Powered by AI</p>
      </div>
    </div>
  );
};

export const OfflineOrderLog: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handlePrint = () => {
    window.print();
  };

  // Filter for offline orders (taking 'Lấy ngay' as offline for this mock)
  const offlineOrders = MOCK_ORDERS.filter(order => 
    order.type === 'Lấy ngay' && 
    (order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) || 
     order.id.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const totalRevenue = offlineOrders.reduce((acc, curr) => acc + curr.grandTotal, 0);

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="print:hidden space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-slate-200">
              <Book size={24} />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Sổ theo dõi đơn hàng Offline</h2>
              <p className="text-slate-500 text-sm">Ghi chép và quản lý các giao dịch trực tiếp tại tiệm.</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={handlePrint}
              className="px-4 py-2 bg-white border border-slate-200 text-slate-600 rounded-xl text-sm font-bold hover:bg-slate-50 shadow-sm flex items-center gap-2 transition-all active:scale-95"
            >
              <Printer size={18} />
              In sổ ngày
            </button>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-2 bg-pink-600 text-white rounded-xl text-sm font-medium hover:bg-pink-700 shadow-sm shadow-pink-200 flex items-center gap-2 transition-all active:scale-95"
            >
              <Plus size={18} />
              Ghi đơn offline mới
            </button>
          </div>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center">
                <CreditCard size={20} />
              </div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Doanh thu Offline</span>
            </div>
            <p className="text-3xl font-black text-slate-900">{formatCurrency(totalRevenue)}</p>
            <p className="text-xs text-emerald-600 font-bold mt-2 flex items-center gap-1">
              <CheckCircle2 size={14} />
              Tất cả đã thanh toán
            </p>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center">
                <FileText size={20} />
              </div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tổng số đơn</span>
            </div>
            <p className="text-3xl font-black text-slate-900">{offlineOrders.length} đơn</p>
            <p className="text-xs text-slate-400 font-medium mt-2">Tính từ đầu ngày hôm nay</p>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center">
                <Clock size={20} />
              </div>
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Đang xử lý trả</span>
            </div>
            <p className="text-3xl font-black text-slate-900">3 đơn</p>
            <p className="text-xs text-amber-600 font-bold mt-2 flex items-center gap-1">
              <AlertCircle size={14} />
              Cần kiểm tra đồ khi trả
            </p>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[300px] relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Tìm theo tên khách, mã đơn..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 px-3 py-2 bg-slate-50 rounded-xl text-slate-600 text-sm font-medium cursor-pointer hover:bg-slate-100 transition-colors">
              <Calendar size={16} />
              <span>Hôm nay</span>
            </div>
            <div className="flex items-center gap-1 px-3 py-2 bg-slate-50 rounded-xl text-slate-600 text-sm font-medium cursor-pointer hover:bg-slate-100 transition-colors">
              <Filter size={16} />
              <span>Lọc nâng cao</span>
            </div>
          </div>
        </div>

        {/* Log Table */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Thời gian</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Mã đơn</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Khách hàng</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Tổng tiền</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Trạng thái</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {offlineOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-900">{order.orderDate.split(' ')[1]}</span>
                        <span className="text-[10px] text-slate-400 font-medium">{order.orderDate.split(' ')[0]}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2 py-1 rounded-lg">{order.id}</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-pink-100 text-pink-600 rounded-full flex items-center justify-center text-xs font-bold">
                          {order.customerName.charAt(0)}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-slate-900">{order.customerName}</span>
                          <span className="text-xs text-slate-500">{order.customerPhone}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-black text-slate-900">{formatCurrency(order.grandTotal)}</span>
                      <div className="text-[10px] text-emerald-600 font-bold">Tiền mặt</div>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="p-2 text-slate-400 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-all">
                        <MoreVertical size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {offlineOrders.length === 0 && (
            <div className="p-20 flex flex-col items-center justify-center text-slate-400 gap-4">
              <div className="p-6 bg-slate-50 rounded-full">
                <Book size={48} />
              </div>
              <div className="text-center">
                <p className="text-lg font-bold text-slate-900">Chưa có đơn hàng offline nào</p>
                <p className="text-sm">Các đơn hàng lấy ngay sẽ được hiển thị tại đây.</p>
              </div>
            </div>
          )}
        </div>
      </div>

      <RentalCreateModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />

      <DailyLogPrint orders={offlineOrders} total={totalRevenue} />
    </div>
  );
};
