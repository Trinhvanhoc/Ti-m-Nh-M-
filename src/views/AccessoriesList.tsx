import React, { useState, useEffect } from 'react';
import { Search, Plus, Grid, List, QrCode, Sparkles, Filter } from 'lucide-react';
import { MOCK_PRODUCTS, MOCK_CATEGORIES, DATA_CHANGE_EVENT } from '../services/mockData';
import { formatCurrency } from '../lib/utils';
import { QRScanner } from '../components/QRScanner';
import { ProductCreateModal } from '../components/ProductCreateModal';
import { AccessoryBulkAddModal } from '../components/AccessoryBulkAddModal';
import { ProductEditModal } from '../components/ProductEditModal';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { Product } from '../types';

export const AccessoriesList: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Tất cả');
  const [showScanner, setShowScanner] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productToEdit, setProductToEdit] = useState<Product | null>(null);

  useEffect(() => {
    const handleDataChange = () => {
      // Re-trigger render
    };
    window.addEventListener(DATA_CHANGE_EVENT, handleDataChange);
    return () => window.removeEventListener(DATA_CHANGE_EVENT, handleDataChange);
  }, []);

  // Filter for categories starting with or named "Phụ kiện"
  const accessoryCategories = MOCK_CATEGORIES
    .filter(cat => cat.name.toLowerCase().includes('phụ kiện'));
    
  const accessoryCategoryIds = accessoryCategories.map(cat => cat.id);

  const filteredAccessories = MOCK_PRODUCTS.filter(p => {
    if (p.deletedAt) return false;
    const isAccessory = accessoryCategoryIds.includes(p.categoryId);
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         p.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = categoryFilter === 'Tất cả' || p.categoryId === categoryFilter;
    return isAccessory && matchesSearch && matchesCategory;
  });

  const handleScanSuccess = (decodedText: string) => {
    setSearchQuery(decodedText);
    setShowScanner(false);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {showScanner && (
        <QRScanner 
          onScanSuccess={handleScanSuccess} 
          onClose={() => setShowScanner(false)} 
          title="Tìm phụ kiện bằng QR"
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Quản lý Phụ kiện</h2>
          <p className="text-slate-500 text-sm">Túi, mũ, kính, trang sức và các phụ kiện đi kèm khác.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowScanner(true)}
            className="px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 shadow-sm flex items-center gap-2 transition-all active:scale-95"
          >
            <QrCode size={18} />
            Quét mã
          </button>
          <button 
            onClick={() => setIsBulkModalOpen(true)}
            className="px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 shadow-sm flex items-center gap-2 transition-all active:scale-95"
          >
            <Sparkles size={18} className="text-pink-400" />
            Thêm hàng loạt
          </button>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-pink-600 text-white rounded-xl text-sm font-medium hover:bg-pink-700 shadow-sm shadow-pink-200 flex items-center gap-2 transition-all active:scale-95"
          >
            <Plus size={18} />
            Thêm phụ kiện
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 flex-1">
          <div className="max-w-md flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Tìm kiếm phụ kiện (Túi, Mũ, Kính...)" 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 px-3 py-2 bg-slate-50 rounded-xl text-slate-600 text-sm font-medium transition-colors">
              <Filter size={16} />
              <select 
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="bg-transparent border-none focus:ring-0 text-sm font-medium appearance-none cursor-pointer pr-4"
              >
                <option value="Tất cả">Tất cả phụ kiện</option>
                {accessoryCategories.map(cat => (
                  <option key={cat.id} value={cat.id}>{cat.subCategory || cat.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl">
          <button className="p-1.5 bg-white text-pink-600 rounded-lg shadow-sm">
            <Grid size={18} />
          </button>
          <button className="p-1.5 text-slate-400 hover:text-slate-600">
            <List size={18} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredAccessories.length > 0 ? filteredAccessories.map((product) => (
          <div key={product.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden group hover:shadow-md transition-all duration-300">
            <div className="aspect-square relative overflow-hidden bg-slate-50">
              <img 
                src={product.images[0]} 
                alt={product.name} 
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
                referrerPolicy="no-referrer"
              />
              <div className="absolute top-3 left-3 flex flex-col gap-2">
                <span className="bg-white/90 backdrop-blur-sm text-slate-900 text-[10px] font-bold px-2 py-1 rounded-lg shadow-sm flex items-center gap-1">
                  <Sparkles size={10} className="text-pink-500" />
                  PHỤ KIỆN
                </span>
              </div>
              <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => setSelectedProduct(product)}
                  className="w-full py-2 bg-white text-slate-900 rounded-xl text-xs font-bold hover:bg-pink-50 hover:text-pink-600 transition-colors"
                >
                  Xem chi tiết
                </button>
              </div>
            </div>
            <div className="p-4">
              <div className="flex items-start justify-between mb-2">
                <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{product.name}</h3>
                <span className="text-[10px] font-bold text-slate-400">{product.id}</span>
              </div>
              <div className="flex items-center gap-2 mb-3">
                <span className="text-[10px] bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md font-medium">
                  {MOCK_CATEGORIES.find(c => c.id === product.categoryId)?.subCategory || 'Phổ thông'}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">
                  {product.colors.join(', ')}
                </span>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-50">
                <div>
                  <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Giá thuê</p>
                  <p className="text-sm font-bold text-pink-600">{formatCurrency(product.rentalPrice)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Cọc</p>
                  <p className="text-sm font-bold text-slate-900">{formatCurrency(product.deposit)}</p>
                </div>
              </div>
            </div>
          </div>
        )) : (
          <div className="col-span-full py-20 bg-white rounded-3xl border border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 gap-4">
            <div className="p-6 bg-slate-50 rounded-full">
              <Sparkles size={48} className="opacity-20 text-pink-500" />
            </div>
            <div className="text-center">
              <p className="text-lg font-bold text-slate-900">Chưa có phụ kiện nào</p>
              <p className="text-sm">Bắt đầu nhập các loại: Túi cói, Mũ, Kính, Giày, Ô...</p>
            </div>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="mt-2 px-6 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
            >
              Thêm phụ kiện đầu tiên
            </button>
          </div>
        )}
      </div>

      <ProductCreateModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
      />

      <AccessoryBulkAddModal 
        isOpen={isBulkModalOpen}
        onClose={() => setIsBulkModalOpen(false)}
      />

      <ProductDetailModal 
        product={selectedProduct}
        isOpen={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onEdit={(product) => {
          setProductToEdit(product);
          setIsEditModalOpen(true);
          setSelectedProduct(null);
        }}
      />

      <ProductEditModal 
        key={productToEdit?.id || 'new'}
        product={productToEdit}
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setProductToEdit(null);
        }}
      />
    </div>
  );
};
