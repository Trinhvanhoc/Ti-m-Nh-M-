import React, { useState } from 'react';
import { 
  X, 
  Tag, 
  DollarSign, 
  Package, 
  CheckCircle2,
  Loader2,
  ChevronRight,
  Sparkles,
  AlertCircle,
  Hash
} from 'lucide-react';
import { MOCK_CATEGORIES, addProductsBulk, addInventoryItemsBulk, checkProductExists } from '../services/mockData';
import { Product, InventoryItem } from '../types';

interface AccessoryBulkAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const AccessoryBulkAddModal: React.FC<AccessoryBulkAddModalProps> = ({ 
  isOpen, 
  onClose,
  onSuccess 
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    categoryId: MOCK_CATEGORIES.find(c => c.name.includes('Phụ kiện'))?.id || MOCK_CATEGORIES[0]?.id || '',
    rentalPrice: '50000',
    deposit: '100000',
    prefix: 'PK',
    startNum: '1',
    count: '5',
    baseName: 'Phụ kiện mới'
  });

  if (!isOpen) return null;

  const handleSave = async () => {
    setIsSaving(true);
    setError(null);

    const count = parseInt(formData.count) || 1;
    const start = parseInt(formData.startNum) || 1;
    const baseName = formData.baseName || 'Phụ kiện';
    const prefix = formData.prefix || 'PK';
    
    const duplicates: string[] = [];

    // Check for potential duplicates first
    for (let i = 0; i < count; i++) {
      const num = (start + i).toString().padStart(3, '0');
      const id = `${prefix}${num}`;
      if (checkProductExists(id)) {
        duplicates.push(id);
      }
    }

    if (duplicates.length > 0) {
      setError(`Các mã sau đã tồn tại: ${duplicates.join(', ')}. Vui lòng đổi mã bắt đầu hoặc tiền tố.`);
      setIsSaving(false);
      return;
    }

    const newProducts: Product[] = [];
    const newInventory: InventoryItem[] = [];

    for (let i = 0; i < count; i++) {
      const num = (start + i).toString().padStart(3, '0');
      const id = `${prefix}${num}`;
      const name = count > 1 ? `${baseName} ${num}` : baseName;

      const product: Product = {
        id,
        name,
        categoryId: formData.categoryId,
        gender: 'Unisex',
        colors: ['Phổ thông'],
        sizes: ['Free size'],
        rentalPrice: parseInt(formData.rentalPrice) || 0,
        deposit: parseInt(formData.deposit) || 0,
        type: 'Thuê lẻ',
        description: `Tự động tạo bởi tính năng nhập hàng loạt phụ kiện.`,
        images: ['https://picsum.photos/seed/accessory/400/600'],
        tags: ['Phụ kiện'],
        isHot: false,
        status: 'Đang kinh doanh'
      };

      newProducts.push(product);

      // Also create 1 inventory item for each new accessory model
      newInventory.push({
        id: `${product.id}-ITEM-1`,
        productId: product.id,
        color: 'Phổ thông',
        size: 'Free size',
        sku: `${product.id}-001`,
        status: 'Sẵn sàng',
        quality: 'Mới',
        rentalCount: 0
      });
    }

    // Bulk write
    await Promise.all([
      addProductsBulk(newProducts),
      addInventoryItemsBulk(newInventory)
    ]);

    setIsSaving(false);
    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      onSuccess?.();
      onClose();
    }, 600);
  };

  const accessoryCategories = MOCK_CATEGORIES.filter(cat => cat.name.toLowerCase().includes('phụ kiện'));

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col">
        {/* Success Notification */}
        {showSuccess && (
          <div className="absolute top-6 right-6 z-[110] bg-emerald-500 text-white px-6 py-3 rounded-2xl shadow-lg flex items-center gap-3 animate-in slide-in-from-right-8 duration-300">
            <CheckCircle2 size={20} />
            <span className="font-bold text-sm">Đã thêm {formData.count} phụ kiện thành công!</span>
          </div>
        )}

        {/* Header */}
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-pink-500 rounded-xl flex items-center justify-center shadow-lg shadow-pink-500/20">
              <Sparkles size={22} />
            </div>
            <div>
              <h3 className="font-bold text-lg">Thêm phụ kiện hàng loạt</h3>
              <p className="text-xs text-slate-400">Tự động tạo nhiều mã phụ kiện theo dãy số</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form Content */}
        <div className="p-8 space-y-6">
          {error && (
            <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-start gap-3 text-rose-600 text-sm animate-in shake duration-300">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <p className="font-medium">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5 col-span-2 md:col-span-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Danh mục chính</label>
              <select 
                value={formData.categoryId}
                onChange={(e) => setFormData({...formData, categoryId: e.target.value})}
                className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all appearance-none"
              >
                {accessoryCategories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.subCategory || cat.name}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5 col-span-2 md:col-span-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tên cơ bản</label>
              <div className="relative">
                <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="text" 
                  value={formData.baseName}
                  onChange={(e) => {
                    setFormData({...formData, baseName: e.target.value});
                    setError(null);
                  }}
                  placeholder="VD: Túi cói"
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all font-bold"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 p-4 bg-pink-50 rounded-2xl">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-pink-600 uppercase">Tiền tố mã</label>
              <div className="relative">
                <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-pink-300" size={16} />
                <input 
                  type="text" 
                  value={formData.prefix}
                  onChange={(e) => {
                    setFormData({...formData, prefix: e.target.value});
                    setError(null);
                  }}
                  placeholder="PK"
                  className="w-full pl-8 pr-3 py-2 bg-white border-none rounded-lg text-sm font-bold text-slate-900 focus:ring-2 focus:ring-pink-500"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-pink-600 uppercase">Số bắt đầu</label>
              <div className="relative">
                <Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-pink-300" size={16} />
                <input 
                  type="number" 
                  value={formData.startNum}
                  onChange={(e) => {
                    setFormData({...formData, startNum: e.target.value});
                    setError(null);
                  }}
                  className="w-full pl-8 pr-3 py-2 bg-white border-none rounded-lg text-sm font-bold text-slate-900 focus:ring-2 focus:ring-pink-500"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-pink-600 uppercase">Số lượng mã</label>
              <div className="relative">
                <Package className="absolute left-3 top-1/2 -translate-y-1/2 text-pink-300" size={16} />
                <input 
                  type="number" 
                  max="50"
                  value={formData.count}
                  onChange={(e) => setFormData({...formData, count: e.target.value})}
                  className="w-full pl-8 pr-3 py-2 bg-white border-none rounded-lg text-sm font-bold text-slate-900 focus:ring-2 focus:ring-pink-500"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Giá thuê chung</label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="number" 
                  value={formData.rentalPrice}
                  onChange={(e) => setFormData({...formData, rentalPrice: e.target.value})}
                  className="w-full pl-10 pr-8 py-3 bg-slate-50 border-none rounded-xl text-sm font-bold text-pink-600 focus:ring-2 focus:ring-pink-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">đ</span>
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase">Tiền cọc mặc định</label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="number" 
                  value={formData.deposit}
                  onChange={(e) => setFormData({...formData, deposit: e.target.value})}
                  className="w-full pl-10 pr-8 py-3 bg-slate-50 border-none rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-pink-500"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">đ</span>
              </div>
            </div>
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl text-[10px] text-slate-500 italic">
            * Hệ thống sẽ tạo tự động các mã từ <span className="font-bold text-pink-600">{formData.prefix}{formData.startNum.padStart(3, '0')}</span> đến <span className="font-bold text-pink-600">{formData.prefix}{(parseInt(formData.startNum) + parseInt(formData.count) - 1).toString().padStart(3, '0')}</span>.
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 flex items-center gap-4">
          <button 
            onClick={onClose}
            className="flex-1 py-4 bg-white border border-slate-200 text-slate-700 rounded-2xl font-bold hover:bg-slate-50 transition-all"
          >
            Hủy bỏ
          </button>
          <button 
            onClick={handleSave}
            disabled={isSaving || !formData.categoryId || !formData.count}
            className="flex-[2] py-4 bg-slate-900 text-white rounded-2xl font-bold shadow-lg shadow-slate-200 hover:bg-slate-800 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Đang tạo {formData.count} mã...
              </>
            ) : (
              <>
                Xác nhận tạo hàng loạt
                <ChevronRight size={18} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
