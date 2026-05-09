import React, { useState, useMemo, useEffect } from 'react';
import { Search, Filter, Plus, Eye, Edit2, Trash2, RotateCcw } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { MOCK_ORDERS, deleteOrder, updateOrder, completeOrderQuickly, DATA_CHANGE_EVENT } from '../services/mockData';
import { formatCurrency, cn } from '../lib/utils';
import { RentalCreateModal } from '../components/RentalCreateModal';
import { RentalReturnModal } from '../components/RentalReturnModal';
import { RentalOrder } from '../types';
import { RentalDetailModal } from '../components/RentalDetailModal';
import { Printer, MessageSquare, Smartphone, Loader2, AlertCircle, X, CheckCircle2 } from 'lucide-react';
import { sendZaloBill, sendSMS } from '../services/messagingService';

export const RentalList: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<RentalOrder | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isProcessing, setIsProcessing] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('Tất cả trạng thái');
  const [activeTab, setActiveTab] = useState<'chua_thanh_toan' | 'da_thanh_toan' | 'xac_nhan_tinh_trang' | 'lich_su_thue'>('chua_thanh_toan');
  
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const handleDataChange = () => setTick(prev => prev + 1);
    window.addEventListener(DATA_CHANGE_EVENT, handleDataChange);
    return () => window.removeEventListener(DATA_CHANGE_EVENT, handleDataChange);
  }, []);

  const rentalHistory = useMemo(() => {
    const historyMap = new Map<string, {
      name: string;
      phone: string;
      products: Set<string>;
      rentalCount: number;
      totalAmount: number;
    }>();

    MOCK_ORDERS.forEach(order => {
      if (order.status === 'Đã hủy') return;

      const key = order.customerPhone;
      const existing = historyMap.get(key);
      const productNames = order.items?.map(i => i.name) || [];

      if (existing) {
        existing.rentalCount += 1;
        existing.totalAmount += order.grandTotal;
        productNames.forEach(name => existing.products.add(name));
      } else {
        historyMap.set(key, {
          name: order.customerName,
          phone: order.customerPhone,
          products: new Set(productNames),
          rentalCount: 1,
          totalAmount: order.grandTotal
        });
      }
    });

    return Array.from(historyMap.values()).sort((a, b) => b.totalAmount - a.totalAmount);
  }, [tick]); // Depended on tick which changes on DATA_CHANGE_EVENT
  // For Editing
  const [editStatus, setEditStatus] = useState<RentalOrder['status']>('Mới tạo');
  const [editPickupDate, setEditPickupDate] = useState('');
  const [editReturnDate, setEditReturnDate] = useState('');

  const handleReturnClick = (order: RentalOrder) => {
    setSelectedOrder(order);
    setIsReturnModalOpen(true);
  };

  const handleDetailClick = (order: RentalOrder) => {
    setSelectedOrder(order);
    setIsDetailModalOpen(true);
  };

  const handleDeleteClick = (order: RentalOrder) => {
    setSelectedOrder(order);
    setIsDeleteModalOpen(true);
  };

  const handleEditClick = (order: RentalOrder) => {
    setSelectedOrder(order);
    setEditStatus(order.status);
    setEditPickupDate(order.pickupDate);
    setEditReturnDate(order.returnDate);
    setIsEditModalOpen(true);
  };

  const confirmDelete = async () => {
    if (!selectedOrder) return;
    setIsDeleting(true);
    await deleteOrder(selectedOrder.id);
    setIsDeleting(false);
    setIsDeleteModalOpen(false);
    setSelectedOrder(null);
  };

  const saveEdit = async () => {
    if (!selectedOrder) return;
    const updatedOrder: RentalOrder = {
      ...selectedOrder,
      status: editStatus,
      pickupDate: editPickupDate,
      returnDate: editReturnDate
    };
    await updateOrder(updatedOrder);
    setIsEditModalOpen(false);
    setSelectedOrder(null);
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

  const handleQuickReturnAndPay = async (orderId: string) => {
    setIsProcessing(orderId);
    try {
      await completeOrderQuickly(orderId);
    } catch {
      alert("Có lỗi xảy ra khi hoàn tất đơn hàng.");
    } finally {
      setIsProcessing(null);
    }
  };

  const removeDiacritics = (str: string) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

  const filteredOrders = MOCK_ORDERS.filter(order => {
    const query = removeDiacritics(searchQuery);
    const matchesSearch = removeDiacritics(order.customerName).includes(query) || 
                         order.customerPhone.includes(searchQuery) ||
                         order.id.toLowerCase().includes(query);
    
    // Status Filter (from dropdown)
    const matchesStatusFilter = statusFilter === 'Tất cả trạng thái' || order.status === statusFilter;
    if (!matchesStatusFilter) return false;

    if (activeTab === 'xac_nhan_tinh_trang') {
      return matchesSearch && order.status !== 'Hoàn tất' && order.status !== 'Đã hủy';
    }

    const isPaid = order.paymentStatus === 'Đã thanh toán đủ';
    const matchesTab = activeTab === 'da_thanh_toan' ? isPaid : !isPaid;
    
    return matchesSearch && matchesTab && order.status !== 'Đã hủy' && order.status !== 'Hoàn tất';
  });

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

      {/* Custom Tabs */}
      <div className="flex p-1 bg-slate-100 rounded-2xl w-fit">
        <button 
          onClick={() => setActiveTab('chua_thanh_toan')}
          className={cn(
            "px-6 py-2 rounded-xl text-sm font-bold transition-all",
            activeTab === 'chua_thanh_toan' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
          )}
        >
          Chưa thanh toán
        </button>
        <button 
          onClick={() => setActiveTab('da_thanh_toan')}
          className={cn(
            "px-6 py-2 rounded-xl text-sm font-bold transition-all",
            activeTab === 'da_thanh_toan' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
          )}
        >
          Đã thanh toán
        </button>
        <button 
          onClick={() => setActiveTab('xac_nhan_tinh_trang')}
          className={cn(
            "px-6 py-2 rounded-xl text-sm font-bold transition-all",
            activeTab === 'xac_nhan_tinh_trang' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
          )}
        >
          Xác nhận tình trạng
        </button>
        <button 
          onClick={() => setActiveTab('lich_su_thue')}
          className={cn(
            "px-6 py-2 rounded-xl text-sm font-bold transition-all",
            activeTab === 'lich_su_thue' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
          )}
        >
          Lịch sử thuê đồ
        </button>
      </div>

      {/* ... rest of the table ... */}

      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[300px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Tìm kiếm theo mã đơn, tên khách, SĐT..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 px-3 py-2 bg-slate-50 rounded-xl text-slate-600 text-sm font-medium cursor-pointer hover:bg-slate-100 transition-colors">
            <Filter size={16} />
            <span>Bộ lọc</span>
          </div>
          <select 
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-slate-50 border-none rounded-xl text-sm font-medium text-slate-600 focus:ring-2 focus:ring-pink-500"
          >
            <option value="Tất cả trạng thái">Tất cả trạng thái</option>
            <option value="Mới tạo">Mới tạo</option>
            <option value="Đã giao đồ">Đã giao đồ</option>
            <option value="Quá hạn">Quá hạn</option>
            <option value="Hoàn tất">Hoàn tất</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          {activeTab === 'lich_su_thue' ? (
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Khách hàng</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Số điện thoại</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Sản phẩm đã thuê</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Số lần thuê</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Tổng tích lũy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {rentalHistory
                  .filter(item => {
                    const query = removeDiacritics(searchQuery);
                    return removeDiacritics(item.name).includes(query) || item.phone.includes(searchQuery);
                  })
                  .map((item, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-pink-100 text-pink-600 rounded-full flex items-center justify-center font-bold text-xs">
                          {item.name.charAt(0)}
                        </div>
                        <span className="text-sm font-bold text-slate-900">{item.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">{item.phone}</td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {Array.from(item.products).slice(0, 3).map((prod, pIdx) => (
                          <span key={pIdx} className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-medium">
                            {prod}
                          </span>
                        ))}
                        {item.products.size > 3 && (
                          <span className="text-[10px] text-slate-400 font-medium">+{item.products.size - 3} khác</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2.5 py-1 bg-blue-50 text-blue-600 rounded-lg text-xs font-bold">
                        {item.rentalCount} lần
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-bold text-pink-600">{formatCurrency(item.totalAmount)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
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
                {filteredOrders.map((order) => (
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
                    {activeTab === 'xac_nhan_tinh_trang' ? (
                      <select 
                        value={order.status}
                        onChange={(e) => updateOrder({ ...order, status: e.target.value as RentalOrder['status'] })}
                        className="text-xs font-bold bg-slate-50 border-none rounded-lg px-2 py-1 focus:ring-1 focus:ring-pink-500"
                      >
                        <option value="Mới tạo">Mới tạo</option>
                        <option value="Đã giao đồ">Đã giao đồ</option>
                        <option value="Quá hạn">Quá hạn</option>
                        <option value="Hoàn tất">Hoàn tất</option>
                        <option value="Đã hủy">Đã hủy</option>
                      </select>
                    ) : (
                      <StatusBadge status={order.status} />
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "text-[10px] font-bold px-2 py-0.5 rounded-md",
                      order.paymentStatus === 'Đã cọc' ? "bg-amber-50 text-amber-600" : 
                      order.paymentStatus === 'Chưa thanh toán' ? "bg-slate-50 text-slate-500" :
                      "bg-emerald-50 text-emerald-600"
                    )}>
                      {order.paymentStatus}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      {activeTab === 'xac_nhan_tinh_trang' && (
                        <button 
                          onClick={() => handleQuickReturnAndPay(order.id)}
                          disabled={isProcessing === order.id}
                          className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-[10px] font-bold hover:bg-emerald-700 transition-all flex items-center gap-1 shadow-sm shadow-emerald-100 disabled:opacity-50"
                          title="Click để Hoàn tất & Thanh toán đủ"
                        >
                          {isProcessing === order.id ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}
                          Xác nhận xong
                        </button>
                      )}
                      {activeTab !== 'xac_nhan_tinh_trang' && order.paymentStatus !== 'Đã thanh toán đủ' && (
                        <button 
                          onClick={() => handleQuickReturnAndPay(order.id)}
                          disabled={isProcessing === order.id}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all disabled:opacity-50" 
                          title="Trả đồ & Thanh toán nhanh"
                        >
                          {isProcessing === order.id ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
                        </button>
                      )}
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
                      <button 
                        onClick={() => handleEditClick(order)}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all" 
                        title="Chỉnh sửa nhanh"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button 
                        onClick={() => handleDeleteClick(order)}
                        className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all" 
                        title="Xóa/Hủy đơn"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          )}
        </div>
        <div className="p-6 bg-slate-50/50 border-t border-slate-50 flex items-center justify-between">
          <p className="text-xs text-slate-500 font-medium">
            Hiển thị {activeTab === 'lich_su_thue' ? rentalHistory.length : filteredOrders.length} kết quả
          </p>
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

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-sm rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 bg-rose-50 flex flex-col items-center text-center">
              <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center text-rose-600 mb-4">
                <AlertCircle size={32} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Xác nhận xóa đơn hàng?</h3>
              <p className="text-sm text-slate-500 mb-6 px-4">
                Bạn đang thực hiện xóa đơn <span className="font-bold text-slate-900">{selectedOrder.id}</span>. 
                Hành động này không thể hoàn tác và sẽ cập nhật lại trạng thái kho đồ.
              </p>
              
              <div className="flex gap-3 w-full">
                <button 
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all"
                >
                  Bỏ qua
                </button>
                <button 
                  onClick={confirmDelete}
                  disabled={isDeleting}
                  className="flex-1 py-3 bg-rose-600 text-white rounded-2xl font-bold hover:bg-rose-700 shadow-lg shadow-rose-200 transition-all flex items-center justify-center gap-2"
                >
                  {isDeleting ? <Loader2 size={18} className="animate-spin" /> : "Xác nhận xóa"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Order Status/Dates Modal */}
      {isEditModalOpen && selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <Edit2 size={24} />
                </div>
                <div>
                  <h3 className="font-bold">Chỉnh sửa đơn hàng</h3>
                  <p className="text-xs text-slate-400">{selectedOrder.id} • {selectedOrder.customerName}</p>
                </div>
              </div>
              <button 
                onClick={() => setIsEditModalOpen(false)}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Trạng thái đơn hàng</label>
                  <select 
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as RentalOrder['status'])}
                    className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm font-bold focus:ring-2 focus:outline-none focus:ring-pink-500"
                  >
                    <option value="Mới tạo">Mới tạo</option>
                    <option value="Đã giao đồ">Đã giao đồ</option>
                    <option value="Hoàn tất">Hoàn tất</option>
                    <option value="Quá hạn">Quá hạn</option>
                    <option value="Đã hủy">Đã hủy</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Ngày lấy</label>
                    <input 
                      type="date"
                      value={editPickupDate}
                      onChange={(e) => setEditPickupDate(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all font-medium"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Ngày trả</label>
                    <input 
                      type="date"
                      value={editReturnDate}
                      onChange={(e) => setEditReturnDate(e.target.value)}
                      className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all font-medium"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 p-4 rounded-2xl border border-amber-100 flex gap-3">
                <AlertCircle size={20} className="text-amber-500 shrink-0" />
                <p className="text-xs text-amber-700 leading-relaxed font-medium">
                  Lưu ý: Thay đổi trạng thái đơn hàng sẽ ảnh hưởng trực tiếp tới tình trạng <span className="font-bold">Sẵn sàng / Đang thuê</span> của trang phục trong kho.
                </p>
              </div>

              <button 
                onClick={saveEdit}
                className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold shadow-lg shadow-slate-200 hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
              >
                Cập nhật đơn hàng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
