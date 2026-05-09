import React, { useState, useEffect } from 'react';
import { Search, Filter, Plus, Package, Grid, List, QrCode, Edit2, History } from 'lucide-react';
import { MOCK_PRODUCTS, MOCK_INVENTORY, DATA_CHANGE_EVENT, MOCK_CATEGORIES } from '../services/mockData';
import { auth } from '../services/firebase';
import { formatCurrency, cn } from '../lib/utils';
import { QRScanner } from '../components/QRScanner';
import { ProductCreateModal } from '../components/ProductCreateModal';
import { ProductEditModal } from '../components/ProductEditModal';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { Product } from '../types';

export const ProductList: React.FC = () => {
  const [subCategoryFilter, setSubCategoryFilter] = useState('Tất cả');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('Tất cả');
  const [activeGroup, setActiveGroup] = useState<'Trang phục' | 'Phụ kiện'>('Trang phục');
  const [showScanner, setShowScanner] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [productToEdit, setProductToEdit] = useState<Product | null>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    const handleDataChange = () => {
      setTick(t => t + 1);
    };
    window.addEventListener(DATA_CHANGE_EVENT, handleDataChange);
    return () => window.removeEventListener(DATA_CHANGE_EVENT, handleDataChange);
  }, []);

  const handleGroupChange = (group: 'Trang phục' | 'Phụ kiện') => {
    setActiveGroup(group);
    setSubCategoryFilter('Tất cả');
  };

  const subCategories = Array.from(new Set(
    MOCK_CATEGORIES
      .filter(c => c.group === activeGroup)
      .map(c => c.name)
  )).sort();

  const filteredProducts = MOCK_PRODUCTS.filter(p => {
    if (p.deletedAt) return false;
    
    // Group filter
    const category = MOCK_CATEGORIES.find(c => c.id === p.categoryId);
    const matchesGroup = category ? category.group === activeGroup : activeGroup === 'Trang phục';

    // Subcategory (Category Name) filter
    const matchesSubCategory = subCategoryFilter === 'Tất cả' || (category && category.name === subCategoryFilter);

    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         p.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === 'Tất cả' || p.type === typeFilter;
    
    return matchesGroup && matchesSubCategory && matchesSearch && matchesType;
  });

  const handleScanSuccess = (decodedText: string) => {
    setSearchQuery(decodedText);
    setShowScanner(false);
  };

  const handleMigration = async () => {
    const { migrateProductCategories } = await import('../services/mockData');
    const result = await migrateProductCategories();
    if (result && 'success' in result && result.success) {
      alert(`Đã di chuyển thành công ${result.count} sản phẩm.`);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {showScanner && (
        <QRScanner 
          onScanSuccess={handleScanSuccess} 
          onClose={() => setShowScanner(false)} 
          title="Tìm sản phẩm bằng QR"
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Danh mục sản phẩm</h2>
          <p className="text-slate-500 text-sm">Quản lý các mẫu trang phục và phụ kiện kinh doanh.</p>
        </div>
        <div className="flex items-center gap-3">
          {auth.currentUser?.email === 'trinhhoc279abc1@gmail.com' && (
            <button 
              onClick={handleMigration}
              className="px-4 py-2 bg-slate-50 text-slate-600 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-white hover:text-pink-600 transition-all border border-transparent hover:border-pink-200 flex items-center gap-2 shadow-sm"
            >
              <History size={14} />
              Phân loại lại
            </button>
          )}
          <div className="bg-slate-100 p-1 rounded-xl flex items-center mr-2">
            <button 
              onClick={() => handleGroupChange('Trang phục')}
              className={cn(
                "px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
                activeGroup === 'Trang phục' 
                  ? "bg-white text-pink-600 shadow-sm" 
                  : "text-slate-500 hover:text-slate-700"
              )}
            >
              Trang phục
            </button>
            <button 
              onClick={() => handleGroupChange('Phụ kiện')}
              className={cn(
                "px-4 py-1.5 rounded-lg text-xs font-bold transition-all",
                activeGroup === 'Phụ kiện' 
                  ? "bg-white text-pink-600 shadow-sm" 
                  : "text-slate-500 hover:text-slate-700"
              )}
            >
              Phụ kiện
            </button>
          </div>
          <button 
            onClick={() => setShowScanner(true)}
            className="px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 shadow-sm flex items-center gap-2 transition-all active:scale-95"
          >
            <QrCode size={18} />
            Quét mã
          </button>
          <button 
            onClick={() => setIsModalOpen(true)}
            className="px-4 py-2 bg-pink-600 text-white rounded-xl text-sm font-medium hover:bg-pink-700 shadow-sm shadow-pink-200 flex items-center gap-2 transition-all active:scale-95"
          >
            <Plus size={18} />
            Thêm mới
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1">
            <div className="max-w-md flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Tìm kiếm sản phẩm..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
              />
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 px-3 py-2 bg-slate-50 rounded-xl text-slate-600 text-sm font-medium transition-colors">
                <Filter size={16} />
                <select 
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="bg-transparent border-none focus:ring-0 text-sm font-medium appearance-none cursor-pointer"
                >
                  <option value="Tất cả">Tất cả hình thức</option>
                  <option value="Thuê lẻ">Thuê lẻ</option>
                  <option value="Thuê combo">Thuê combo</option>
                  <option value="Cả hai">Cả hai</option>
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

        {/* Sub-category Filter Chips */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar flex-1">
            <button
              onClick={() => setSubCategoryFilter('Tất cả')}
              className={cn(
                "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all border",
                subCategoryFilter === 'Tất cả'
                  ? "bg-pink-600 text-white border-pink-600 shadow-md shadow-pink-100"
                  : "bg-white text-slate-500 border-slate-200 hover:border-pink-300 hover:text-pink-500"
              )}
            >
              Tất cả loại
            </button>
            {subCategories.map(cat => (
              <button
                key={cat}
                onClick={() => setSubCategoryFilter(cat)}
                className={cn(
                  "px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap transition-all border",
                  subCategoryFilter === cat
                    ? "bg-pink-600 text-white border-pink-600 shadow-md shadow-pink-100"
                    : "bg-white text-slate-500 border-slate-200 hover:border-pink-300 hover:text-pink-500"
                )}
              >
                {cat}
              </button>
            ))}
          </div>

          {subCategoryFilter !== 'Tất cả' && (
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-4 py-1.5 bg-pink-100 text-pink-600 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap hover:bg-pink-600 hover:text-white transition-all shadow-sm border border-pink-200 flex items-center gap-2 shrink-0 animate-in fade-in zoom-in"
            >
              <Plus size={14} />
              Thêm mẫu {subCategoryFilter} mới
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredProducts.length > 0 ? filteredProducts.map((product) => (
          <div key={product.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden group hover:shadow-md transition-all duration-300">
            <div className="aspect-[3/4] relative overflow-hidden">
              <img 
                src={product.images[0]} 
                alt={product.name} 
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500 ease-out"
                referrerPolicy="no-referrer"
              />
              <div className="absolute top-3 left-3 flex flex-col gap-2">
                {product.isHot && (
                  <span className="bg-rose-500 text-white text-[10px] font-bold px-2 py-1 rounded-lg shadow-sm">HOT</span>
                )}
                <span className="bg-white/90 backdrop-blur-sm text-slate-900 text-[10px] font-bold px-2 py-1 rounded-lg shadow-sm">
                  {product.gender}
                </span>
              </div>
              {(() => {
                const items = MOCK_INVENTORY.filter(item => item.productId === product.id);
                const total = items.reduce((sum, item) => sum + (item.quantity || 0), 0);
                const available = items
                  .filter(item => item.status === 'Sẵn sàng')
                  .reduce((sum, item) => sum + (item.quantity || 0), 0);
                return (
                  <div className="absolute top-3 right-3 flex flex-col gap-1 items-end">
                    <div className="bg-slate-900/80 backdrop-blur-sm text-white text-[9px] font-black px-2 py-1 rounded-lg shadow-sm flex items-center gap-1">
                      <Package size={10} className="text-pink-400" />
                      TỔNG: {total}
                    </div>
                    <div className={cn(
                      "backdrop-blur-sm text-[9px] font-black px-2 py-1 rounded-lg shadow-sm",
                      available > 0 ? "bg-emerald-500/80 text-white" : "bg-rose-500/80 text-white"
                    )}>
                      CÒN: {available}
                    </div>
                  </div>
                );
              })()}
              <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/60 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                <button 
                  onClick={() => setSelectedProduct(product)}
                  className="flex-[2] py-2 bg-white text-slate-900 rounded-xl text-xs font-bold hover:bg-pink-50 hover:text-pink-600 transition-colors"
                >
                  Xem chi tiết
                </button>
                <button 
                  onClick={() => {
                    setProductToEdit(product);
                    setIsEditModalOpen(true);
                  }}
                  className="flex-1 py-2 bg-pink-600 text-white rounded-xl text-xs font-bold hover:bg-pink-700 transition-colors flex items-center justify-center"
                >
                  <Edit2 size={14} />
                </button>
              </div>
            </div>
            <div className="p-4">
              <div className="flex items-start justify-between mb-2">
                <h3 className="text-sm font-bold text-slate-900 line-clamp-1">{product.name}</h3>
                <span className="text-[10px] font-bold text-slate-400">{product.id}</span>
              </div>
              
              {/* Category Badge */}
              {(() => {
                const category = MOCK_CATEGORIES.find(c => c.id === product.categoryId);
                if (!category) return null;
                return (
                  <div className="flex items-center gap-1.5 mb-3">
                    <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[9px] font-bold uppercase tracking-wider">
                      {category.name}
                    </span>
                    {category.subCategory && (
                      <span className="px-2 py-0.5 bg-pink-50 text-pink-600 rounded text-[9px] font-bold uppercase tracking-wider">
                        {category.subCategory}
                      </span>
                    )}
                  </div>
                );
              })()}

              <div className="flex items-center gap-2 mb-3">
                <div className="flex -space-x-1">
                  {product.colors.map((color, i) => (
                    <div key={i} className="w-3 h-3 rounded-full border border-white bg-slate-200" title={color} />
                  ))}
                </div>
                <span className="text-[10px] text-slate-400 font-medium">
                  {product.sizes.join(', ')}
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
            <Package size={48} className="opacity-20" />
            <div className="text-center">
              <p className="text-lg font-bold text-slate-900">Chưa có sản phẩm nào</p>
              <p className="text-sm">Hãy bắt đầu bằng việc thêm mẫu sản phẩm đầu tiên.</p>
            </div>
          </div>
        )}
        
        <button 
          onClick={() => setIsModalOpen(true)}
          className="aspect-[3/4] rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-3 text-slate-400 hover:border-pink-300 hover:text-pink-400 hover:bg-pink-50/30 transition-all group"
        >
          <div className="p-3 bg-slate-50 rounded-full group-hover:bg-pink-100 transition-colors">
            <Plus size={24} />
          </div>
          <span className="text-sm font-bold">Thêm mẫu mới</span>
        </button>
      </div>

      {isModalOpen && (
        <ProductCreateModal 
          isOpen={isModalOpen} 
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => setTick(t => t + 1)}
          initialCategoryId={subCategoryFilter !== 'Tất cả' ? MOCK_CATEGORIES.find(c => c.name === subCategoryFilter && c.group === activeGroup)?.id : undefined}
        />
      )}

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
