import React, { useState } from 'react';
import { 
  Search, 
  Plus, 
  User, 
  Phone, 
  Mail, 
  Calendar, 
  Edit2, 
  Trash2, 
  ChevronRight,
  Filter,
  CheckCircle2,
  Loader2,
  QrCode,
  MessageSquare,
  MessageCircle,
  History,
  X,
  RefreshCw,
  Download
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { MOCK_CUSTOMERS, MOCK_ORDERS, addCustomer, syncAllCustomersFromOrders } from '../services/mockData';
import { QRScanner } from '../components/QRScanner';
import { openZaloChat } from '../services/messagingService';
import { formatCurrency, cn } from '../lib/utils';
import { Customer } from '../types';

const CustomerDetailModal = ({ customer, onClose }: { customer: Customer, onClose: () => void }) => {
  const history = MOCK_ORDERS.filter(o => o.customerId === customer.id || o.customerPhone.replace(/[^0-9]/g, '') === customer.phone.replace(/[^0-9]/g, ''));
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-4xl max-h-[90vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center text-xl font-bold">
              {customer.name.split(' ').pop()?.charAt(0)}
            </div>
            <div>
              <h3 className="font-bold text-lg">{customer.name}</h3>
              <p className="text-xs text-slate-400">{customer.id} • Tham gia {customer.createdAt}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Liên hệ</p>
              <p className="text-sm font-bold text-slate-900">{customer.phone}</p>
              <p className="text-xs text-slate-500">{customer.email || 'Chưa cập nhật email'}</p>
            </div>
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Tổng đơn thuê</p>
              <p className="text-sm font-bold text-pink-600">{customer.totalRentals} đơn</p>
              <p className="text-xs text-slate-500 font-medium whitespace-nowrap overflow-hidden text-ellipsis">Thân thiết hạng Bạc</p>
            </div>
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Tổng chi tiêu</p>
              <p className="text-sm font-bold text-emerald-600">
                {formatCurrency(history.reduce((sum, o) => sum + (o.status !== 'Đã hủy' ? o.rentalTotal : 0), 0))}
              </p>
              <p className="text-xs text-slate-500 italic">Dựa trên tiền thuê thực tế</p>
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-bold text-slate-900 flex items-center gap-2">
              <History size={18} className="text-pink-500" />
              Lịch sử thuê đồ
            </h4>
            
            <div className="bg-white border border-slate-100 rounded-2xl overflow-hidden shadow-sm">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase">Đơn hàng</th>
                    <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase">Ngày thuê</th>
                    <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase text-center">Số lượng</th>
                    <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase text-right">Thành tiền</th>
                    <th className="px-4 py-3 text-[10px] font-bold text-slate-500 uppercase text-right">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-slate-400 italic text-sm">Chưa có lịch sử giao dịch</td>
                    </tr>
                  ) : (
                    history.sort((a,b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime()).map(order => (
                      <tr key={order.id} className="text-sm hover:bg-slate-50/50 transition-colors">
                        <td className="px-4 py-3">
                          <span className="font-bold text-slate-900">{order.id}</span>
                        </td>
                        <td className="px-4 py-3 text-slate-600 text-xs">{order.orderDate}</td>
                        <td className="px-4 py-3 text-center font-medium text-slate-600">{order.items?.length || 0}</td>
                        <td className="px-4 py-3 text-right font-bold text-slate-900">{formatCurrency(order.rentalTotal)}</td>
                        <td className="px-4 py-3 text-right">
                          <span className={cn(
                            "inline-block px-2 py-0.5 rounded-full text-[10px] font-bold",
                            order.status === 'Hoàn tất' ? "bg-emerald-100 text-emerald-700" :
                            order.status === 'Đã hủy' ? "bg-rose-100 text-rose-700" :
                            "bg-indigo-100 text-indigo-700"
                          )}>
                            {order.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const CustomerList: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'list' | 'export'>('list');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '', email: '' });
  const [showScanner, setShowScanner] = useState(false);

  const removeDiacritics = (str: string) => str.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const cleanPhone = (phone: string) => phone.replace(/[^0-9]/g, '');

  const filteredCustomers = MOCK_CUSTOMERS.filter(c => {
    const q = removeDiacritics(searchQuery);
    return removeDiacritics(c.name).includes(q) || 
           cleanPhone(c.phone).includes(cleanPhone(searchQuery)) ||
           removeDiacritics(c.id).includes(q);
  });

  const handleScanSuccess = (decodedText: string) => {
    setSearchQuery(decodedText);
    setShowScanner(false);
  };

  const handleAddCustomer = async () => {
    if (!newCustomer.name || !newCustomer.phone) return;
    
    setIsSaving(true);
    const customer: Customer = {
      id: `KH${Date.now().toString(36).toUpperCase().slice(-5)}`,
      name: newCustomer.name,
      phone: newCustomer.phone,
      email: newCustomer.email || undefined,
      totalRentals: 0,
      createdAt: new Date().toISOString().split('T')[0]
    };

    await addCustomer(customer);
    setIsSaving(false);
    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      setShowAddModal(false);
      setNewCustomer({ name: '', phone: '', email: '' });
    }, 1500);
  };

  const handleSyncData = async () => {
    setIsSyncing(true);
    const count = await syncAllCustomersFromOrders();
    setIsSyncing(false);
    alert(`Đã đồng bộ ${count} khách hàng từ đơn hàng.`);
  };

  const handleExportExcel = () => {
    interface ExportRow {
      'Họ và Tên': string;
      'Số điện thoại': string;
      'Mã đơn hàng': string;
      'Ngày thuê': string;
      'Ngày trả (Dự kiến)': string;
      'Ngày trả (Thực tế)': string;
      'Sản phẩm thuê': string;
      'Tổng tiền': number;
      'Trạng thái': string;
    }
    
    const rows: ExportRow[] = [];

    // Step 1: Create a data map for each customer and their associated orders
    filteredCustomers.forEach(c => {
      // Robust matching between customers and orders (by ID or Phone)
      const customerOrders = MOCK_ORDERS.filter(o => 
        o.customerId === c.id || 
        o.customerPhone.replace(/[^0-9]/g, '') === c.phone.replace(/[^0-9]/g, '')
      );
      
      if (customerOrders.length > 0) {
        // Sort orders by date descending
        customerOrders.sort((a,b) => new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime());
        
        customerOrders.forEach(o => {
          rows.push({
            'Họ và Tên': c.name,
            'Số điện thoại': c.phone,
            'Mã đơn hàng': o.id,
            'Ngày thuê': o.orderDate,
            'Ngày trả (Dự kiến)': o.returnDate,
            'Ngày trả (Thực tế)': o.actualReturnDate || 'Chưa trả',
            'Sản phẩm thuê': o.items?.map(item => `${item.name} (${item.color}/${item.size})`).join(', ') || 'Chưa rõ',
            'Tổng tiền': o.rentalTotal,
            'Trạng thái': o.status
          });
        });
      } else {
        // Add customers with no rental history for completeness
        rows.push({
          'Họ và Tên': c.name,
          'Số điện thoại': c.phone,
          'Mã đơn hàng': 'N/A',
          'Ngày thuê': 'Chưa có đơn',
          'Ngày trả (Dự kiến)': '',
          'Ngày trả (Thực tế)': '',
          'Sản phẩm thuê': '',
          'Tổng tiền': 0,
          'Trạng thái': 'Khách mới'
        });
      }
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Dữ liệu khách hàng");
    
    // Auto-size columns for readability
    const wscols = [
      { wch: 25 }, // Name
      { wch: 15 }, // Phone
      { wch: 15 }, // Order ID
      { wch: 15 }, // Rental Date
      { wch: 15 }, // Return Date
      { wch: 15 }, // Actual Return
      { wch: 45 }, // Products
      { wch: 15 }, // Total
      { wch: 15 }  // Status
    ];
    ws['!cols'] = wscols;

    XLSX.writeFile(wb, `Bao_cao_khach_hang_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {showScanner && (
        <QRScanner 
          onScanSuccess={handleScanSuccess} 
          onClose={() => setShowScanner(false)} 
          title="Tìm khách hàng bằng QR"
        />
      )}

      {selectedCustomer && (
        <CustomerDetailModal 
          customer={selectedCustomer} 
          onClose={() => setSelectedCustomer(null)} 
        />
      )}

      {/* Success Notification */}
      {showSuccess && (
        <div className="fixed top-6 right-6 z-[100] bg-emerald-500 text-white px-6 py-3 rounded-2xl shadow-lg shadow-emerald-200 flex items-center gap-3 animate-in slide-in-from-right-8 duration-300">
          <CheckCircle2 size={20} />
          <span className="font-bold text-sm">Thêm khách hàng thành công!</span>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Quản lý khách hàng</h2>
          <p className="text-slate-500 text-sm">Danh sách khách hàng đã từng thuê đồ tại tiệm.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={handleSyncData}
            disabled={isSyncing}
            className="px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl text-sm font-bold hover:bg-indigo-100 shadow-sm flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50 border border-indigo-100"
          >
            <RefreshCw size={18} className={cn(isSyncing && "animate-spin")} />
            Đồng bộ từ đơn hàng
          </button>
          <button 
            onClick={handleExportExcel}
            className="px-4 py-2 bg-emerald-50 text-emerald-600 rounded-xl text-sm font-bold hover:bg-emerald-100 shadow-sm flex items-center gap-2 transition-all active:scale-95 border border-emerald-100"
          >
            <Download size={18} />
            Xuất Excel
          </button>
          <button 
            onClick={() => setShowScanner(true)}
            className="px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 shadow-sm flex items-center gap-2 transition-all active:scale-95"
          >
            <QrCode size={18} />
            Quét mã QR
          </button>
          <button 
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-pink-600 text-white rounded-xl text-sm font-medium hover:bg-pink-700 shadow-sm shadow-pink-200 flex items-center gap-2 transition-all active:scale-95"
          >
            <Plus size={18} />
            Thêm khách hàng
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1 bg-slate-100/50 p-1 rounded-2xl w-fit">
        <button 
          onClick={() => setActiveTab('list')}
          className={cn(
            "px-6 py-2 rounded-xl text-sm font-bold transition-all",
            activeTab === 'list' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
          )}
        >
          Danh sách khách hàng
        </button>
        <button 
          onClick={() => setActiveTab('export')}
          className={cn(
            "px-6 py-2 rounded-xl text-sm font-bold transition-all",
            activeTab === 'export' ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
          )}
        >
          Xuất dữ liệu
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-xs text-slate-500 font-medium mb-1">Tổng khách hàng</p>
          <h3 className="text-2xl font-bold text-slate-900">{MOCK_CUSTOMERS.length}</h3>
          <div className="mt-2 flex items-center gap-1 text-[10px] text-emerald-600 font-bold">
            <span>Tham gia từ {MOCK_CUSTOMERS.reduce((min, c) => c.createdAt < min ? c.createdAt : min, '9999').split('-')[0]}</span>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-xs text-slate-500 font-medium mb-1">Khách hàng thân thiết</p>
          <h3 className="text-2xl font-bold text-pink-600">
            {MOCK_CUSTOMERS.filter(c => c.totalRentals >= 3).length}
          </h3>
          <div className="mt-2 flex items-center gap-1 text-[10px] text-slate-400 font-medium">
            <span>Thuê trên 3 lần</span>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-xs text-slate-500 font-medium mb-1">Đơn hàng hệ thống</p>
          <h3 className="text-2xl font-bold text-indigo-600">{MOCK_ORDERS.length}</h3>
          <div className="mt-2 flex items-center gap-1 text-[10px] text-indigo-500 font-medium">
            <span>Lịch sử giao dịch tích lũy</span>
          </div>
        </div>
      </div>

      {activeTab === 'list' ? (
        <>
          <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[300px] relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Tìm theo tên, số điện thoại..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
              />
            </div>
            <div className="flex items-center gap-2">
              <button className="flex items-center gap-1 px-3 py-2 bg-slate-50 rounded-xl text-slate-600 text-sm font-medium cursor-pointer hover:bg-slate-100 transition-colors">
                <Filter size={16} />
                <span>Bộ lọc</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Khách hàng</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Liên hệ</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Số đơn thuê</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Ngày tham gia</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredCustomers.map((customer) => (
                    <tr 
                      key={customer.id} 
                      onClick={() => setSelectedCustomer(customer)}
                      className="hover:bg-slate-50/50 transition-colors group cursor-pointer"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-pink-100 flex items-center justify-center text-pink-600 font-bold text-sm">
                            {customer.name.split(' ').pop()?.charAt(0)}
                          </div>
                          <div className="flex flex-col">
                            <span className="text-sm font-bold text-slate-900">{customer.name}</span>
                            <span className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">{customer.id}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 text-xs text-slate-600">
                            <Phone size={12} className="text-slate-400" />
                            {customer.phone}
                          </div>
                          {customer.email && (
                            <div className="flex items-center gap-2 text-xs text-slate-400">
                              <Mail size={12} />
                              {customer.email}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <div className="px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[10px] font-bold border border-indigo-100">
                            {customer.totalRentals} đơn
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Calendar size={14} className="text-slate-300" />
                          {customer.createdAt}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => openZaloChat(customer.phone)}
                            className="p-2 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-all" 
                            title="Zalo"
                          >
                            <MessageSquare size={16} />
                          </button>
                          <button 
                            onClick={() => window.location.href = `sms:${customer.phone}`}
                            className="p-2 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all" 
                            title="SMS"
                          >
                            <MessageCircle size={16} />
                          </button>
                          <button className="p-2 text-slate-400 hover:text-pink-600 hover:bg-pink-50 rounded-lg transition-all">
                            <Edit2 size={16} />
                          </button>
                          <button className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-8 flex flex-col items-center justify-center text-center space-y-6">
          <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500">
            <Download size={40} />
          </div>
          <div>
            <h3 className="text-xl font-bold text-slate-900">Xuất thông tin khách hàng</h3>
            <p className="text-slate-500 mt-2 max-w-md mx-auto">
              Hệ thống sẽ tổng hợp toàn bộ danh sách {filteredCustomers.length} khách hàng với đầy đủ thông tin: Họ tên, Số điện thoại, Email và Ngày tham gia.
            </p>
          </div>
          
          <div className="w-full max-w-lg bg-slate-50 p-6 rounded-2xl border border-slate-100 text-left">
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Xem trước dữ liệu</h4>
            <div className="space-y-3">
              {filteredCustomers.slice(0, 5).map(c => (
                <div key={c.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-slate-700">{c.name}</span>
                    <span className="text-[10px] text-slate-500">{c.phone}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 italic">Hàng {MOCK_CUSTOMERS.indexOf(c) + 1}</span>
                </div>
              ))}
              {filteredCustomers.length > 5 && (
                <p className="text-[10px] text-slate-400 text-center py-2">... và {filteredCustomers.length - 5} khách hàng khác</p>
              )}
            </div>
          </div>

          <button 
            onClick={handleExportExcel}
            className="px-10 py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 shadow-lg shadow-emerald-100 flex items-center gap-3 transition-all active:scale-95"
          >
            <Download size={20} />
            Tải về file Excel (.xlsx)
          </button>
        </div>
      )}

      {/* Add Customer Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 bg-pink-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <Plus size={24} />
                </div>
                <div>
                  <h3 className="font-bold">Thêm khách hàng mới</h3>
                  <p className="text-xs text-pink-100">Tạo thông tin khách hàng vào hệ thống</p>
                </div>
              </div>
              <button 
                onClick={() => setShowAddModal(false)}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Họ và Tên</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      type="text" 
                      value={newCustomer.name}
                      onChange={(e) => setNewCustomer({...newCustomer, name: e.target.value})}
                      placeholder="Nguyễn Văn A"
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Số điện thoại</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      type="text" 
                      value={newCustomer.phone}
                      onChange={(e) => setNewCustomer({...newCustomer, phone: e.target.value})}
                      placeholder="090..."
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Email (Tùy chọn)</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      type="email" 
                      value={newCustomer.email}
                      onChange={(e) => setNewCustomer({...newCustomer, email: e.target.value})}
                      placeholder="example@gmail.com"
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
                    />
                  </div>
                </div>
              </div>

              <button 
                onClick={handleAddCustomer}
                disabled={isSaving || !newCustomer.name || !newCustomer.phone}
                className="w-full py-4 bg-pink-600 text-white rounded-2xl font-bold shadow-lg shadow-pink-200 hover:bg-pink-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isSaving ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Đang lưu...
                  </>
                ) : (
                  <>
                    Xác nhận thêm
                    <ChevronRight size={18} />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
