import React, { useState, useRef } from 'react';
import { 
  X, 
  Plus, 
  Tag, 
  DollarSign, 
  Palette, 
  Maximize2, 
  Image as ImageIcon,
  CheckCircle2,
  Loader2,
  ChevronRight,
  Layers,
  Users,
  Search,
  Upload
} from 'lucide-react';
import { MOCK_CATEGORIES } from '../services/mockData';
import { cn } from '../lib/utils';

interface ProductCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const ProductCreateModal: React.FC<ProductCreateModalProps> = ({ 
  isOpen, 
  onClose,
  onSuccess 
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [formData, setFormData] = useState({
    id: '',
    name: '',
    categoryId: MOCK_CATEGORIES[0]?.id || '',
    gender: 'Nữ',
    colors: '',
    sizes: '',
    rentalPrice: '',
    salePrice: '',
    deposit: '',
    type: 'Cả hai',
    description: ''
  });

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSearchByCode = () => {
    // Logic to search product by code and potentially fetch image/info
    console.log("Searching for product code:", formData.id);
    // For demo, we could mock finding a product
    if (formData.id === 'SP001') {
      setFormData(prev => ({
        ...prev,
        name: 'Áo dài cách tân Cổ Ngọc',
        rentalPrice: '150000',
        deposit: '200000'
      }));
      setPreviewImage('https://picsum.photos/seed/aodai/400/600');
    }
  };

  const handleSave = () => {
    setIsSaving(true);
    // Simulate API call
    setTimeout(() => {
      setIsSaving(false);
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        onSuccess?.();
        onClose();
        setFormData({
          id: '',
          name: '',
          categoryId: MOCK_CATEGORIES[0]?.id || '',
          gender: 'Nữ',
          colors: '',
          sizes: '',
          rentalPrice: '',
          salePrice: '',
          deposit: '',
          type: 'Cả hai',
          description: ''
        });
        setPreviewImage(null);
      }, 1500);
    }, 1000);
  };

  const isFormValid = formData.name && formData.categoryId && formData.rentalPrice;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        {/* Success Notification */}
        {showSuccess && (
          <div className="absolute top-6 right-6 z-[110] bg-emerald-500 text-white px-6 py-3 rounded-2xl shadow-lg shadow-emerald-200 flex items-center gap-3 animate-in slide-in-from-right-8 duration-300">
            <CheckCircle2 size={20} />
            <span className="font-bold text-sm">Thêm mẫu mới thành công!</span>
          </div>
        )}

        {/* Header */}
        <div className="p-6 bg-pink-600 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <Plus size={24} />
            </div>
            <div>
              <h3 className="font-bold text-lg">Thêm mẫu sản phẩm mới</h3>
              <p className="text-xs text-pink-100">Nhập thông tin mẫu thiết kế vào hệ thống</p>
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
        <div className="p-8 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Basic Info */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Mã sản phẩm (Tìm nhanh)</label>
                <div className="relative flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      type="text" 
                      value={formData.id}
                      onChange={(e) => setFormData({...formData, id: e.target.value})}
                      placeholder="VD: SP001"
                      className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
                    />
                  </div>
                  <button 
                    onClick={handleSearchByCode}
                    className="p-3 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-all"
                    title="Tìm nhanh theo mã"
                  >
                    <Search size={18} />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tên sản phẩm</label>
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="text" 
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    placeholder="Ví dụ: Áo dài Tứ Thân"
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Loại sản phẩm</label>
                <div className="relative">
                  <Layers className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <select 
                    value={formData.categoryId}
                    onChange={(e) => setFormData({...formData, categoryId: e.target.value})}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all appearance-none"
                  >
                    {MOCK_CATEGORIES.map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name} - {cat.subCategory}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Đối tượng</label>
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <select 
                    value={formData.gender}
                    onChange={(e) => setFormData({...formData, gender: e.target.value})}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all appearance-none"
                  >
                    <option value="Nữ">Nữ</option>
                    <option value="Nam">Nam</option>
                    <option value="Unisex">Unisex</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Hình thức kinh doanh</label>
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <select 
                    value={formData.type}
                    onChange={(e) => setFormData({...formData, type: e.target.value})}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all appearance-none"
                  >
                    <option value="Thuê lẻ">Thuê lẻ</option>
                    <option value="Thuê combo">Thuê combo</option>
                    <option value="Cả hai">Cả hai</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Attributes & Image */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Màu sắc (cách nhau bằng dấu phẩy)</label>
                <div className="relative">
                  <Palette className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="text" 
                    value={formData.colors}
                    onChange={(e) => setFormData({...formData, colors: e.target.value})}
                    placeholder="Hồng, Xanh, Trắng..."
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Size (cách nhau bằng dấu phẩy)</label>
                <div className="relative">
                  <Maximize2 className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="text" 
                    value={formData.sizes}
                    onChange={(e) => setFormData({...formData, sizes: e.target.value})}
                    placeholder="S, M, L, XL..."
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Hình ảnh mẫu</label>
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  className="hidden"
                  accept="image/*"
                />
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "w-full aspect-video bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center gap-2 text-slate-400 hover:bg-slate-100 transition-all cursor-pointer overflow-hidden",
                    previewImage && "border-pink-300 bg-pink-50/10"
                  )}
                >
                  {previewImage ? (
                    <img src={previewImage} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                  ) : (
                    <>
                      <div className="p-2 bg-white rounded-full shadow-sm">
                        <Upload size={20} className="text-pink-500" />
                      </div>
                      <span className="text-[10px] font-bold">Tải ảnh lên hoặc kéo thả</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Pricing */}
          <div className="p-6 bg-slate-50 rounded-2xl space-y-4">
            <h4 className="text-xs font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
              <DollarSign size={14} className="text-pink-600" />
              Thiết lập giá & Kinh doanh
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Giá thuê / ngày</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={formData.rentalPrice}
                    onChange={(e) => setFormData({...formData, rentalPrice: e.target.value})}
                    placeholder="0"
                    className="w-full pl-4 pr-8 py-3 bg-white border-none rounded-xl text-sm font-bold text-pink-600 focus:ring-2 focus:ring-pink-500 transition-all"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">đ</span>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Giá bán (nếu có)</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={formData.salePrice}
                    onChange={(e) => setFormData({...formData, salePrice: e.target.value})}
                    placeholder="0"
                    className="w-full pl-4 pr-8 py-3 bg-white border-none rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-pink-500 transition-all"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">đ</span>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Tiền cọc mặc định</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={formData.deposit}
                    onChange={(e) => setFormData({...formData, deposit: e.target.value})}
                    placeholder="0"
                    className="w-full pl-4 pr-8 py-3 bg-white border-none rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-pink-500 transition-all"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">đ</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 shrink-0">
          <button 
            onClick={handleSave}
            disabled={isSaving || !isFormValid}
            className="w-full py-4 bg-pink-600 text-white rounded-2xl font-bold shadow-lg shadow-pink-200 hover:bg-pink-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Đang lưu mẫu mới...
              </>
            ) : (
              <>
                Xác nhận thêm mẫu
                <ChevronRight size={18} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
