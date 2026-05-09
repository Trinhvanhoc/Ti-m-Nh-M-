import React, { useState, useEffect } from 'react';
import { Search, Plus, Package, ArrowUpDown, History, AlertTriangle, QrCode, Sparkles, Database } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { MOCK_INVENTORY, DATA_CHANGE_EVENT, MOCK_CATEGORIES } from '../services/mockData';
import { QRScanner } from '../components/QRScanner';
import { BulkImportModal, ExtractedProduct } from '../components/BulkImportModal';
import { InventoryCreateModal } from '../components/InventoryCreateModal';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { Product, InventoryItem } from '../types';
import { MOCK_PRODUCTS } from '../services/mockData';

export const InventoryList: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const [showScanSuccess, setShowScanSuccess] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  useEffect(() => {
    const handleDataChange = () => {
      // Data updated globally
    };
    window.addEventListener(DATA_CHANGE_EVENT, handleDataChange);
    return () => window.removeEventListener(DATA_CHANGE_EVENT, handleDataChange);
  }, []);

  const activeInventory = MOCK_INVENTORY.filter(item => {
    const product = MOCK_PRODUCTS.find(p => p.id === item.productId);
    return product && !product.deletedAt;
  });

  const totalQuantity = activeInventory.reduce((acc, item) => acc + (item.quantity || 1), 0);
  const readyCount = activeInventory.filter(item => item.status === 'Sẵn sàng').reduce((acc, item) => acc + (item.quantity || 1), 0);
  const rentingCount = activeInventory.filter(item => item.status === 'Đang cho thuê').reduce((acc, item) => acc + (item.quantity || 1), 0);
  const maintenanceCount = activeInventory.filter(item => item.status === 'Đang giặt' || item.status === 'Bảo trì').reduce((acc, item) => acc + (item.quantity || 1), 0);

  const filteredInventory = activeInventory.filter(item => 
    item.sku.toLowerCase().includes(searchQuery.toLowerCase()) || 
    item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.productId.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleScanSuccess = (decodedText: string) => {
    setSearchQuery(decodedText);
    setShowScanner(false);
    setShowScanSuccess(true);
    setTimeout(() => setShowScanSuccess(false), 3000);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500 relative">
      {/* Scan Success Toast */}
      {showScanSuccess && (
        <div className="fixed top-24 right-8 z-[110] bg-slate-900 text-white px-6 py-3 rounded-2xl shadow-xl flex items-center gap-3 animate-in slide-in-from-right-8 duration-300">
          <div className="w-8 h-8 bg-emerald-500 rounded-full flex items-center justify-center">
            <QrCode size={16} className="text-white" />
          </div>
          <div>
            <p className="font-bold text-sm">Đã nhận diện mã!</p>
            <p className="text-[10px] text-slate-400">Đang lọc danh sách theo mã: {searchQuery}</p>
          </div>
        </div>
      )}

      {showScanner && (
        <QRScanner 
          onScanSuccess={handleScanSuccess} 
          onClose={() => setShowScanner(false)} 
          title="Quét mã sản phẩm (SKU)"
        />
      )}

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Quản lý kho hàng</h2>
          <p className="text-slate-500 text-sm">Theo dõi từng đơn vị sản phẩm vật lý cụ thể.</p>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowScanner(true)}
            className="px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 shadow-sm flex items-center gap-2 transition-all active:scale-95"
          >
            <QrCode size={18} />
            Quét mã QR
          </button>
          <button 
            onClick={() => setShowBulkModal(true)}
            className="px-4 py-2 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 shadow-sm flex items-center gap-2 transition-all active:scale-95"
          >
            <Sparkles size={18} className="text-pink-400" />
            Nhập hàng AI
          </button>
          <button 
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2 bg-pink-600 text-white rounded-xl text-sm font-medium hover:bg-pink-700 shadow-sm shadow-pink-200 flex items-center gap-2 transition-all active:scale-95"
          >
            <Plus size={18} />
            Nhập kho mới
          </button>
        </div>
      </div>

      {readyCount < 5 && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-2xl flex items-center gap-3 text-amber-800 animate-in fade-in slide-in-from-top-2 duration-300">
          <AlertTriangle size={20} className="text-amber-600" />
          <div className="text-sm font-medium">
            Cảnh báo: Số lượng sản phẩm sẵn sàng đang ở mức thấp ({readyCount} sản phẩm). Vui lòng kiểm tra lại kho hàng.
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-pink-50 text-pink-600 rounded-xl">
            <Database size={20} />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Tổng tồn kho</p>
            <p className="text-xl font-bold text-slate-900">{totalQuantity}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl">
            <Package size={20} />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Sẵn sàng</p>
            <p className="text-xl font-bold text-slate-900">{readyCount}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <ArrowUpDown size={20} />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Đang cho thuê</p>
            <p className="text-xl font-bold text-slate-900">{rentingCount}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-orange-50 text-orange-600 rounded-xl">
            <History size={20} />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Đang giặt/Bảo trì</p>
            <p className="text-xl font-bold text-slate-900">{maintenanceCount}</p>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[300px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Tìm theo mã kho (SKU), mã sản phẩm..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <select className="bg-slate-50 border-none rounded-xl text-sm font-medium text-slate-600 focus:ring-2 focus:ring-pink-500">
            <option>Tất cả trạng thái</option>
            <option>Sẵn sàng</option>
            <option>Đang thuê</option>
            <option>Đang giặt</option>
          </select>
          <select className="bg-slate-50 border-none rounded-xl text-sm font-medium text-slate-600 focus:ring-2 focus:ring-pink-500">
            <option>Tất cả size</option>
            <option>S</option>
            <option>M</option>
            <option>L</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Mã kho (SKU)</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Sản phẩm</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Màu/Size</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Số lượng</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Số lần thuê</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Trạng thái</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredInventory.length > 0 ? filteredInventory.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <span className="text-sm font-bold text-slate-900">{item.sku}</span>
                    <div className="text-[10px] text-slate-400 mt-0.5">{item.id}</div>
                  </td>
                  <td className="px-6 py-4">
                    <button 
                      onClick={() => {
                        const product = MOCK_PRODUCTS.find(p => p.id === item.productId);
                        if (product) setSelectedProduct(product);
                      }}
                      className="text-sm font-medium text-slate-700 hover:text-pink-600 transition-colors text-left"
                    >
                      {MOCK_PRODUCTS.find(p => p.id === item.productId)?.name || item.productId}
                    </button>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold px-2 py-0.5 bg-slate-100 rounded text-slate-600">{item.color}</span>
                      <span className="text-xs font-bold px-2 py-0.5 bg-pink-50 rounded text-pink-600">{item.size}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="text-sm font-black text-slate-900 leading-none px-3 py-1 bg-slate-100 rounded-lg">{item.quantity}</span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="text-sm font-bold text-slate-900">{item.rentalCount}</span>
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-xs text-pink-600 font-bold hover:underline">Cập nhật</button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={7} className="px-6 py-20 text-center text-slate-400">
                    <Package size={48} className="mx-auto mb-4 opacity-20" />
                    <p className="text-lg font-bold text-slate-900">Kho hàng trống</p>
                    <p className="text-sm">Vui lòng nhập kho mới hoặc sử dụng tính năng nhập hàng AI.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <BulkImportModal 
        isOpen={showBulkModal} 
        onClose={() => setShowBulkModal(false)} 
        onSuccess={async (extractedProducts: ExtractedProduct[]) => {
          const { addInventoryItemsBulk, addProduct, updateInventoryItem } = await import('../services/mockData');
          const inventoryToAdd: InventoryItem[] = [];

          for (const item of extractedProducts) {
            // Find existing product or create new one
            let product = MOCK_PRODUCTS.find(p => p.name.toLowerCase() === item.name.toLowerCase());
            
            if (!product) {
              const category = (MOCK_CATEGORIES.length > 0) 
                ? (MOCK_CATEGORIES.find(c => c.name.toLowerCase() === item.category.toLowerCase()) || MOCK_CATEGORIES[0])
                : { id: 'CAT001', name: 'Mặc định' };

              const newProduct: Product = {
                id: `P${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`,
                name: item.name,
                categoryId: category.id,
                rentalPrice: item.rentalPrice,
                deposit: item.deposit || Math.floor(item.rentalPrice * 1.5),
                salePrice: item.salePrice || 0,
                status: 'Đang kinh doanh',
                images: ['https://images.unsplash.com/photo-1583337130417-3346a1be7dee?w=400&h=600&fit=crop'],
                description: `Sản phẩm nhập khẩu AI từ ${item.category}`,
                tags: [item.category, item.color],
                isHot: false,
                gender: 'Unisex',
                colors: [item.color],
                sizes: [item.size],
                type: 'Thuê lẻ'
              };
              const savedProduct = await addProduct(newProduct);
              product = savedProduct || newProduct;
            }

            // Check if exact SKU (productId, color, size) exists to prevent duplicates
            const existingSku = MOCK_INVENTORY.find(inv => 
              inv.productId === product!.id && 
              inv.color.toLowerCase() === item.color.toLowerCase() && 
              inv.size.toLowerCase() === item.size.toLowerCase()
            );

            if (existingSku) {
              // Update quantity instead of creating a new record
              const updatedSku = { 
                ...existingSku, 
                quantity: (existingSku.quantity || 1) + (item.quantity || 1) 
              };
              await updateInventoryItem(updatedSku);
            } else {
              // Generate a clean, standardized SKU
              const cleanColor = item.color.substring(0,3).toUpperCase().replace(/\s/g, '');
              const cleanSize = item.size.toUpperCase().replace(/\s/g, '');
              
              inventoryToAdd.push({
                id: Math.random().toString(36).substr(2, 9),
                productId: product!.id,
                sku: `${product!.id}-${cleanColor}-${cleanSize}`,
                color: item.color,
                size: item.size,
                status: 'Sẵn sàng',
                quality: 'Mới',
                rentalCount: 0,
                quantity: item.quantity || 1
              });
            }
          }

          if (inventoryToAdd.length > 0) {
            await addInventoryItemsBulk(inventoryToAdd);
          }
        }}
      />

      <InventoryCreateModal 
        isOpen={showCreateModal} 
        onClose={() => setShowCreateModal(false)} 
        onSuccess={(data) => {
          console.log("Inventory create success:", data);
        }}
      />

      <ProductDetailModal 
        product={selectedProduct}
        isOpen={!!selectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </div>
  );
};
