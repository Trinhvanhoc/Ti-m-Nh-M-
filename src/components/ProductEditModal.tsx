import React, { useState, useRef } from 'react';
import { 
  X, 
  Save, 
  Tag, 
  DollarSign, 
  Palette, 
  Maximize2, 
  CheckCircle2,
  Loader2,
  ChevronRight,
  Layers,
  Users,
  Upload,
  AlertCircle,
  Hash
} from 'lucide-react';
import { MOCK_CATEGORIES, updateProduct, getProductStock, updateProductStock } from '../services/mockData';
import { cn } from '../lib/utils';
import { Product } from '../types';

interface ProductEditModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const ProductEditModal: React.FC<ProductEditModalProps> = ({ 
  product,
  isOpen, 
  onClose,
  onSuccess 
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(product?.images[0] || null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [error, setError] = useState<string | null>(null);
  
  const productCategory = MOCK_CATEGORIES.find(c => c.id === product?.categoryId);
  
  const [formData, setFormData] = useState({
    id: product?.id || '',
    name: product?.name || '',
    group: productCategory?.group || 'Trang phục' as 'Trang phục' | 'Phụ kiện',
    categoryId: product?.categoryId || '',
    gender: product?.gender || 'Nữ',
    colors: product?.colors.join(', ') || '',
    sizes: product?.sizes.join(', ') || '',
    rentalPrice: product?.rentalPrice.toString() || '',
    salePrice: product?.salePrice?.toString() || '',
    deposit: product?.deposit.toString() || '',
    type: product?.type || 'Cả hai',
    description: product?.description || '',
    status: product?.status || 'Đang kinh doanh',
    totalStock: product ? getProductStock(product.id).toString() : '0'
  });

  if (!isOpen || !product) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setError("Kích thước ảnh quá lớn (tối đa 5MB). Vui lòng chọn ảnh khác.");
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 800;
          const MAX_HEIGHT = 800;
          let width = img.width;
          let height = img.height;

          if (width > height) {
            if (width > MAX_WIDTH) {
              height *= MAX_WIDTH / width;
              width = MAX_WIDTH;
            }
          } else {
            if (height > MAX_HEIGHT) {
              width *= MAX_HEIGHT / height;
              height = MAX_HEIGHT;
            }
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
          setPreviewImage(dataUrl);
          setError(null);
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    if (!isFormValid) return;

    setIsSaving(true);
    
    const updatedProduct: Product = {
      ...product,
      name: formData.name,
      categoryId: formData.categoryId,
      gender: formData.gender as Product['gender'],
      colors: formData.colors.split(',').map(c => c.trim()).filter(Boolean),
      sizes: formData.sizes.split(',').map(s => s.trim()).filter(Boolean),
      rentalPrice: parseInt(formData.rentalPrice),
      salePrice: parseInt(formData.salePrice) || undefined,
      deposit: parseInt(formData.deposit) || 0,
      type: formData.type as Product['type'],
      description: formData.description,
      images: previewImage ? [previewImage] : product.images,
      status: formData.status as Product['status']
    };

    await updateProduct(updatedProduct);
    
    // Sync manual stock adjustment
    const manualStock = parseInt(formData.totalStock);
    if (!isNaN(manualStock)) {
      await updateProductStock(updatedProduct.id, manualStock);
    }
    
    setIsSaving(false);
    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      onSuccess?.();
      onClose();
    }, 600);
  };

  const isFormValid = formData.name && formData.categoryId && formData.rentalPrice;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        {/* Success Notification */}
        {showSuccess && (
          <div className="absolute top-6 right-6 z-[120] bg-emerald-500 text-white px-6 py-3 rounded-2xl shadow-lg shadow-emerald-200 flex items-center gap-3 animate-in slide-in-from-right-8 duration-300">
            <CheckCircle2 size={20} />
            <span className="font-bold text-sm">Cập nhật thành công!</span>
          </div>
        )}

        {error && (
          <div className="mx-8 mt-6 p-4 bg-rose-50 text-rose-600 rounded-2xl flex items-center gap-3 border border-rose-100 animate-in slide-in-from-top-4 duration-300">
            <AlertCircle size={20} className="shrink-0" />
            <p className="text-xs font-bold leading-tight">{error}</p>
          </div>
        )}

        {/* Header */}
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <Save size={24} />
            </div>
            <div>
              <h3 className="font-bold text-lg">Chỉnh sửa mẫu: {product.id}</h3>
              <p className="text-xs text-slate-400">Cập nhật thông tin mẫu thiết kế</p>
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
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nhóm hàng</label>
                <div className="flex p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => {
                      const firstCat = MOCK_CATEGORIES.find(c => c.group === 'Trang phục');
                      setFormData({...formData, group: 'Trang phục', categoryId: firstCat?.id || ''});
                    }}
                    className={cn(
                      "flex-1 py-2 text-xs font-bold rounded-lg transition-all",
                      formData.group === 'Trang phục' ? "bg-white text-pink-600 shadow-sm" : "text-slate-500"
                    )}
                  >
                    Trang phục
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const firstCat = MOCK_CATEGORIES.find(c => c.group === 'Phụ kiện');
                      setFormData({...formData, group: 'Phụ kiện', categoryId: firstCat?.id || ''});
                    }}
                    className={cn(
                      "flex-1 py-2 text-xs font-bold rounded-lg transition-all",
                      formData.group === 'Phụ kiện' ? "bg-white text-pink-600 shadow-sm" : "text-slate-500"
                    )}
                  >
                    Phụ kiện
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Danh mục</label>
                <div className="relative">
                  <Layers className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <select 
                    value={formData.categoryId}
                    onChange={(e) => setFormData({...formData, categoryId: e.target.value})}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all appearance-none"
                  >
                    {MOCK_CATEGORIES.filter(cat => cat.group === formData.group).map(cat => (
                      <option key={cat.id} value={cat.id}>{cat.name} {cat.subCategory ? `- ${cat.subCategory}` : ''}</option>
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
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Trạng thái kinh doanh</label>
                <div className="relative">
                  <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <select 
                    value={formData.status}
                    onChange={(e) => setFormData({...formData, status: e.target.value})}
                    className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all appearance-none"
                  >
                    <option value="Đang kinh doanh">Đang kinh doanh</option>
                    <option value="Ngừng kinh doanh">Ngừng kinh doanh</option>
                    <option value="Thanh lý">Thanh lý</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Attributes & Image */}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Màu sắc</label>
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
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Size</label>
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
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Tổng số lượng (Kho)</label>
                <div className="relative">
                  <Hash className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="number" 
                    value={formData.totalStock}
                    onChange={(e) => setFormData({...formData, totalStock: e.target.value})}
                    placeholder="Số lượng trong kho..."
                    className="w-full pl-10 pr-4 py-3 bg-white border-2 border-slate-100 rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-pink-500 transition-all"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-50 group-hover:opacity-100 transition-opacity">
                    <AlertCircle size={14} className="text-slate-400" />
                    <span className="text-[8px] font-bold uppercase text-slate-400">Tự động đồng bộ</span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 font-medium">Thay đổi này sẽ tự động cập nhật vào Kho hàng.</p>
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
                    "w-full aspect-video bg-slate-50 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center gap-2 text-slate-400 hover:bg-slate-100 transition-all cursor-pointer overflow-hidden relative group",
                    previewImage && "border-pink-300 bg-pink-50/10"
                  )}
                >
                  {previewImage ? (
                    <>
                      <img src={previewImage} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Upload size={24} className="text-white" />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="p-2 bg-white rounded-full shadow-sm">
                        <Upload size={20} className="text-pink-500" />
                      </div>
                      <span className="text-[10px] font-bold">Thay đổi ảnh</span>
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
              Thiết lập giá & Tài chính
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Giá thuê / ngày</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={formData.rentalPrice}
                    onChange={(e) => setFormData({...formData, rentalPrice: e.target.value})}
                    className="w-full pl-4 pr-8 py-3 bg-white border-none rounded-xl text-sm font-bold text-pink-600 focus:ring-2 focus:ring-pink-500 transition-all"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">đ</span>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Giá bán</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={formData.salePrice}
                    onChange={(e) => setFormData({...formData, salePrice: e.target.value})}
                    className="w-full pl-4 pr-8 py-3 bg-white border-none rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-pink-500 transition-all"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">đ</span>
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase">Tiền cọc</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={formData.deposit}
                    onChange={(e) => setFormData({...formData, deposit: e.target.value})}
                    className="w-full pl-4 pr-8 py-3 bg-white border-none rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-pink-500 transition-all"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">đ</span>
                </div>
              </div>
            </div>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Mô tả chi tiết</label>
            <textarea 
              value={formData.description}
              onChange={(e) => setFormData({...formData, description: e.target.value})}
              rows={3}
              placeholder="Nhập thông tin mô tả sản phẩm..."
              className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all resize-none"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 shrink-0 flex items-center gap-4">
          <button 
            onClick={onClose}
            className="flex-1 py-4 bg-white border border-slate-200 text-slate-700 rounded-2xl font-bold hover:bg-slate-50 transition-all"
          >
            Hủy bỏ
          </button>
          <button 
            onClick={handleSave}
            disabled={isSaving || !isFormValid}
            className="flex-[2] py-4 bg-pink-600 text-white rounded-2xl font-bold shadow-lg shadow-pink-200 hover:bg-pink-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Đang cập nhật...
              </>
            ) : (
              <>
                Lưu thay đổi
                <ChevronRight size={18} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
