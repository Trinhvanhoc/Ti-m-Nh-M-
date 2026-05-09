import React from 'react';
import { 
  X, 
  DollarSign, 
  Palette, 
  Maximize2, 
  Layers, 
  Users, 
  Package, 
  Edit3,
  Trash2,
  Calendar,
  ChevronRight,
  TrendingUp,
  History,
  Sparkles,
  Wand2,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product } from '../types';
import { MOCK_INVENTORY, MOCK_CATEGORIES, deleteProduct } from '../services/mockData';
import { getStylistAdvice } from '../services/geminiService';
import { formatCurrency, cn } from '../lib/utils';
import { StatusBadge } from './StatusBadge';

interface ProductDetailModalProps {
  product: Product | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit?: (product: Product) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({ 
  product, 
  isOpen, 
  onClose,
  onEdit 
}) => {
  const [showConfirmDelete, setShowConfirmDelete] = React.useState(false);
  const [aiAdvice, setAiAdvice] = React.useState<string | null>(null);
  const [isLoadingAdvice, setIsLoadingAdvice] = React.useState(false);

  if (!isOpen || !product) return null;

  const handleGetAIAidvice = async () => {
    if (isLoadingAdvice) return;
    setIsLoadingAdvice(true);
    const advice = await getStylistAdvice(product);
    setAiAdvice(advice || "Không thể lấy thông tin tư vấn.");
    setIsLoadingAdvice(false);
  };

  const category = MOCK_CATEGORIES.find(c => c.id === product.categoryId);
  const inventoryItems = MOCK_INVENTORY.filter(item => item.productId === product.id);
  
  const stats = {
    total: inventoryItems.reduce((acc, item) => acc + (item.quantity || 1), 0),
    available: inventoryItems.filter(i => i.status === 'Sẵn sàng').reduce((acc, item) => acc + (item.quantity || 1), 0),
    renting: inventoryItems.filter(i => i.status === 'Đang cho thuê').reduce((acc, item) => acc + (item.quantity || 1), 0),
    maintenance: inventoryItems.filter(i => i.status === 'Đang giặt' || i.status === 'Bảo trì').reduce((acc, item) => acc + (item.quantity || 1), 0),
  };

  const handleDelete = () => {
    deleteProduct(product.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      {/* Delete Confirmation Overlay */}
      {showConfirmDelete && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm rounded-3xl p-6">
          <div className="bg-white p-6 rounded-2xl shadow-xl max-w-sm text-center animate-in zoom-in-95">
            <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trash2 size={32} />
            </div>
            <h3 className="font-bold text-lg text-slate-900 mb-2">Chuyển vào thùng rác?</h3>
            <p className="text-sm text-slate-500 mb-6">Bạn muốn chuyển mẫu sản phẩm "{product.name}" vào thùng rác? Bạn có thể khôi phục nó bất cứ lúc nào.</p>
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setShowConfirmDelete(false)}
                className="flex-1 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-colors"
              >
                Hủy
              </button>
              <button 
                onClick={handleDelete}
                className="flex-1 py-2.5 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 shadow-lg shadow-rose-200 transition-all"
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col h-[85vh] relative">
        {/* Header */}
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-pink-500 rounded-xl flex items-center justify-center shadow-lg shadow-pink-500/20">
              <Package size={24} />
            </div>
            <div>
              <h3 className="font-bold text-xl">{product.name}</h3>
              <p className="text-xs text-slate-400 flex items-center gap-2">
                <span className="font-mono">{product.id}</span>
                <span className="w-1 h-1 bg-slate-600 rounded-full"></span>
                <span>{category ? `${category.name} - ${category.subCategory}` : 'Danh mục đã xóa'}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button 
              onClick={() => onEdit?.(product)}
              className="p-2.5 bg-white/10 hover:bg-white/20 rounded-xl transition-all text-white flex items-center gap-2 text-sm font-bold"
            >
              <Edit3 size={18} />
              <span className="hidden sm:inline">Chỉnh sửa</span>
            </button>
            <button 
              onClick={onClose}
              className="p-2.5 hover:bg-white/10 rounded-xl transition-colors"
            >
              <X size={24} />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto flex flex-col lg:flex-row">
          {/* Left Column - Media & Basic Info */}
          <div className="lg:w-80 p-8 border-r border-slate-100 bg-slate-50/30">
            <div className="aspect-[3/4] rounded-2xl overflow-hidden shadow-md mb-6 ring-4 ring-white">
              <img 
                src={product.images[0]} 
                alt={product.name} 
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="space-y-6">
              <div>
                <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Hình thức & Đối tượng</h5>
                <div className="flex flex-wrap gap-2">
                  <span className="px-3 py-1 bg-white border border-slate-100 rounded-lg text-xs font-bold text-slate-700 flex items-center gap-1.5 shadow-sm">
                    <Layers size={14} className="text-pink-500" />
                    {product.type}
                  </span>
                  <span className="px-3 py-1 bg-white border border-slate-100 rounded-lg text-xs font-bold text-slate-700 flex items-center gap-1.5 shadow-sm">
                    <Users size={14} className="text-blue-500" />
                    {product.gender}
                  </span>
                </div>
              </div>

              <div>
                <h5 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Thông số thiết kế</h5>
                <div className="space-y-3">
                  <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-1 flex items-center gap-1.5">
                      <Palette size={12} className="text-emerald-500" />
                      Màu sắc
                    </p>
                    <p className="text-sm font-bold text-slate-900">{product.colors.join(', ')}</p>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-100 shadow-sm">
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-1 flex items-center gap-1.5">
                      <Maximize2 size={12} className="text-orange-500" />
                      Size có sẵn
                    </p>
                    <p className="text-sm font-bold text-slate-900">{product.sizes.join(', ')}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Inventory & Pricing */}
          <div className="flex-1 p-8 space-y-8">
            {/* Stats Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Tổng số lượng', val: stats.total, color: 'slate', icon: Package },
                { label: 'Sẵn sàng', val: stats.available, color: 'emerald', icon: TrendingUp },
                { label: 'Đang thuê', val: stats.renting, color: 'blue', icon: Calendar },
                { label: 'Bảo trì/Giặt', val: stats.maintenance, color: 'orange', icon: History },
              ].map((s, i) => (
                <div key={i} className={cn("p-4 rounded-2xl border flex flex-col gap-1", `bg-${s.color}-50/30 border-${s.color}-100`)}>
                  <p className={cn("text-[10px] font-bold uppercase", `text-${s.color}-600`)}>{s.label}</p>
                  <p className="text-2xl font-black text-slate-900">{s.val}</p>
                </div>
              ))}
            </div>

            {/* Pricing Section */}
            <div className="p-6 bg-slate-900 rounded-3xl text-white shadow-xl shadow-slate-200 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-8 opacity-10">
                <DollarSign size={80} />
              </div>
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-6 border-b border-white/10 pb-4">Thiết lập tài chính</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div>
                  <p className="text-[10px] text-pink-400 font-bold uppercase mb-1">Giá thuê mặc định</p>
                  <p className="text-2xl font-black">{formatCurrency(product.rentalPrice)}<span className="text-xs font-normal text-slate-400 ml-1">/ngày</span></p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Tiền cọc mặc định</p>
                  <p className="text-2xl font-black text-slate-300">{formatCurrency(product.deposit)}</p>
                </div>
                {product.salePrice && (
                  <div>
                    <p className="text-[10px] text-slate-400 font-bold uppercase mb-1">Giá bán thanh lý</p>
                    <p className="text-2xl font-black text-slate-300">{formatCurrency(product.salePrice)}</p>
                  </div>
                )}
              </div>
            </div>

            {/* AI Stylist & Fashion Consultant */}
            <div className="p-6 bg-gradient-to-br from-indigo-50 to-pink-50 rounded-3xl border border-indigo-100 shadow-sm relative overflow-hidden">
              <div className="absolute -top-6 -right-6 text-indigo-200 opacity-20 transform rotate-12">
                <Sparkles size={120} />
              </div>
              
              <div className="flex items-center justify-between mb-6 relative z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                    <Wand2 size={20} />
                  </div>
                  <div>
                    <h4 className="font-bold text-indigo-900">AI Stylist & Tư vấn Thời trang</h4>
                    <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest">Powered by Gemini AI</p>
                  </div>
                </div>
                
                {!aiAdvice && !isLoadingAdvice && (
                  <button 
                    onClick={handleGetAIAidvice}
                    className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all flex items-center gap-2 group"
                  >
                    <span>Lấy tư vấn</span>
                    <Sparkles size={14} className="group-hover:animate-pulse" />
                  </button>
                )}
              </div>

              <div className="relative z-10">
                <AnimatePresence mode="wait">
                  {isLoadingAdvice ? (
                    <motion.div 
                      key="loading"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="flex flex-col items-center justify-center py-8 space-y-4"
                    >
                      <Loader2 size={32} className="text-indigo-600 animate-spin" />
                      <p className="text-sm font-medium text-indigo-400 italic">Mị đang nghiên cứu phong cách cho sản phẩm này...</p>
                    </motion.div>
                  ) : aiAdvice ? (
                    <motion.div 
                      key="content"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-white/80 backdrop-blur-md p-5 rounded-2xl border border-indigo-50 shadow-inner"
                    >
                      <div className="prose prose-sm prose-indigo max-w-none">
                        <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-line font-medium">
                          {aiAdvice}
                        </div>
                      </div>
                      <div className="mt-4 flex justify-end">
                        <button 
                          onClick={handleGetAIAidvice}
                          className="text-[10px] font-bold text-indigo-400 hover:text-indigo-600 flex items-center gap-1 transition-colors"
                        >
                          <TrendingUp size={12} />
                          Cập nhật tư vấn mới
                        </button>
                      </div>
                    </motion.div>
                  ) : (
                    <div className="text-center py-4">
                      <p className="text-sm text-indigo-400/60 italic font-medium">
                        "Hãy để Mị giúp khách hàng biến hóa phong cách hoàn hảo nhất."
                      </p>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* Inventory Detail */}
            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                <History size={16} />
                Chi tiết kho hàng vật lý
              </h4>
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      <th className="px-5 py-3 font-bold text-slate-500">Mã SKU</th>
                      <th className="px-5 py-3 font-bold text-slate-500">Màu/Size</th>
                      <th className="px-5 py-3 font-bold text-slate-500 text-center">Số lượng</th>
                      <th className="px-5 py-3 font-bold text-slate-500">Số lần thuê</th>
                      <th className="px-5 py-3 font-bold text-slate-500">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {inventoryItems.length > 0 ? inventoryItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="px-5 py-3 font-bold text-slate-900">{item.sku}</td>
                        <td className="px-5 py-3">
                          <span className="px-2 py-0.5 bg-slate-100 rounded mr-1">{item.color}</span>
                          <span className="px-2 py-0.5 bg-pink-50 text-pink-600 rounded font-bold">{item.size}</span>
                        </td>
                        <td className="px-5 py-3 text-center">
                          <span className="px-2 py-1 bg-slate-900 text-white rounded font-bold text-[10px]">{item.quantity}</span>
                        </td>
                        <td className="px-5 py-3 font-medium">{item.rentalCount}</td>
                        <td className="px-5 py-3">
                          <StatusBadge status={item.status} />
                        </td>
                      </tr>
                    )) : (
                      <tr>
                        <td colSpan={5} className="px-5 py-8 text-center text-slate-400 italic">
                          Chưa nhập đơn vị sản phẩm nào vào kho.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Description */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest">Mô tả sản phẩm</h4>
              <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-4 rounded-2xl italic border border-slate-100 italic">
                {product.description || 'Chưa cập nhật mô tả chi tiết cho sản phẩm này.'}
              </p>
            </div>
          </div>
        </div>

        {/* Footer actions */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 shrink-0 flex items-center justify-between">
          <button 
            onClick={() => setShowConfirmDelete(true)}
            className="flex items-center gap-2 text-rose-600 text-sm font-bold hover:bg-rose-50 px-4 py-2 rounded-xl transition-all"
          >
            <Trash2 size={18} />
            Chuyển vào thùng rác
          </button>
          <button 
            onClick={onClose}
            className="px-8 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold shadow-lg shadow-slate-200 hover:bg-slate-800 transition-all flex items-center gap-2"
          >
            Đóng cửa sổ
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </div>
  );
};
