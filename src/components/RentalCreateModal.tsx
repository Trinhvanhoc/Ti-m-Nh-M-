import React, { useState, useCallback, useMemo } from 'react';
import { 
  X, 
  Search, 
  Calendar as CalendarIcon, 
  Clock, 
  User, 
  Plus, 
  Minus,
  Trash2,
  CheckCircle2,
  ChevronRight,
  Package
} from 'lucide-react';
import { MOCK_PRODUCTS, addOrder, MOCK_INVENTORY, MOCK_CATEGORIES } from '../services/mockData';
import { formatCurrency, cn } from '../lib/utils';
import { format, addDays } from 'date-fns';
import { Product, RentalOrder, Transaction } from '../types';

const generateRandomId = () => {
  const dateStr = format(new Date(), 'ddMM');
  const randomStr = Math.random().toString(36).substring(2, 4).toUpperCase();
  const timeStr = Date.now().toString().slice(-4);
  return `${dateStr}-${randomStr}${timeStr}`;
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

const generateTransactionId = () => `TX${Date.now().toString().slice(-6)}`;

export const RentalCreateModal: React.FC<RentalCreateModalProps> = ({ isOpen, onClose, initialType = 'Lấy ngay' }) => {
  const [step, setStep] = useState(1);
  const [rentalType, setRentalType] = useState<'Lấy ngay' | 'Đặt trước'>(initialType);
  const [customer, setCustomer] = useState({ name: '', phone: '' });
  const [dates, setDates] = useState({
    pickup: format(new Date(), 'yyyy-MM-dd'),
    return: format(addDays(new Date(), 1), 'yyyy-MM-dd')
  });
  const [notes, setNotes] = useState('');
  const [selectedItems, setSelectedItems] = useState<(Product & { instanceId: string; color: string; size: string })[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('Tất cả');

  // Group selected items for easier management in the UI
  const groupedSelected = useMemo(() => {
    const groups: Record<string, { 
      product: Product & { instanceId: string; color: string; size: string }; 
      instances: (Product & { instanceId: string; color: string; size: string })[] 
    }> = {};

    selectedItems.forEach(item => {
      // Key includes all properties that define a "unique" group in the UI
      const key = `${item.id}-${item.color}-${item.size}-${item.rentalPrice}-${item.deposit}`;
      if (!groups[key]) {
        groups[key] = { product: item, instances: [] };
      }
      groups[key].instances.push(item);
    });

    return Object.values(groups);
  }, [selectedItems]);

  const addItem = useCallback((product: Product, overrides?: Partial<Product & { color: string; size: string }>) => {
    const newItem = {
      ...product,
      instanceId: generateUUID(),
      color: product.colors[0],
      size: product.sizes[0],
      ...overrides
    };
    setSelectedItems(prev => [...prev, newItem]);
  }, []);

  const removeLastOfGroup = (productId: string, color: string, size: string, price: number, deposit: number) => {
    const indexToRemove = [...selectedItems].reverse().findIndex(item => 
      item.id === productId && 
      item.color === color && 
      item.size === size && 
      item.rentalPrice === price && 
      item.deposit === deposit
    );

    if (indexToRemove !== -1) {
      const realIndex = selectedItems.length - 1 - indexToRemove;
      setSelectedItems(prev => prev.filter((_, i) => i !== realIndex));
    }
  };

  const updateItem = (instanceId: string, field: string, value: string | number) => {
    setSelectedItems(selectedItems.map(item => 
      item.instanceId === instanceId ? { ...item, [field]: value } : item
    ));
  };

  const [recordPayment, setRecordPayment] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<Transaction['method']>('Tiền mặt');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);

  if (!isOpen) return null;

  const filteredProducts = MOCK_PRODUCTS.filter(p => {
    if (p.deletedAt) return false;
    
    const category = MOCK_CATEGORIES.find(c => c.id === p.categoryId);
    const matchesCategory = activeCategory === 'Tất cả' || (category && category.name === activeCategory);
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         p.id.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesCategory && matchesSearch;
  });

  const categoriesList = Array.from(new Set(MOCK_CATEGORIES.map(c => c.name))).sort();

  const totalRental = selectedItems.reduce((sum, item) => sum + Number(item.rentalPrice || 0), 0);
  const totalDeposit = selectedItems.reduce((sum, item) => sum + Number(item.deposit || 0), 0);

  const handleComplete = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setCompleteError(null);

    try {
      const randomId = generateRandomId();
      const existingCustomer = await import('../services/mockData').then(m => 
        m.MOCK_CUSTOMERS.find(c => c.phone.replace(/[^0-9]/g, '') === customer.phone.replace(/[^0-9]/g, ''))
      );
      const customerIdToUse = existingCustomer ? existingCustomer.id : generateUUID();
      const orderId = `DH${randomId}`;

      const items = selectedItems.map(p => {
        // Find matching inventory item that is available
        const invItem = MOCK_INVENTORY.find(i => 
          i.productId === p.id && 
          i.color === p.color && 
          i.size === p.size && 
          (i.status === 'Sẵn sàng' || i.quantity > 0)
        );

        return {
          id: invItem ? invItem.id : p.id,
          productId: p.id,
          name: p.name,
          color: p.color,
          size: p.size,
          rentalPrice: p.rentalPrice,
          deposit: p.deposit,
          image: p.images[0]
        };
      });

      // Construct new order
      const newOrder: RentalOrder = {
        id: orderId,
        customerId: customerIdToUse,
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
        items: items
      };

      // If recording payment immediately
      if (recordPayment && rentalType === 'Lấy ngay') {
        const now = new Date();
        const tx: Transaction = {
          id: generateTransactionId(),
          orderId: orderId,
          type: 'Thu tiền thuê',
          amount: totalRental + totalDeposit,
          method: paymentMethod,
          category: 'Doanh thu thuê',
          description: `Thanh toán toán bộ đơn ${orderId} (Lấy ngay)`,
          date: now.toLocaleString('vi-VN'),
          status: 'Thành công'
        };
        
        await addOrder(newOrder);
        await import('../services/mockData').then(m => m.addTransaction(tx));
      } else {
        await addOrder(newOrder);
      }

      onClose();
      setStep(1);
      setSelectedItems([]);
      setCustomer({ name: '', phone: '' });
      setNotes('');
    } catch (err) {
      console.error("Order creation failed:", err);
      setCompleteError(err instanceof Error ? err.message : "Có lỗi xảy ra khi tạo đơn hàng.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-6xl rounded-3xl shadow-2xl overflow-hidden flex h-[85vh] animate-in zoom-in-95 duration-200">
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

                    {/* Category Tabs */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                      <button
                        onClick={() => setActiveCategory('Tất cả')}
                        className={cn(
                          "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all border",
                          activeCategory === 'Tất cả'
                            ? "bg-pink-600 text-white border-pink-600 shadow-md shadow-pink-100"
                            : "bg-white text-slate-500 border-slate-200 hover:border-pink-300 hover:text-pink-500"
                        )}
                      >
                        Tất cả
                      </button>
                      {categoriesList.map(cat => (
                        <button
                          key={cat}
                          onClick={() => setActiveCategory(cat)}
                          className={cn(
                            "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all border",
                            activeCategory === cat
                              ? "bg-pink-600 text-white border-pink-600 shadow-md shadow-pink-100"
                              : "bg-white text-slate-500 border-slate-200 hover:border-pink-300 hover:text-pink-500"
                          )}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>

                    <div className="flex-1 overflow-y-auto pr-2">
                      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 pb-4">
                        {filteredProducts.map(product => {
                          const countInOrder = selectedItems.filter(item => item.id === product.id).length;
                          return (
                            <div 
                              key={product.id} 
                              onClick={() => addItem(product)}
                              className={cn(
                                "relative bg-white border rounded-2xl overflow-hidden flex flex-col group cursor-pointer transition-all duration-200",
                                countInOrder > 0 ? "border-pink-500 ring-1 ring-pink-500/20" : "border-slate-100 hover:border-pink-200 hover:shadow-lg hover:shadow-pink-50"
                              )}
                            >
                              <div className="aspect-[3/4] overflow-hidden relative">
                                <img src={product.images[0]} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                                
                                {countInOrder > 0 && (
                                  <div className="absolute top-2 right-2 w-6 h-6 bg-pink-600 text-white rounded-full flex items-center justify-center text-[10px] font-black shadow-lg animate-in zoom-in duration-300">
                                    {countInOrder}
                                  </div>
                                )}
                              </div>
                              <div className="p-2.5">
                                <p className="text-[11px] font-bold text-slate-900 truncate leading-tight mb-1">{product.name}</p>
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-black text-pink-600 font-mono italic">
                                    {formatCurrency(product.rentalPrice)}
                                  </span>
                                  <div className="w-5 h-5 bg-pink-50 text-pink-600 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                    <Plus size={10} />
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Selected Items */}
                  <div className="w-[420px] flex flex-col gap-4 border-l border-slate-100 pl-6 h-full">
                    <div className="flex items-center justify-between">
                      <h5 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Đã chọn ({selectedItems.length})</h5>
                      {selectedItems.length > 0 && (
                        <button 
                          onClick={() => setSelectedItems([])}
                          className="text-[10px] font-black text-rose-500 hover:text-rose-600 transition-colors uppercase tracking-widest flex items-center gap-1 group"
                        >
                          <Trash2 size={12} className="group-hover:rotate-12 transition-transform" />
                          Xóa tất cả
                        </button>
                      )}
                    </div>
                    
                    <div className="flex-1 overflow-y-auto pr-2 space-y-2">
                      {selectedItems.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-300 border-2 border-dashed border-slate-100 rounded-3xl p-8 text-center">
                          <Package size={48} className="mb-4 opacity-20" />
                          <p className="text-sm font-bold text-slate-400">Giỏ hàng đang trống</p>
                          <p className="text-[10px] text-slate-400 mt-1 max-w-[150px]">Chọn các trang phục bên trái để thêm vào đơn hàng</p>
                        </div>
                      ) : (
                        groupedSelected.map((group) => {
                          const item = group.product;
                          const quantity = group.instances.length;
                          
                          return (
                            <div key={`${item.id}-${item.color}-${item.size}-${item.rentalPrice}-${item.deposit}`} className="bg-white border border-slate-100 rounded-xl p-2 hover:border-pink-200 transition-all group/item shadow-sm relative">
                              <div className="flex gap-3">
                                {/* Thumbnail */}
                                <div className="relative shrink-0">
                                  <img src={item.images[0]} className="w-10 h-14 object-cover rounded-lg shadow-sm" />
                                  <div className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-slate-900 text-white rounded-full flex items-center justify-center text-[9px] font-black border-2 border-white">
                                    {quantity}
                                  </div>
                                </div>

                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between mb-1">
                                    <p className="text-[11px] font-black text-slate-900 truncate leading-tight flex-1">{item.name}</p>
                                    <button 
                                      onClick={() => setSelectedItems(prev => prev.filter(i => 
                                        !(i.id === item.id && i.color === item.color && i.size === item.size && 
                                          i.rentalPrice === item.rentalPrice && i.deposit === item.deposit)
                                      ))}
                                      className="text-slate-300 hover:text-rose-500 ml-2"
                                    >
                                      <X size={12} />
                                    </button>
                                  </div>

                                  <div className="flex items-center gap-2 mb-1.5">
                                    <select 
                                      className="text-[9px] font-bold bg-slate-50 border-none rounded px-1.5 py-0.5 focus:ring-0"
                                      value={item.color}
                                      onChange={(e) => {
                                        group.instances.forEach(ins => updateItem(ins.instanceId, 'color', e.target.value));
                                      }}
                                    >
                                      {item.colors.map((c: string) => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                    <select 
                                      className="text-[9px] font-bold bg-slate-50 border-none rounded px-1.5 py-0.5 focus:ring-0"
                                      value={item.size}
                                      onChange={(e) => {
                                        group.instances.forEach(ins => updateItem(ins.instanceId, 'size', e.target.value));
                                      }}
                                    >
                                      {item.sizes.map((s: string) => <option key={s} value={s}>{s}</option>)}
                                    </select>

                                    <div className="flex items-center bg-slate-50 rounded px-1 py-0.5 ml-auto border border-slate-100">
                                      <button 
                                        onClick={() => removeLastOfGroup(item.id, item.color, item.size, item.rentalPrice, item.deposit)}
                                        className="p-0.5 hover:text-pink-600 text-slate-400"
                                      >
                                        <Minus size={10} />
                                      </button>
                                      <span className="w-5 text-[9px] font-black text-center">{quantity}</span>
                                      <button 
                                        onClick={() => addItem(item, { color: item.color, size: item.size, rentalPrice: item.rentalPrice, deposit: item.deposit })}
                                        className="p-0.5 hover:text-pink-600 text-slate-400"
                                      >
                                        <Plus size={10} />
                                      </button>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-3">
                                    <div className="flex-1 flex items-center gap-1.5 bg-pink-50/50 px-2 py-0.5 rounded border border-pink-100/50">
                                      <span className="text-[8px] font-bold text-pink-400 uppercase">Thuê:</span>
                                      <input 
                                        type="number" 
                                        value={item.rentalPrice}
                                        onChange={(e) => {
                                          const val = parseInt(e.target.value) || 0;
                                          group.instances.forEach(ins => updateItem(ins.instanceId, 'rentalPrice', val));
                                        }}
                                        className="w-full bg-transparent border-none p-0 text-[10px] font-black text-pink-600 focus:ring-0"
                                      />
                                    </div>
                                    <div className="flex-1 flex items-center gap-1.5 bg-slate-50 px-2 py-0.5 rounded border border-slate-100/50">
                                      <span className="text-[8px] font-bold text-slate-400 uppercase">Cọc:</span>
                                      <input 
                                        type="number" 
                                        value={item.deposit}
                                        onChange={(e) => {
                                          const val = parseInt(e.target.value) || 0;
                                          group.instances.forEach(ins => updateItem(ins.instanceId, 'deposit', val));
                                        }}
                                        className="w-full bg-transparent border-none p-0 text-[10px] font-black text-slate-700 focus:ring-0"
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })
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
                    <div className="space-y-3">
                      {groupedSelected.map((group) => {
                        const item = group.product;
                        const quantity = group.instances.length;
                        return (
                          <div key={`${item.id}-${item.color}-${item.size}-${item.rentalPrice}-${item.deposit}`} className="flex items-center justify-between text-xs bg-white p-2 rounded-xl border border-slate-100 shadow-sm">
                            <div className="flex items-center gap-3">
                              <div className="relative">
                                <img src={item.images[0]} className="w-8 h-10 object-cover rounded-lg" />
                                <div className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-slate-900 text-white rounded-full flex items-center justify-center text-[8px] font-black">
                                  {quantity}
                                </div>
                              </div>
                              <div className="flex flex-col">
                                <span className="text-slate-900 font-bold truncate max-w-[120px]">{item.name}</span>
                                <span className="text-[10px] text-slate-400">{item.color} • {item.size}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="text-right">
                                <p className="text-[8px] text-slate-400 uppercase">Thuê</p>
                                <span className="font-bold text-pink-600">{formatCurrency(item.rentalPrice * quantity)}</span>
                              </div>
                              <div className="text-right">
                                <p className="text-[8px] text-slate-400 uppercase">Cọc</p>
                                <span className="font-bold text-slate-900">{formatCurrency(item.deposit * quantity)}</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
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

                  <div className="pt-4 border-t border-slate-200 space-y-4">
                    {rentalType === 'Lấy ngay' && (
                      <div className="bg-indigo-50 p-4 rounded-2xl border border-indigo-100 space-y-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <input 
                              type="checkbox" 
                              id="recordPayment"
                              checked={recordPayment}
                              onChange={(e) => setRecordPayment(e.target.checked)}
                              className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                            />
                            <label htmlFor="recordPayment" className="text-xs font-bold text-indigo-900">Ghi nhận thanh toán ngay</label>
                          </div>
                          <span className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest">Khuyên dùng</span>
                        </div>
                        
                        {recordPayment && (
                          <div className="grid grid-cols-2 gap-3 animate-in fade-in slide-in-from-top-1">
                            <div className="space-y-1">
                              <label className="text-[8px] font-bold text-indigo-400 uppercase">Hình thức</label>
                              <select 
                                value={paymentMethod}
                                onChange={(e) => setPaymentMethod(e.target.value as Transaction['method'])}
                                className="w-full px-3 py-1.5 bg-white border-none rounded-xl text-[10px] font-bold focus:ring-1 focus:ring-indigo-500"
                              >
                                <option value="Tiền mặt">Tiền mặt</option>
                                <option value="Chuyển khoản">Chuyển khoản</option>
                                <option value="QR Ngân hàng">QR Bank</option>
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-[8px] font-bold text-indigo-400 uppercase">Số tiền</label>
                              <div className="px-3 py-1.5 bg-white rounded-xl text-[10px] font-bold text-indigo-600">
                                {formatCurrency(totalRental + totalDeposit)}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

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

                {completeError && (
                  <div className="p-4 bg-rose-50 rounded-2xl border border-rose-100 flex items-start gap-3 animate-in shake duration-300 shadow-sm shadow-rose-100">
                    <X size={18} className="text-rose-600 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-[10px] text-rose-700 font-bold leading-relaxed uppercase tracking-wider mb-1">
                        Lỗi hệ thống
                      </p>
                      <p className="text-[11px] text-rose-600 font-medium leading-relaxed">
                        {completeError}
                      </p>
                    </div>
                  </div>
                )}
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
              disabled={(step === 2 && selectedItems.length === 0) || isSubmitting}
              className="px-8 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting ? "Đang xử lý..." : step === 3 ? "Xác nhận & Hoàn tất" : "Tiếp tục"}
              {!isSubmitting && <ChevronRight size={18} />}
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
};
