import React, { useState } from 'react';
import { 
  X, 
  Plus, 
  Package, 
  Tag, 
  Hash, 
  Palette, 
  Maximize2, 
  ShieldCheck,
  CheckCircle2,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { MOCK_PRODUCTS } from '../services/mockData';
import { cn } from '../lib/utils';

interface InventoryCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (data: any) => void;
}

export const InventoryCreateModal: React.FC<InventoryCreateModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [step, setStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    productId: '',
    sku: '',
    color: '',
    size: '',
    quality: 'Mới',
    status: 'Sẵn sàng',
    location: '',
    notes: ''
  });

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setIsLoading(false);
    setStep(2); // Show success step
    if (onSuccess) onSuccess(formData);
  };

  const selectedProduct = MOCK_PRODUCTS.find(p => p.id === formData.productId);

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-pink-500 rounded-xl flex items-center justify-center shadow-lg shadow-pink-500/20">
              <Plus size={22} />
            </div>
            <div>
              <h3 className="font-bold text-lg">Nhập kho sản phẩm mới</h3>
              <p className="text-xs text-slate-400">Thêm đơn vị vật lý cụ thể vào kho hàng</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {step === 1 ? (
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Product Selection */}
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Package size={14} />
                Chọn mẫu sản phẩm
              </label>
              <select 
                required
                value={formData.productId}
                onChange={(e) => setFormData({ ...formData, productId: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-pink-500 transition-all font-medium"
              >
                <option value="">-- Chọn mẫu sản phẩm --</option>
                {MOCK_PRODUCTS.map(product => (
                  <option key={product.id} value={product.id}>{product.name} ({product.id})</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* SKU */}
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Hash size={14} />
                  Mã kho (SKU)
                </label>
                <input 
                  type="text"
                  required
                  placeholder="VD: ADCT-HONG-M-02"
                  value={formData.sku}
                  onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
                />
              </div>

              {/* Quality */}
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <ShieldCheck size={14} />
                  Chất lượng
                </label>
                <select 
                  value={formData.quality}
                  onChange={(e) => setFormData({ ...formData, quality: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-pink-500 transition-all font-medium"
                >
                  <option value="Mới">Mới (100%)</option>
                  <option value="Tốt">Tốt (90-95%)</option>
                  <option value="Trung bình">Trung bình (70-80%)</option>
                  <option value="Cũ">Cũ</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {/* Color */}
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Palette size={14} />
                  Màu sắc
                </label>
                <select 
                  required
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-pink-500 transition-all font-medium"
                >
                  <option value="">-- Chọn màu --</option>
                  {selectedProduct?.colors.map(color => (
                    <option key={color} value={color}>{color}</option>
                  ))}
                  {!selectedProduct && <option disabled>Vui lòng chọn mẫu trước</option>}
                </select>
              </div>

              {/* Size */}
              <div className="space-y-2">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                  <Maximize2 size={14} />
                  Kích thước (Size)
                </label>
                <select 
                  required
                  value={formData.size}
                  onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                  className="w-full px-4 py-3 bg-slate-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-pink-500 transition-all font-medium"
                >
                  <option value="">-- Chọn size --</option>
                  {selectedProduct?.sizes.map(size => (
                    <option key={size} value={size}>{size}</option>
                  ))}
                  {!selectedProduct && <option disabled>Vui lòng chọn mẫu trước</option>}
                </select>
              </div>
            </div>

            {/* Location */}
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Tag size={14} />
                Vị trí trong kho
              </label>
              <input 
                type="text"
                placeholder="VD: Kệ A - Tầng 2"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
              />
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                Ghi chú bổ sung
              </label>
              <textarea 
                placeholder="Thông tin thêm về sản phẩm này..."
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-pink-500 transition-all min-h-[100px] resize-none"
              />
            </div>

            {/* Footer */}
            <div className="pt-4 flex gap-3 shrink-0">
              <button 
                type="button"
                onClick={onClose}
                className="flex-1 px-6 py-3 bg-slate-100 text-slate-600 rounded-2xl text-sm font-bold hover:bg-slate-200 transition-all"
              >
                Hủy bỏ
              </button>
              <button 
                type="submit"
                disabled={isLoading}
                className="flex-[2] px-6 py-3 bg-pink-600 text-white rounded-2xl text-sm font-bold hover:bg-pink-700 shadow-lg shadow-pink-200 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {isLoading ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Đang lưu...
                  </>
                ) : (
                  <>
                    <Plus size={18} />
                    Nhập kho ngay
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="p-12 flex flex-col items-center justify-center text-center space-y-6 animate-in zoom-in-95 duration-300">
            <div className="w-20 h-20 bg-emerald-50 text-emerald-500 rounded-full flex items-center justify-center shadow-inner">
              <CheckCircle2 size={48} />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900 mb-2">Nhập kho thành công!</h3>
              <p className="text-slate-500 text-sm max-w-xs mx-auto">
                Sản phẩm <span className="font-bold text-slate-900">{formData.sku}</span> đã được thêm vào hệ thống quản lý kho.
              </p>
            </div>
            <div className="w-full pt-4">
              <button 
                onClick={onClose}
                className="w-full px-6 py-3 bg-slate-900 text-white rounded-2xl text-sm font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
              >
                Hoàn tất
              </button>
              <button 
                onClick={() => {
                  setStep(1);
                  setFormData({ ...formData, sku: '', location: '' });
                }}
                className="w-full mt-3 px-6 py-3 bg-white text-pink-600 border border-pink-100 rounded-2xl text-sm font-bold hover:bg-pink-50 transition-all"
              >
                Tiếp tục nhập kho mẫu này
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
