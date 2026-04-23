import React, { useState, useCallback } from 'react';
import { 
  X, 
  Search, 
  Calendar as CalendarIcon, 
  Clock, 
  User, 
  Plus, 
  CheckCircle2,
  ChevronRight,
  Package
} from 'lucide-react';
import { MOCK_PRODUCTS, addOrder } from '../services/mockData';
import { formatCurrency, cn } from '../lib/utils';
import { format, addDays } from 'date-fns';
import { Product, RentalOrder } from '../types';

const generateRandomId = () => {
  const randomArray = new Uint32Array(1);
  window.crypto.getRandomValues(randomArray);
  return 1000 + (randomArray[0] % 9000);
};

const generateUUID = () => {
  if (window.crypto.randomUUID) return window.crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
};

interface RentalCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialType?: 'Lấy ngay' | 'Đặt trước';
}

export const RentalCreateModal: React.FC<RentalCreateModalProps> = ({ isOpen, onClose, initialType = 'Lấy ngay' }) => {
  const [step, setStep] = useState(1);
  const [rentalType, setRentalType] = useState<'Lấy ngay' | 'Đặt trước'>(initialType);
  const [customer, setCustomer] = useState({ name: '', phone: '' });
  const [dates, setDates] = useState({
    pickup: format(new Date(), 'yyyy-MM-dd'),
    return: format(addDays(new Date(), 1), 'yyyy-MM-dd')
  });
  const [notes, setNotes] = useState('');
  const [selectedItems, setSelectedItems] = useState<(Product & { instanceId: string })[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  const addItem = useCallback((product: Product) => {
    const newItem = {
      ...product,
      instanceId: generateUUID(),
      color: product.colors[0],
      size: product.sizes[0]
    };
    setSelectedItems(prev => [...prev, newItem]);
  }, []);

  const removeItem = (instanceId: string) => {
    setSelectedItems(selectedItems.filter(item => item.instanceId !== instanceId));
  };

  const updateItem = (instanceId: string, field: string, value: string | number) => {
    setSelectedItems(selectedItems.map(item => 
      item.instanceId === instanceId ? { ...item, [field]: value } : item
    ));
  };

  if (!isOpen) return null;

  const filteredProducts = MOCK_PRODUCTS.filter(p => 
    !p.deletedAt && (
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      p.id.toLowerCase().includes(searchQuery.toLowerCase())
    )
  );

  const totalRental = selectedItems.reduce((sum, item) => sum + Number(item.rentalPrice || 0), 0);
  const totalDeposit = selectedItems.reduce((sum, item) => sum + Number(item.deposit || 0), 0);

  const handleComplete = () => {
    const randomId = generateRandomId();
    const customerRandomId = generateUUID();

    // Construct new order
    const newOrder: RentalOrder = {
      id: `DH${randomId}`,
      customerId: customerRandomId,
      customerName: customer.name,
      customerPhone: customer.phone,
      type: rentalType,
      orderDate: new Date().toISOString().split('T')[0],
      pickupDate: dates.pickup,
      returnDate: dates.return,
      rentalTotal: totalRental,
      depositTotal: totalDeposit,
      overdueFee: 0,
      damageFee: 0,
      grandTotal: totalRental + totalDeposit,
      status: rentalType === 'Lấy ngay' ? 'Đã giao đồ' : 'Đã xác nhận',
      paymentStatus: 'Chưa thanh toán',
      staffName: 'Nhà Mị',
      notes: notes,
      items: selectedItems.map(item => ({
        id: item.id,
        name: item.name,
        color: item.color,
        size: item.size,
        rentalPrice: item.rentalPrice,
        deposit: item.deposit,
        image: item.images[0]
      }))
    };

    addOrder(newOrder);

    // Simulate saving
    onClose();
    setStep(1);
    setSelectedItems([]);
    setCustomer({ name: '', phone: '' });
    setNotes('');
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden flex h-[85vh] animate-in zoom-in-95 duration-200">
        {/* Left Sidebar - Steps */}
        <div className="w-64 bg-slate-50 border-r border-slate-100 p-8 flex flex-col">
          <div className="mb-8">
            <h3 className="font-bold text-slate-900 text-lg">Tạo đơn thuê</h3>
            <p className="text-xs text-slate-500">Hoàn thành các bước để tạo đơn</p>
          </div>

          <div className="space-y-6 flex-1">
            {[
              { n: 1, label: 'Thông tin chung', desc: 'Khách hàng & Loại đơn' },
              { n: 2, label: 'Chọn trang phục', desc: 'Thêm đồ vào đơn' },
              { n: 3, label: 'Xác nhận', desc: 'Kiểm tra & Hoàn tất' }
            ].map((s) => (
              <div key={s.n} className="flex gap-4">
                <div className={cn(
                  "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors",
                  step === s.n ? "bg-pink-600 text-white" : step > s.n ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"
                )}>
                  {step > s.n ? <CheckCircle2 size={16} /> : s.n}
                </div>
                <div>
                  <p className={cn("text-sm font-bold", step === s.n ? "text-slate-900" : "text-slate-400")}>{s.label}</p>
                  <p className="text-[10px] text-slate-400">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="pt-6 border-t border-slate-200">
            <div className="bg-pink-50 p-4 rounded-2xl">
              <p className="text-[10px] text-pink-600 font-bold uppercase tracking-wider mb-2">Tạm tính</p>
              <div className="flex justify-between text-xs mb-1">
                <span className="text-slate-500">Tiền thuê:</span>
                <span className="font-bold text-slate-900">{formatCurrency(totalRental)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Tiền cọc:</span>
                <span className="font-bold text-slate-900">{formatCurrency(totalDeposit)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 flex flex-col bg-white">
          <header className="p-6 border-b border-slate-100 flex items-center justify-between">
            <h4 className="font-bold text-slate-900">
              {step === 1 && "Thông tin khách hàng & Thời gian"}
              {step === 2 && "Danh sách trang phục"}
              {step === 3 && "Xác nhận đơn hàng"}
            </h4>
            <button onClick={onClose} className="p-2 hover:bg-slate-50 rounded-full text-slate-400 transition-colors">
              <X size={20} />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto p-8">
            {step === 1 && (
              <div className="max-w-lg mx-auto space-y-8 animate-in slide-in-from-right-4 duration-300">
                <div className="space-y-4">
                  <h5 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <User size={18} className="text-pink-500" />
                    Thông tin khách hàng
                  </h5>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">Họ tên</label>
                      <input 
                        type="text" 
                        value={customer.name}
                        onChange={(e) => setCustomer({...customer, name: e.target.value})}
                        placeholder="Nguyễn Văn A"
                        className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">Số điện thoại</label>
                      <input 
                        type="text" 
                        value={customer.phone}
                        onChange={(e) => setCustomer({...customer, phone: e.target.value})}
                        placeholder="090..."
                        className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h5 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <Clock size={18} className="text-pink-500" />
                    Loại hình thuê
                  </h5>
                  <div className="grid grid-cols-2 gap-4">
                    <button 
                      onClick={() => setRentalType('Lấy ngay')}
                      className={cn(
                        "p-4 rounded-2xl border-2 transition-all text-left group",
                        rentalType === 'Lấy ngay' ? "border-pink-500 bg-pink-50" : "border-slate-100 hover:border-slate-200"
                      )}
                    >
                      <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center mb-3", rentalType === 'Lấy ngay' ? "bg-pink-500 text-white" : "bg-slate-100 text-slate-400 group-hover:bg-slate-200")}>
                        <CheckCircle2 size={18} />
                      </div>
                      <p className="font-bold text-sm text-slate-900">Thuê lấy ngay</p>
                      <p className="text-[10px] text-slate-500 mt-1">Khách lấy đồ và sử dụng ngay trong hôm nay.</p>
                    </button>
                    <button 
                      onClick={() => setRentalType('Đặt trước')}
                      className={cn(
                        "p-4 rounded-2xl border-2 transition-all text-left group",
                        rentalType === 'Đặt trước' ? "border-pink-500 bg-pink-50" : "border-slate-100 hover:border-slate-200"
                      )}
                    >
                      <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center mb-3", rentalType === 'Đặt trước' ? "bg-pink-500 text-white" : "bg-slate-100 text-slate-400 group-hover:bg-slate-200")}>
                        <CalendarIcon size={18} />
                      </div>
                      <p className="font-bold text-sm text-slate-900">Đặt lịch chờ lấy</p>
                      <p className="text-[10px] text-slate-500 mt-1">Đặt trước cho một ngày cụ thể trong tương lai.</p>
                    </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <h5 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <CalendarIcon size={18} className="text-pink-500" />
                    Thời gian thuê
                  </h5>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">Ngày lấy đồ</label>
                      <input 
                        type="date" 
                        value={dates.pickup}
                        disabled={rentalType === 'Lấy ngay'}
                        onChange={(e) => setDates({...dates, pickup: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all disabled:opacity-50"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase">Ngày hẹn trả</label>
                      <input 
                        type="date" 
                        value={dates.return}
                        onChange={(e) => setDates({...dates, return: e.target.value})}
                        className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="flex flex-col h-full gap-8 animate-in slide-in-from-right-4 duration-300">
                <div className="flex gap-8 flex-1 min-h-0">
                  {/* Product Selection */}
                  <div className="flex-1 flex flex-col gap-4">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                      <input 
                        type="text" 
                        placeholder="Tìm sản phẩm..." 
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
                      />
                    </div>
                    <div className="flex-1 overflow-y-auto pr-2 space-y-2">
                      {filteredProducts.map(product => (
                        <div key={product.id} className="p-3 bg-white border border-slate-100 rounded-2xl flex items-center gap-4 hover:border-pink-200 hover:bg-pink-50/30 transition-all group">
                          <img src={product.images[0]} className="w-12 h-16 object-cover rounded-lg" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">{product.name}</p>
                            <p className="text-xs text-slate-500">{formatCurrency(product.rentalPrice)}</p>
                          </div>
                          <button 
                            onClick={() => addItem(product)}
                            className="p-2 bg-slate-50 text-slate-400 rounded-xl group-hover:bg-pink-500 group-hover:text-white transition-all"
                          >
                            <Plus size={18} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Selected Items */}
                  <div className="w-80 flex flex-col gap-4">
                    <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Đã chọn ({selectedItems.length})</h5>
                    <div className="flex-1 overflow-y-auto pr-2 space-y-3">
                      {selectedItems.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-300 border-2 border-dashed border-slate-100 rounded-3xl">
                          <Package size={40} className="mb-2" />
                          <p className="text-xs font-medium">Chưa có sản phẩm</p>
                        </div>
                      ) : (
                        selectedItems.map(item => (
                          <div key={item.instanceId} className="p-3 bg-slate-50 rounded-2xl relative group">
                            <button 
                              onClick={() => removeItem(item.instanceId)}
                              className="absolute -top-2 -right-2 w-6 h-6 bg-white border border-slate-100 text-slate-400 hover:text-rose-500 rounded-full flex items-center justify-center shadow-sm opacity-0 group-hover:opacity-100 transition-all"
                            >
                              <X size={14} />
                            </button>
                            <div className="flex gap-3">
                              <img src={item.images[0]} className="w-10 h-14 object-cover rounded-lg" />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-bold text-slate-900 truncate">{item.name}</p>
                                <div className="flex gap-2 mt-1">
                                  <select className="text-[10px] bg-white border-none rounded px-1 py-0.5 focus:ring-0">
                                    {item.colors.map((c: string) => <option key={c}>{c}</option>)}
                                  </select>
                                  <select className="text-[10px] bg-white border-none rounded px-1 py-0.5 focus:ring-0">
                                    {item.sizes.map((s: string) => <option key={s}>{s}</option>)}
                                  </select>
                                </div>
                                <div className="grid grid-cols-2 gap-2 mt-2">
                                  <div className="space-y-0.5">
                                    <label className="text-[8px] font-bold text-slate-400 uppercase">Tiền thuê</label>
                                    <div className="relative">
                                      <input 
                                        type="number" 
                                        value={item.rentalPrice}
                                        onChange={(e) => updateItem(item.instanceId, 'rentalPrice', parseInt(e.target.value) || 0)}
                                        className="w-full pl-1.5 pr-4 py-1 bg-white border-none rounded text-[10px] font-bold text-pink-600 focus:ring-1 focus:ring-pink-500"
                                      />
                                      <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[8px] text-slate-400">đ</span>
                                    </div>
                                  </div>
                                  <div className="space-y-0.5">
                                    <label className="text-[8px] font-bold text-slate-400 uppercase">Tiền cọc</label>
                                    <div className="relative">
                                      <input 
                                        type="number" 
                                        value={item.deposit}
                                        onChange={(e) => updateItem(item.instanceId, 'deposit', parseInt(e.target.value) || 0)}
                                        className="w-full pl-1.5 pr-4 py-1 bg-white border-none rounded text-[10px] font-bold text-slate-900 focus:ring-1 focus:ring-pink-500"
                                      />
                                      <span className="absolute right-1 top-1/2 -translate-y-1/2 text-[8px] text-slate-400">đ</span>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="max-w-lg mx-auto space-y-8 animate-in slide-in-from-right-4 duration-300">
                <div className="bg-slate-50 p-6 rounded-3xl space-y-6">
                  <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Khách hàng</p>
                      <p className="font-bold text-slate-900">{customer.name || 'Chưa nhập tên'}</p>
                      <p className="text-xs text-slate-500">{customer.phone || 'Chưa nhập SĐT'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Loại đơn</p>
                      <span className={cn(
                        "inline-block px-2 py-1 rounded-lg text-[10px] font-bold",
                        rentalType === 'Lấy ngay' ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"
                      )}>
                        {rentalType}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Ngày lấy</p>
                      <p className="text-sm font-bold text-slate-900">{dates.pickup}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Ngày trả</p>
                      <p className="text-sm font-bold text-slate-900">{dates.return}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Sản phẩm ({selectedItems.length})</p>
                    <div className="space-y-2">
                      {selectedItems.map(item => (
                        <div key={item.instanceId} className="flex items-center justify-between text-xs">
                          <div className="flex flex-col">
                            <span className="text-slate-600 truncate mr-4">{item.name}</span>
                            <span className="text-[10px] text-slate-400">{item.color}, {item.size}</span>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <p className="text-[8px] text-slate-400 uppercase">Thuê</p>
                              <span className="font-bold text-slate-900">{formatCurrency(item.rentalPrice)}</span>
                            </div>
                            <div className="text-right">
                              <p className="text-[8px] text-slate-400 uppercase">Cọc</p>
                              <span className="font-bold text-slate-900">{formatCurrency(item.deposit)}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Ghi chú đơn hàng</label>
                    <textarea 
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Nhập ghi chú cho đơn hàng này..."
                      className="w-full px-4 py-3 bg-white border border-slate-100 rounded-xl text-xs focus:ring-2 focus:ring-pink-500 min-h-[80px]"
                    />
                  </div>

                  <div className="pt-4 border-t border-slate-200 space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Tổng tiền thuê:</span>
                      <span className="font-bold text-pink-600">{formatCurrency(totalRental)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Tổng tiền cọc:</span>
                      <span className="font-bold text-slate-900">{formatCurrency(totalDeposit)}</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-start gap-3">
                  <CheckCircle2 size={18} className="text-emerald-600 mt-0.5" />
                  <p className="text-[10px] text-emerald-700 font-medium leading-relaxed">
                    Vui lòng kiểm tra kỹ các thông tin trước khi xác nhận. Sau khi xác nhận, trạng thái kho của các sản phẩm sẽ được cập nhật tự động.
                  </p>
                </div>
              </div>
            )}
          </div>

          <footer className="p-6 border-t border-slate-100 flex items-center justify-between bg-slate-50/50">
            <button 
              onClick={() => step > 1 ? setStep(step - 1) : onClose()}
              className="px-6 py-2.5 text-slate-500 font-bold text-sm hover:text-slate-900 transition-colors"
            >
              {step === 1 ? "Hủy" : "Quay lại"}
            </button>
            <button 
              onClick={() => step < 3 ? setStep(step + 1) : handleComplete()}
              disabled={step === 2 && selectedItems.length === 0}
              className="px-8 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {step === 3 ? "Xác nhận & Hoàn tất" : "Tiếp tục"}
              <ChevronRight size={18} />
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
};
