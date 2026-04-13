import React, { useState } from 'react';
import { Search, Filter, Plus, Package, ArrowUpDown, History, AlertTriangle, QrCode, Sparkles } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { MOCK_INVENTORY } from '../services/mockData';
import { cn } from '../lib/utils';
import { QRScanner } from '../components/QRScanner';
import { BulkImportModal } from '../components/BulkImportModal';
import { InventoryCreateModal } from '../components/InventoryCreateModal';

export const InventoryList: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showScanner, setShowScanner] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const readyCount = MOCK_INVENTORY.filter(item => item.status === 'Sẵn sàng').length;
  const rentingCount = MOCK_INVENTORY.filter(item => item.status === 'Đang cho thuê').length;
  const maintenanceCount = MOCK_INVENTORY.filter(item => item.status === 'Đang giặt' || item.status === 'Bảo trì').length;

  const filteredInventory = MOCK_INVENTORY.filter(item => 
    item.sku.toLowerCase().includes(searchQuery.toLowerCase()) || 
    item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.productId.toLowerCase().includes(searchQuery.toLowerCase())
  );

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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Chất lượng</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Số lần thuê</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Trạng thái</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredInventory.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <span className="text-sm font-bold text-slate-900">{item.sku}</span>
                    <div className="text-[10px] text-slate-400 mt-0.5">{item.id}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-medium text-slate-700">Sản phẩm: {item.productId}</span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold px-2 py-0.5 bg-slate-100 rounded text-slate-600">{item.color}</span>
                      <span className="text-xs font-bold px-2 py-0.5 bg-pink-50 rounded text-pink-600">{item.size}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "text-xs font-medium",
                      item.quality === 'Mới' ? "text-emerald-600" : "text-slate-600"
                    )}>
                      {item.quality}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-bold text-slate-900">{item.rentalCount}</span>
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={item.status} />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="text-xs text-pink-600 font-bold hover:underline">Cập nhật</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <BulkImportModal 
        isOpen={showBulkModal} 
        onClose={() => setShowBulkModal(false)} 
        onSuccess={(data) => {
          console.log("Bulk import success:", data);
          // In a real app, we would update the state or refetch data
        }}
      />

      <InventoryCreateModal 
        isOpen={showCreateModal} 
        onClose={() => setShowCreateModal(false)} 
        onSuccess={(data) => {
          console.log("Inventory create success:", data);
        }}
      />
    </div>
  );
};
