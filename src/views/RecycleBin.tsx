import React, { useState, useEffect } from 'react';
import { 
  Trash2, 
  RotateCcw, 
  Trash, 
  Search, 
  AlertTriangle,
  Archive
} from 'lucide-react';
import { MOCK_PRODUCTS, DATA_CHANGE_EVENT, restoreFromTrash, deleteProductPermanently } from '../services/mockData';
import { formatCurrency } from '../lib/utils';
import { Product } from '../types';

export const RecycleBin: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isProcessing, setIsProcessing] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    const handleDataChange = () => {
      setTick(t => t + 1);
    };
    window.addEventListener(DATA_CHANGE_EVENT, handleDataChange);
    return () => window.removeEventListener(DATA_CHANGE_EVENT, handleDataChange);
  }, []);

  const deletedProducts = MOCK_PRODUCTS.filter(p => !!p.deletedAt);
  
  const filteredProducts = deletedProducts.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    p.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleRestore = async (id: string) => {
    setIsProcessing(id);
    await restoreFromTrash(id);
    setIsProcessing(null);
  };

  const handlePermanentDelete = async (product: Product) => {
    setIsProcessing(product.id);
    await deleteProductPermanently(product.id);
    setIsProcessing(null);
    setConfirmDeleteId(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {confirmDeleteId && (
         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
           <div className="bg-white p-6 rounded-2xl shadow-xl max-w-sm text-center animate-in zoom-in-95">
             <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mx-auto mb-4">
               <AlertTriangle size={32} />
             </div>
             <h3 className="font-bold text-lg text-slate-900 mb-2">Xác nhận xóa vĩnh viễn</h3>
             <p className="text-sm text-slate-500 mb-6">Bạn đang xóa vĩnh viễn sản phẩm. Tất cả mặt hàng trong kho và dữ liệu liên quan sẽ bị mất. Thao tác này không thể hoàn tác.</p>
             <div className="flex items-center gap-3">
               <button 
                 onClick={() => setConfirmDeleteId(null)}
                 className="flex-1 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-bold hover:bg-slate-200 transition-colors"
               >
                 Hủy
               </button>
               <button 
                 onClick={() => handlePermanentDelete(deletedProducts.find(p => p.id === confirmDeleteId)!)}
                 className="flex-1 py-2.5 bg-rose-600 text-white rounded-xl font-bold hover:bg-rose-700 shadow-lg shadow-rose-200 transition-all"
               >
                 Xóa vĩnh viễn
               </button>
             </div>
           </div>
         </div>
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Trash2 className="text-pink-600" />
            Thùng rác hệ thống
          </h2>
          <p className="text-slate-500 text-sm">Các sản phẩm đã xóa sẽ được lưu giữ tại đây. Bạn có thể khôi phục hoặc xóa vĩnh viễn.</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[300px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Tìm kiếm trong thùng rác..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Thông tin sản phẩm</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Ngày xóa</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Giá thuê</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredProducts.length > 0 ? filteredProducts.map((product) => (
                <tr key={product.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-16 rounded-lg bg-slate-100 overflow-hidden relative grayscale opacity-60">
                        <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                          <Trash size={16} className="text-white" />
                        </div>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{product.name}</p>
                        <p className="text-[10px] text-slate-400 font-mono">{product.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-slate-600">
                      {product.deletedAt ? new Date(product.deletedAt).toLocaleString('vi-VN') : '---'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-bold text-slate-900">{formatCurrency(product.rentalPrice)}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => handleRestore(product.id)}
                        disabled={isProcessing === product.id}
                        className="p-2 text-emerald-600 hover:bg-emerald-50 rounded-xl transition-all flex items-center gap-1 text-xs font-bold disabled:opacity-50"
                        title="Khôi phục"
                      >
                        <RotateCcw size={16} />
                        Khôi phục
                      </button>
                      <button 
                        onClick={() => setConfirmDeleteId(product.id)}
                        disabled={isProcessing === product.id}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-all flex items-center gap-1 text-xs font-bold disabled:opacity-50"
                        title="Xóa vĩnh viễn"
                      >
                        <Trash2 size={16} />
                        Xóa vĩnh viễn
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={4} className="px-6 py-20 text-center text-slate-400">
                    <Archive size={48} className="mx-auto mb-4 opacity-10" />
                    <p className="text-lg font-bold text-slate-900">Thùng rác trống</p>
                    <p className="text-sm">Hiện tại không có sản phẩm nào bị xóa.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="p-6 bg-slate-900 rounded-3xl text-white shadow-xl shadow-slate-200">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-white/10 rounded-2xl">
            <AlertTriangle className="text-pink-400" size={24} />
          </div>
          <div>
            <h4 className="font-bold text-lg mb-1">Chính sách bảo vệ dữ liệu</h4>
            <p className="text-slate-400 text-sm leading-relaxed">
              Các sản phẩm trong thùng rác sẽ không hiển thị ở các danh mục kinh doanh và không thể cho thuê. 
              Dữ liệu của bạn được giữ an toàn trừ khi bạn chủ động nhấn "Xóa vĩnh viễn". 
              Khi khôi phục, sản phẩm sẽ quay lại trạng thái kinh doanh bình thường với đầy đủ thông tin kho hàng cũ.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
