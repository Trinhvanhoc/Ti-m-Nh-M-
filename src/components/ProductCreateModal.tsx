import React, { useState, useRef } from 'react';
import { 
  X, 
  Plus, 
  Tag, 
  Palette, 
  Maximize2, 
  CheckCircle2,
  Loader2,
  ChevronRight,
  Layers,
  Users,
  Search,
  Upload,
  Package,
  AlertCircle,
  DollarSign
} from 'lucide-react';
import { MOCK_CATEGORIES, addProduct, addInventoryItemsBulk } from '../services/mockData';
import { cn } from '../lib/utils';
import { Product, InventoryItem } from '../types';

interface ProductCreateModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  initialCategoryId?: string;
}

export const ProductCreateModal: React.FC<ProductCreateModalProps> = ({ 
  isOpen, 
  onClose,
  onSuccess,
  initialCategoryId
}) => {
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [step, setStep] = useState<'info' | 'preview'>('info');
  const [generatedItems, setGeneratedItems] = useState<Partial<InventoryItem>[]>([]);
  
  const [activeTab, setActiveTab] = useState<'basic' | 'pricing'>('basic');
  
  const [formData, setFormData] = useState(() => ({
    id: '',
    name: '',
    group: 'Trang phục' as 'Trang phục' | 'Phụ kiện',
    categoryId: initialCategoryId || (MOCK_CATEGORIES.find(c => c.group === 'Trang phục')?.id) || '',
    gender: 'Nữ',
    colors: '',
    sizes: '',
    rentalPrice: '',
    salePrice: '',
    deposit: '',
    type: 'Cả hai',
    description: '',
    quantity: '1'
  }));

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Basic size check for immediate feedback (e.g. 5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError("Kích thước ảnh quá lớn (tối đa 5MB). Vui lòng chọn ảnh khác.");
        return;
      }

      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.onload = () => {
          // Resize logic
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

          // Convert to compressed JPEG
          const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
          setPreviewImage(dataUrl);
          setFormData(prev => ({ ...prev, image: dataUrl }));
        };
        img.src = reader.result as string;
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

  const toSafeId = (str: string) => {
    return str.normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9_-]/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '');
  };

  const handleNextStep = () => {
    if (!isFormValid) return;
    
    // Generate preview items
    const colors = formData.colors.split(',').map(c => c.trim()).filter(Boolean);
    const sizes = formData.sizes.split(',').map(s => s.trim()).filter(Boolean);
    const qty = parseInt(formData.quantity) || 1;
    
    const productColors = colors.length > 0 ? colors : ['Phổ thông'];
    const productSizes = sizes.length > 0 ? sizes : ['Free size'];
    
    const combinations: { color: string, size: string }[] = [];
    productColors.forEach(color => {
      productSizes.forEach(size => {
        combinations.push({ color, size });
      });
    });

    const qtyPerCombo = Math.floor(qty / combinations.length);
    const remaining = qty % combinations.length;

    const safeProdId = toSafeId(formData.id || 'SP');

    const items: Partial<InventoryItem>[] = combinations.map((combo, index) => ({
      id: Math.random().toString(36).substr(2, 9),
      color: combo.color,
      size: combo.size,
      sku: `${safeProdId}-${toSafeId(combo.color).substring(0, 3).toUpperCase()}-${toSafeId(combo.size).toUpperCase()}`,
      quantity: qtyPerCombo + (index < remaining ? 1 : 0),
      status: 'Sẵn sàng',
      quality: 'Mới'
    }));

    setGeneratedItems(items);
    setStep('preview');
  };

  const handleUpdateItemQty = (id: string, newQty: number) => {
    setGeneratedItems(prev => prev.map(item => 
      item.id === id ? { ...item, quantity: Math.max(0, newQty) } : item
    ));
  };

  const removeItem = (id: string) => {
    setGeneratedItems(prev => prev.filter(item => item.id !== id));
  };

  const handleSave = async () => {
    if (generatedItems.length === 0 && step === 'preview') {
      setError("Cần có ít nhất một mẫu sản phẩm để nhập kho.");
      return;
    }

    // Check if Name already exists
    const { MOCK_PRODUCTS } = await import('../services/mockData');
    if (MOCK_PRODUCTS.some(p => p.name.toLowerCase() === formData.name.toLowerCase() && !p.deletedAt)) {
      setError(`Sản phẩm với tên "${formData.name}" đã tồn tại. Vui lòng sử dụng tên khác hoặc chỉnh sửa sản phẩm cũ.`);
      setStep('info');
      return;
    }

    setError(null);
    setIsSaving(true);
    
    const productIdInput = toSafeId(formData.id);
    const productId = productIdInput || `SP${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
    const newProduct: Product = {
      id: productId,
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
      images: [previewImage || 'https://picsum.photos/seed/product/400/600'],
      tags: [],
      isHot: false,
      status: 'Đang kinh doanh'
    };

    const savedProduct = await addProduct(newProduct);
    const finalProductId = savedProduct?.id || newProduct.id;
    
    // Add inventory items from preview
    const inventoryItems: InventoryItem[] = generatedItems
      .filter(item => (item.quantity || 0) > 0)
      .map(item => {
        const safeColor = toSafeId(item.color || 'Pho-thong');
        const safeSize = toSafeId(item.size || 'Free-size');
        return {
          id: `${finalProductId}-SKU-${safeColor}-${safeSize}-${Math.random().toString(36).substr(2, 4)}`,
          productId: finalProductId,
          color: item.color || 'Phổ thông',
          size: item.size || 'Free size',
          sku: item.sku?.replace(new RegExp(`^${toSafeId(productId)}`, 'i'), finalProductId) || `${finalProductId}-GEN`,
          status: (item.status as InventoryItem['status']) || 'Sẵn sàng',
          quality: (item.quality as InventoryItem['quality']) || 'Mới',
          rentalCount: 0,
          quantity: item.quantity || 0
        };
      });

    if (inventoryItems.length > 0) {
      await addInventoryItemsBulk(inventoryItems);
    }
    
    setIsSaving(false);
    setShowSuccess(true);
    setTimeout(() => {
      setShowSuccess(false);
      onSuccess?.();
      onClose();
      // Reset
      setStep('info');
      setFormData({
        id: '',
        name: '',
        group: 'Trang phục',
        categoryId: MOCK_CATEGORIES.find(c => c.group === 'Trang phục')?.id || '',
        gender: 'Nữ',
        colors: '',
        sizes: '',
        rentalPrice: '',
        salePrice: '',
        deposit: '',
        type: 'Cả hai',
        description: '',
        quantity: '1'
      });
      setPreviewImage(null);
    }, 1500);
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
          {error && (
            <div className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex items-start gap-3 text-rose-600 text-sm animate-in shake duration-300">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <p className="font-medium">{error}</p>
            </div>
          )}

          {step === 'info' ? (
            <div className="space-y-6 animate-in fade-in duration-300">
              {/* Tab Switcher */}
              <div className="flex border-b border-slate-100 mb-6">
                <button 
                  onClick={() => setActiveTab('basic')}
                  className={cn(
                    "px-6 py-3 text-xs font-bold uppercase tracking-wider transition-all relative",
                    activeTab === 'basic' ? "text-pink-600" : "text-slate-400 hover:text-slate-600"
                  )}
                >
                  Thông tin cơ bản
                  {activeTab === 'basic' && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-pink-600 animate-in slide-in-from-left duration-300" />
                  )}
                </button>
                <button 
                  onClick={() => setActiveTab('pricing')}
                  className={cn(
                    "px-6 py-3 text-xs font-bold uppercase tracking-wider transition-all relative",
                    activeTab === 'pricing' ? "text-pink-600" : "text-slate-400 hover:text-slate-600"
                  )}
                >
                  Giá & Phân loại
                  {activeTab === 'pricing' && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-pink-600 animate-in slide-in-from-left duration-300" />
                  )}
                </button>
              </div>

              {activeTab === 'basic' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-left-4 duration-300">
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
                            onChange={(e) => {
                              setFormData({...formData, id: e.target.value});
                              setError(null);
                            }}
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
                          onChange={(e) => {
                            setFormData({...formData, name: e.target.value});
                            setError(null);
                          }}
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
                          {MOCK_CATEGORIES.filter(cat => cat.group === formData.group).length === 0 && (
                            <option value="">Chưa có danh mục cho nhóm này</option>
                          )}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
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
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-right-4 duration-300">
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
                  </div>

                  <div className="space-y-4">
                    {/* Pricing section inside pricing tab */}
                    <div className="p-4 bg-slate-50 rounded-2xl space-y-4">
                      <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                        <DollarSign size={14} className="text-pink-600" />
                        Thiết lập Giá & Cọc
                      </h4>
                      <div className="grid grid-cols-2 gap-4">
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
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-slate-500 uppercase">Giá bán (Nếu có)</label>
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
                          <label className="text-[10px] font-bold text-slate-500 uppercase">Số lượng tổng</label>
                          <div className="relative">
                            <Package className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <input 
                              type="number" 
                              min="1"
                              value={formData.quantity}
                              onChange={(e) => setFormData({...formData, quantity: e.target.value})}
                              placeholder="1"
                              className="w-full pl-10 pr-4 py-3 bg-white border-none rounded-xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-pink-500 transition-all"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6 animate-in slide-in-from-right-8 duration-300">
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Package size={18} className="text-pink-500" />
                  Xác nhận các mẫu biến thể ({generatedItems.length})
                </h4>
                <p className="text-[10px] text-slate-500 italic font-medium">Bạn có thể điều chỉnh số lượng từng màu/size</p>
              </div>

              <div className="bg-slate-50 rounded-2xl border border-slate-100 overflow-hidden">
                <table className="w-full text-left text-xs uppercase tracking-wider font-bold text-slate-500">
                  <thead className="bg-slate-100/50">
                    <tr>
                      <th className="px-4 py-3">Mã SKU</th>
                      <th className="px-4 py-3">Phân loại</th>
                      <th className="px-4 py-3 w-32 text-center">Số lượng</th>
                      <th className="px-4 py-3 w-12"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {generatedItems.map((item) => (
                      <tr key={item.id} className="bg-white hover:bg-pink-50/30 transition-colors group">
                        <td className="px-4 py-3 text-slate-900 font-mono text-[10px]">{item.sku}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-slate-100 rounded text-slate-600">{item.color}</span>
                            <span className="px-2 py-0.5 bg-pink-100 text-pink-600 rounded">{item.size}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-2">
                            <button 
                              onClick={() => handleUpdateItemQty(item.id!, (item.quantity || 0) - 1)}
                              className="w-6 h-6 flex items-center justify-center bg-slate-100 rounded-md hover:bg-slate-200"
                            >
                              -
                            </button>
                            <input 
                              type="number"
                              className="w-12 text-center bg-transparent border-none focus:ring-0 text-slate-900"
                              value={item.quantity}
                              onChange={(e) => handleUpdateItemQty(item.id!, parseInt(e.target.value) || 0)}
                            />
                            <button 
                              onClick={() => handleUpdateItemQty(item.id!, (item.quantity || 0) + 1)}
                              className="w-6 h-6 flex items-center justify-center bg-pink-100 text-pink-600 rounded-md hover:bg-pink-200"
                            >
                              +
                            </button>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <button 
                            onClick={() => removeItem(item.id!)}
                            className="text-rose-400 hover:text-rose-600 p-1 opacity-0 group-hover:opacity-100 transition-all"
                          >
                            <X size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="p-4 bg-pink-50 rounded-2xl flex items-center justify-between border border-pink-100">
                <span className="text-xs font-bold text-pink-600 uppercase">Tổng số lượng nhập kho:</span>
                <span className="text-sm font-black text-slate-900">
                  {generatedItems.reduce((acc, item) => acc + (item.quantity || 0), 0)} đơn vị
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 shrink-0 flex gap-3">
          {step === 'preview' && (
            <button 
              onClick={() => setStep('info')}
              className="px-6 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all"
            >
              Quay lại
            </button>
          )}
          <button 
            onClick={step === 'info' ? handleNextStep : handleSave}
            disabled={isSaving || !isFormValid}
            className="flex-1 py-4 bg-pink-600 text-white rounded-2xl font-bold shadow-lg shadow-pink-200 hover:bg-pink-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Đang lưu mẫu mới...
              </>
            ) : (
              <>
                {step === 'info' ? 'Xác nhận thêm mẫu' : 'Nhập kho & Hoàn tất'}
                <ChevronRight size={18} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
