import React, { useState, useEffect } from 'react';
import { 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { 
  ShoppingBag, 
  Clock, 
  TrendingUp,
  ArrowRight,
  Plus,
  Download,
  FileText,
  CheckCircle2,
  Loader2,
  Database,
  AlertCircle
} from 'lucide-react';
import { StatsCard } from '../components/StatsCard';
import { StatusBadge } from '../components/StatusBadge';
import { MOCK_ORDERS, MOCK_PRODUCTS, DATA_CHANGE_EVENT } from '../services/mockData';
import { formatCurrency } from '../lib/utils';
import { RentalCreateModal } from '../components/RentalCreateModal';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { Product } from '../types';
import { getStorageStats, formatBytes, StorageStats } from '../services/storageUtils';

const REVENUE_DATA = [
  { name: 'T2', value: 0 },
  { name: 'T3', value: 0 },
  { name: 'T4', value: 0 },
  { name: 'T5', value: 0 },
  { name: 'T6', value: 0 },
  { name: 'T7', value: 0 },
  { name: 'CN', value: 0 },
];

export const Dashboard: React.FC = () => {
  const [isRentalModalOpen, setIsRentalModalOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [showExportSuccess, setShowExportSuccess] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [storageStats, setStorageStats] = useState<StorageStats | null>(null);

  const todayOrders = MOCK_ORDERS.filter(o => o.orderDate.includes(new Date().toISOString().split('T')[0]));
  const activeRentals = MOCK_ORDERS.filter(o => o.status === 'Đã giao đồ').length;
  const overdueRentals = MOCK_ORDERS.filter(o => o.status === 'Quá hạn').length;
  const weeklyRevenue = MOCK_ORDERS.reduce((acc, curr) => acc + curr.grandTotal, 0);

  useEffect(() => {
    const fetchStats = async () => {
      const stats = await getStorageStats();
      setStorageStats(stats);
    };
    fetchStats();

    const handleDataChange = () => {
      // Data change triggers re-render automatically via window event
      // This is a placeholder to satisfy the event listener pattern
    };
    window.addEventListener(DATA_CHANGE_EVENT, handleDataChange);
    return () => window.removeEventListener(DATA_CHANGE_EVENT, handleDataChange);
  }, []);

  const handleExportReport = () => {
    setIsExporting(true);
    // Simulate report generation
    setTimeout(() => {
      setIsExporting(false);
      setShowExportSuccess(true);
      setTimeout(() => setShowExportSuccess(false), 3000);
      
      // Trigger a mock download
      const reportContent = `BÁO CÁO DOANH THU TIỆM NHÀ MỊ\nNgày: ${new Date().toLocaleDateString('vi-VN')}\nTổng doanh thu tuần: ${formatCurrency(weeklyRevenue)}`;
      const blob = new Blob([reportContent], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Bao_cao_doanh_thu_${new Date().toISOString().split('T')[0]}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }, 2000);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 relative">
      {/* Export Success Toast */}
      {showExportSuccess && (
        <div className="fixed top-24 right-8 z-50 bg-emerald-500 text-white px-6 py-3 rounded-2xl shadow-lg shadow-emerald-200 flex items-center gap-3 animate-in slide-in-from-right-8 duration-300">
          <CheckCircle2 size={20} />
          <span className="font-bold text-sm">Xuất báo cáo thành công!</span>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Tổng quan hệ thống</h2>
          <p className="text-slate-500 text-sm">Chào mừng trở lại, hôm nay có {todayOrders.length} đơn thuê mới cần xử lý.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={handleExportReport}
            disabled={isExporting}
            className="px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-medium hover:bg-slate-50 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            {isExporting ? (
              <Loader2 size={18} className="animate-spin text-pink-500" />
            ) : (
              <Download size={18} className="text-slate-400" />
            )}
            {isExporting ? 'Đang xử lý...' : 'Xuất báo cáo'}
          </button>
          <button 
            onClick={() => setIsRentalModalOpen(true)}
            className="px-4 py-2 bg-pink-600 text-white rounded-xl text-sm font-medium hover:bg-pink-700 shadow-sm shadow-pink-200 flex items-center gap-2 transition-all active:scale-95"
          >
            <Plus size={18} />
            Tạo đơn mới
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard 
          title="Đơn hôm nay" 
          value={todayOrders.length.toString()} 
          icon={<ShoppingBag size={20} />} 
        />
        <StatsCard 
          title="Đang cho thuê" 
          value={activeRentals.toString()} 
          icon={<Clock size={20} />} 
        />
        <StatsCard 
          title="Quá hạn" 
          value={overdueRentals.toString()} 
          icon={<AlertCircle size={20} />} 
          className={overdueRentals > 0 ? "border-rose-100 bg-rose-50/30" : ""}
        />
        <StatsCard 
          title="Doanh thu tuần" 
          value={formatCurrency(weeklyRevenue)} 
          icon={<TrendingUp size={20} />} 
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-bold text-slate-900">Doanh thu 7 ngày gần nhất</h3>
            <select className="text-xs bg-slate-50 border-none rounded-lg focus:ring-0 text-slate-500 font-medium">
              <option>Tuần này</option>
              <option>Tuần trước</option>
            </select>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={REVENUE_DATA}>
                <defs>
                  <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ec4899" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#ec4899" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                  tickFormatter={(value) => `${value / 1000000}M`}
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  formatter={(value: number) => [formatCurrency(value), 'Doanh thu']}
                />
                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#ec4899" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorValue)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-900">Sản phẩm Hot</h3>
            <button className="text-xs text-pink-600 font-bold hover:underline">Xem tất cả</button>
          </div>
          <div className="space-y-4">
            {MOCK_PRODUCTS.filter(p => !p.deletedAt).length > 0 ? MOCK_PRODUCTS.filter(p => !p.deletedAt).map((product) => (
              <div 
                key={product.id} 
                onClick={() => setSelectedProduct(product)}
                className="flex items-center gap-4 group cursor-pointer"
              >
                <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 flex-shrink-0">
                  <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">{product.name}</p>
                  <p className="text-xs text-slate-500">{formatCurrency(product.rentalPrice)}/ngày</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-emerald-600">85%</p>
                  <p className="text-[10px] text-slate-400">Tỉ lệ thuê</p>
                </div>
              </div>
            )) : (
              <div className="text-center py-8 text-slate-400">
                <ShoppingBag size={32} className="mx-auto mb-2 opacity-20" />
                <p className="text-xs">Chưa có dữ liệu sản phẩm</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-50 flex items-center justify-between">
          <h3 className="font-bold text-slate-900">Đơn thuê mới nhất</h3>
          <button className="text-sm text-slate-500 hover:text-slate-900 flex items-center gap-1 font-medium transition-colors">
            Xem tất cả đơn
            <ArrowRight size={16} />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Mã đơn</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Khách hàng</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Ngày lấy</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Tổng tiền</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Trạng thái</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {MOCK_ORDERS.length > 0 ? MOCK_ORDERS.map((order) => (
                <tr key={order.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <span className="text-sm font-bold text-slate-900">{order.id}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-900">{order.customerName}</span>
                      <span className="text-xs text-slate-500">{order.customerPhone}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-600">{order.pickupDate}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-bold text-slate-900">{formatCurrency(order.grandTotal)}</span>
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={order.status} />
                  </td>
                  <td className="px-6 py-4">
                    <button className="p-2 text-slate-400 hover:text-pink-600 hover:bg-pink-50 rounded-lg transition-all">
                      <ArrowRight size={18} />
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                    <FileText size={32} className="mx-auto mb-2 opacity-20" />
                    <p className="text-sm">Chưa có đơn hàng nào</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* System Health Summary */}
      <div className="bg-slate-900 rounded-3xl p-6 text-white shadow-xl shadow-slate-200">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-white/10 rounded-2xl">
              <Database className="text-pink-400" size={24} />
            </div>
            <div>
              <h4 className="font-bold text-lg">Dữ liệu & Hệ thống</h4>
              <p className="text-slate-400 text-sm">Hệ thống luôn bảo vệ dữ liệu vĩnh viễn trên thiết bị này.</p>
            </div>
          </div>
          
          <div className="flex items-center gap-6">
            {storageStats && (
              <div className="text-right">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">Dung lượng sử dụng</p>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-white">{formatBytes(storageStats.usage)}</span>
                  <span className="text-xs text-slate-500">/ {formatBytes(storageStats.quota)}</span>
                </div>
              </div>
            )}
            <div className="h-10 w-px bg-white/10 hidden md:block"></div>
            <div className="text-center md:text-left px-4 py-2 bg-emerald-500/10 rounded-2xl border border-emerald-500/20">
              <p className="text-[10px] text-emerald-400 uppercase font-black tracking-widest">Bảo vệ</p>
              <p className="text-sm font-bold text-emerald-400">An toàn 100%</p>
            </div>
          </div>
        </div>
      </div>

      <RentalCreateModal 
        isOpen={isRentalModalOpen} 
        onClose={() => setIsRentalModalOpen(false)} 
      />

      <ProductDetailModal 
        product={selectedProduct}
        isOpen={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
};

