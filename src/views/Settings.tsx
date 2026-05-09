import React, { useState, useEffect, useCallback } from 'react';
import { 
  Building2, 
  CreditCard, 
  User, 
  Save, 
  CheckCircle2, 
  Loader2,
  ShieldCheck,
  Bell,
  Palette,
  Globe,
  RefreshCw,
  Database,
  AlertTriangle,
  Download,
  Upload,
  History,
  Cloud,
  ChevronRight,
  HardDrive
} from 'lucide-react';
import { 
  BANK_SETTINGS, 
  updateBankSettings, 
  DATA_CHANGE_EVENT,
  restoreAllData,
  MOCK_PRODUCTS,
  MOCK_CATEGORIES,
  MOCK_INVENTORY,
  MOCK_CUSTOMERS,
  MOCK_ORDERS,
  MOCK_TRANSACTIONS,
  exportAllData,
  importAllData,
  optimizeStorage,
  reconcileInventoryWithProducts
} from '../services/mockData';
import { exportToExcel, importFromExcel } from '../services/backupService';
import { BankSettings } from '../types';
import { cn } from '../lib/utils';
import { localDb } from '../services/localDb';
import { saveToDrive, loadFromDrive, DriveBackupInfo, listBackups } from '../services/driveService';
import { loginWithGoogle, googleAccessToken, auth } from '../services/firebase';
import { getStorageStats, formatBytes, StorageStats } from '../services/storageUtils';

export const Settings: React.FC = () => {
  const [bankInfo, setBankInfo] = useState<BankSettings>({ ...BANK_SETTINGS });
  const [isSaving, setIsSaving] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isDriveSyncing, setIsDriveSyncing] = useState(false);
  const [isRestoringExcel, setIsRestoringExcel] = useState(false);
  const excelInputRef = React.useRef<HTMLInputElement>(null);
  const [isReconciling, setIsReconciling] = useState(false);
  const [driveBackups, setDriveBackups] = useState<DriveBackupInfo[]>([]);
  const [showSuccess, setShowSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState<'bank' | 'system'>('bank');
  const [storageStats, setStorageStats] = useState<StorageStats | null>(null);

  const fetchStorageStats = useCallback(async () => {
    const stats = await getStorageStats();
    setStorageStats(stats);
  }, []);
  
  const checkDriveBackup = useCallback(async () => {
    if (!googleAccessToken) return;
    const backups = await listBackups(20);
    setDriveBackups(backups);
  }, []);

  useEffect(() => {
    // Schedule components update to next tick to avoid blocking the main thread or cascading renders during mount
    const timeout = setTimeout(() => {
      fetchStorageStats();
      checkDriveBackup();
    }, 0);
    return () => clearTimeout(timeout);
  }, [fetchStorageStats, checkDriveBackup]);

  const handleDriveSync = async () => {
    setIsDriveSyncing(true);
    try {
      if (!googleAccessToken) {
        await loginWithGoogle();
      }

      if (!googleAccessToken) {
        alert("Không thể lấy quyền truy cập Google Drive. Vui lòng thử lại.");
        return;
      }

      const data = {
        categories: MOCK_CATEGORIES,
        products: MOCK_PRODUCTS,
        inventory: MOCK_INVENTORY,
        customers: MOCK_CUSTOMERS,
        orders: MOCK_ORDERS,
        transactions: MOCK_TRANSACTIONS,
        bankSettings: BANK_SETTINGS,
        exportedAt: new Date().toISOString(),
        source: 'Manual-Sync'
      };

      const success = await saveToDrive(data);
      if (success) {
        alert("Đã đồng bộ dữ liệu lên Google Drive thành công!");
        checkDriveBackup();
      } else {
        alert("Đồng bộ thất bại. Vui lòng kiểm tra quyền truy cập Drive.");
      }
    } catch (error) {
      console.error("Drive sync error:", error);
      alert("Lỗi khi kết nối với Google Drive.");
    } finally {
      setIsDriveSyncing(false);
    }
  };

  const handleDriveRestore = async (backup: DriveBackupInfo) => {
    if (!confirm(`Bạn có chắc chắn muốn khôi phục dữ liệu từ bản sao lưu ngày ${new Date(backup.modifiedTime).toLocaleString('vi-VN')}? Dữ liệu hiện tại sẽ bị ghi đè.`)) return;

    setIsDriveSyncing(true);
    const data = await loadFromDrive(backup.id);
    setIsDriveSyncing(false);

    if (data) {
      const success = await importAllData(JSON.stringify(data));
      if (success) {
        alert("Khôi phục thành công! Hệ thống sẽ tải lại dữ liệu.");
        window.location.reload();
      } else {
        alert("Khôi phục thất bại. Tệp dữ liệu không hợp lệ.");
      }
    }
  };
  const [autoBackupEnabled, setAutoBackupEnabled] = useState(() => {
    return localStorage.getItem('auto_backup_enabled') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('auto_backup_enabled', autoBackupEnabled.toString());
    
    let interval: NodeJS.Timeout;
    if (autoBackupEnabled) {
      // 1. Simple local auto-backup every 5 minutes to localStorage
      interval = setInterval(async () => {
        const dataSnapshot = {
          categories: MOCK_CATEGORIES,
          products: MOCK_PRODUCTS,
          inventory: MOCK_INVENTORY,
          customers: MOCK_CUSTOMERS,
          orders: MOCK_ORDERS,
          transactions: MOCK_TRANSACTIONS,
          bankSettings: BANK_SETTINGS,
          timestamp: new Date().toISOString()
        };
        // 1. Save to local IndexedDB (Safe for larger data)
        await localDb.backups.put({
          id: 'auto_backup',
          timestamp: new Date().toISOString(),
          data: dataSnapshot
        });
        
        // Clean up old localStorage if exists to free up space
        localStorage.removeItem('app_auto_backup');
        
        console.log("Auto-backup saved to local IndexedDB");

        // 2. Background sync to Google Drive if token is available
        if (googleAccessToken) {
          try {
            await saveToDrive({ ...dataSnapshot, source: 'Auto-Backup' });
            console.log("Auto-backup synced to Google Drive");
            checkDriveBackup();
          } catch (err) {
            console.error("Auto-sync to Drive failed:", err);
          }
        }
      }, 5 * 60 * 1000);
    }
    
    return () => clearInterval(interval);
  }, [autoBackupEnabled, checkDriveBackup]);

  useEffect(() => {
    const handleDataChange = () => {
      setBankInfo({ ...BANK_SETTINGS });
    };
    window.addEventListener(DATA_CHANGE_EVENT, handleDataChange);
    return () => window.removeEventListener(DATA_CHANGE_EVENT, handleDataChange);
  }, []);

  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    await updateBankSettings(bankInfo);
    setIsSaving(false);
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Cấu hình hệ thống</h2>
          <p className="text-slate-500 text-sm">Quản lý thông tin thanh toán và các cài đặt chung.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sidebar Nav */}
        <div className="lg:col-span-1 space-y-2">
          <button 
            onClick={() => setActiveTab('bank')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all",
              activeTab === 'bank' 
                ? "bg-white border border-slate-200 text-pink-600 shadow-sm shadow-pink-50" 
                : "text-slate-500 hover:bg-white hover:text-slate-900"
            )}
          >
            <Building2 size={20} />
            Thông tin thanh toán
          </button>
          <button 
            onClick={() => setActiveTab('system')}
            className={cn(
              "w-full flex items-center gap-3 px-4 py-3 rounded-2xl font-bold transition-all",
              activeTab === 'system' 
                ? "bg-white border border-slate-200 text-pink-600 shadow-sm shadow-pink-50" 
                : "text-slate-500 hover:bg-white hover:text-slate-900"
            )}
          >
            <Database size={20} />
            Hệ thống & Dữ liệu
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-3 text-slate-500 font-bold hover:bg-white hover:text-slate-900 transition-all rounded-2xl">
            <Bell size={20} />
            Thông báo
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-3 text-slate-500 font-bold hover:bg-white hover:text-slate-900 transition-all rounded-2xl">
            <ShieldCheck size={20} />
            Bảo mật & Quyền hạn
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-3 text-slate-500 font-bold hover:bg-white hover:text-slate-900 transition-all rounded-2xl">
            <Palette size={20} />
            Giao diện
          </button>
          <button className="w-full flex items-center gap-3 px-4 py-3 text-slate-500 font-bold hover:bg-white hover:text-slate-900 transition-all rounded-2xl">
            <Globe size={20} />
            Ngôn ngữ
          </button>
        </div>

        {/* Form Area */}
        <div className="lg:col-span-2 space-y-6">
          {activeTab === 'bank' ? (
            <>
              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="p-6 border-b border-slate-50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
                      <CreditCard size={20} />
                    </div>
                    <h3 className="font-bold text-slate-900 text-lg">Tài khoản ngân hàng giao dịch</h3>
                  </div>
                </div>
                
                <form onSubmit={handleSaveBank} className="p-8 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1">Ngân hàng</label>
                      <select 
                        value={bankInfo.bankName}
                        onChange={(e) => setBankInfo({ ...bankInfo, bankName: e.target.value })}
                        className="w-full px-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-pink-500 transition-all"
                        required
                      >
                        <option value="mb">MB Bank (Quân Đội)</option>
                        <option value="vcb">Vietcombank</option>
                        <option value="vietinbank">VietinBank</option>
                        <option value="bidv">BIDV</option>
                        <option value="agribank">Agribank</option>
                        <option value="tcb">Techcombank</option>
                        <option value="vpbank">VPBank</option>
                        <option value="tpbank">TPBank</option>
                        <option value="acb">ACB</option>
                        <option value="sacombank">Sacombank</option>
                        <option value="vib">VIB</option>
                        <option value="msb">MSB</option>
                        <option value="hdbank">HDBank</option>
                      </select>
                      <p className="text-[10px] text-slate-400 px-1 italic">* Chọn ngân hàng hỗ trợ VietQR</p>
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1">Số tài khoản</label>
                      <input 
                        type="text" 
                        value={bankInfo.accountNumber}
                        onChange={(e) => setBankInfo({ ...bankInfo, accountNumber: e.target.value })}
                        className="w-full px-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-pink-500 transition-all"
                        placeholder="Nhập số tài khoản"
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1">Tên chủ tài khoản (KHÔNG DẤU)</label>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input 
                          type="text" 
                          value={bankInfo.accountName}
                          onChange={(e) => setBankInfo({ ...bankInfo, accountName: e.target.value.toUpperCase() })}
                          className="w-full pl-12 pr-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-pink-500 transition-all"
                          placeholder="Ví dụ: NGUYEN VAN A"
                          required
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-400 uppercase tracking-widest pl-1">Nội dung chuyển khoản mặc định</label>
                      <input 
                        type="text" 
                        value={bankInfo.transferNote || ''}
                        onChange={(e) => setBankInfo({ ...bankInfo, transferNote: e.target.value.toUpperCase() })}
                        className="w-full px-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-bold text-slate-900 focus:ring-2 focus:ring-pink-500 transition-all"
                        placeholder="Ví dụ: THANH TOAN DON HANG"
                      />
                      <p className="text-[10px] text-slate-400 px-1 italic">* Hệ thống sẽ tự động thêm mã đơn hàng vào sau nội dung này</p>
                    </div>
                  </div>

                  <div className="pt-4 flex items-center justify-between border-t border-slate-50">
                    <div className="flex items-center gap-2">
                      {showSuccess && (
                        <div className="flex items-center gap-2 text-emerald-600 text-sm font-bold animate-in slide-in-from-left-4 duration-300">
                          <CheckCircle2 size={18} />
                          Đã lưu thay đổi!
                        </div>
                      )}
                    </div>
                    
                    <button 
                      type="submit" 
                      disabled={isSaving}
                      className="px-8 py-3 bg-pink-600 text-white rounded-2xl text-sm font-bold hover:bg-pink-700 shadow-lg shadow-pink-100 flex items-center gap-2 transition-all active:scale-95 disabled:opacity-50"
                    >
                      {isSaving ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          Đang xử lý...
                        </>
                      ) : (
                        <>
                          <Save size={18} />
                          Lưu cấu hình
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>

              <div className="bg-slate-900 rounded-3xl p-8 text-white">
                <div className="flex flex-col md:flex-row items-center gap-8">
                  <div className="bg-white p-3 rounded-2xl shrink-0">
                    <img 
                      src={`https://img.vietqr.io/image/${bankInfo.bankName.toLowerCase().replace(/\s/g, '')}-${bankInfo.accountNumber}-compact.png?accountName=${encodeURIComponent(bankInfo.accountName)}&addInfo=${encodeURIComponent((bankInfo.transferNote || 'THANH TOAN DON HANG') + ' TEST_ID')}`}
                      alt="QR Preview"
                      className="w-32 h-32"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="space-y-4">
                    <h4 className="font-bold text-lg">Xem trước hiển thị QR</h4>
                    <p className="text-slate-400 text-sm leading-relaxed">
                      Đây là giao diện mã QR mà khách hàng sẽ thấy khi thanh toán. Hãy đảm bảo thông tin Ngân hàng, Số tài khoản và Tên chủ tài khoản là chính xác để tránh nhầm lẫn trong giao dịch.
                    </p>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="bg-white/10 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Ngân hàng</p>
                        <p className="text-xs font-bold text-pink-400 uppercase">{bankInfo.bankName || '---'}</p>
                      </div>
                      <div className="bg-white/10 p-3 rounded-xl">
                        <p className="text-[10px] text-slate-400 font-bold uppercase">Số tài khoản</p>
                        <p className="text-xs font-bold text-pink-400">{bankInfo.accountNumber || '---'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-6">
              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden p-8">
                <div className="flex items-start gap-4 mb-8">
                  <div className="p-3 bg-pink-50 text-pink-600 rounded-2xl">
                    <Database size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg text-slate-900">Quản trị dữ liệu & Phục hồi</h3>
                    <p className="text-slate-500 text-sm">Quản lý sức khỏe cơ sở dữ liệu và khôi phục dữ liệu mẫu nếu cần thiết.</p>
                  </div>
                </div>

                <div className="space-y-8">
                  {/* Status Section */}
                  <div className="p-6 bg-slate-900 rounded-3xl text-white overflow-hidden relative border border-emerald-500/20">
                    <div className="flex flex-col md:flex-row justify-between gap-6 relative z-10">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-emerald-400">
                          <ShieldCheck size={20} />
                          <h4 className="font-bold text-lg">Xác thực Chủ tiệm (Owner)</h4>
                        </div>
                        <p className="text-slate-400 text-sm max-w-md">Dữ liệu được bảo mật và đồng bộ vĩnh viễn với tài khoản <b>trinhhoc279abc1@gmail.com</b>. Khi thay thiết bị mới, chỉ cần đăng nhập email này để khôi phục toàn bộ tiệm.</p>
                      </div>
                      <div className="flex gap-3">
                        <div className="px-4 py-2 bg-emerald-500/10 rounded-2xl border border-emerald-500/20 text-center">
                          <p className="text-[10px] text-slate-400 uppercase font-black tracking-widest">Hệ thống</p>
                          <p className="text-sm font-bold text-emerald-400">Đã xác minh</p>
                        </div>
                      </div>
                    </div>
                    <div className="absolute -right-10 -bottom-10 opacity-5">
                      <Cloud size={200} />
                    </div>
                  </div>

                  {/* Storage Stats Section */}
                  <div className="p-8 bg-white rounded-3xl border border-slate-100 shadow-sm space-y-6">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="p-2.5 bg-pink-50 text-pink-600 rounded-xl">
                        <HardDrive size={20} />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900">Thống kê lưu trữ phần mềm</h4>
                        <p className="text-xs text-slate-500">Tổng quan về lượng dữ liệu đang được sử dụng trên thiết bị này.</p>
                      </div>
                    </div>

                    {storageStats ? (
                      <div className="space-y-6">
                        {/* Progress Bar */}
                        <div className="space-y-2">
                          <div className="flex justify-between text-xs font-bold">
                            <span className="text-slate-500">Dung lượng đã dùng: {formatBytes(storageStats.usage)}</span>
                            <span className="text-slate-400">Giới hạn trình duyệt: {formatBytes(storageStats.quota)}</span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-pink-500 transition-all duration-1000" 
                              style={{ width: `${Math.max(1, storageStats.percentUsed)}%` }}
                            />
                          </div>
                          <p className="text-[10px] text-slate-400 italic text-right">Sử dụng khoảng {storageStats.percentUsed.toFixed(4)}% tài nguyên cho phép của trình duyệt.</p>
                        </div>

                        {/* Inventory Table Counts */}
                        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Mẫu sản phẩm</p>
                            <p className="text-lg font-bold text-slate-900">{storageStats.tableCounts.products}</p>
                          </div>
                          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Mã kho (SKU)</p>
                            <p className="text-lg font-bold text-slate-900">{storageStats.tableCounts.inventory}</p>
                          </div>
                          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Đơn hàng</p>
                            <p className="text-lg font-bold text-slate-900">{storageStats.tableCounts.orders}</p>
                          </div>
                          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Khách hàng</p>
                            <p className="text-lg font-bold text-slate-900">{storageStats.tableCounts.customers}</p>
                          </div>
                          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Giao dịch</p>
                            <p className="text-lg font-bold text-slate-900">{storageStats.tableCounts.transactions}</p>
                          </div>
                          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Cập nhật lúc</p>
                            <p className="text-[10px] font-bold text-slate-600 mt-1">{new Date(storageStats.lastCheck).toLocaleTimeString('vi-VN')}</p>
                          </div>
                        </div>

                        <div className="pt-4 flex flex-col gap-3">
                          <button 
                            onClick={async () => {
                              const count = await optimizeStorage();
                              fetchStorageStats();
                              alert(`Đã tối ưu hóa ${count} đơn hàng cũ. Dung lượng lưu trữ đã được giảm bớt!`);
                            }}
                            className="w-full py-3 bg-slate-900 text-white rounded-2xl text-xs font-bold hover:bg-slate-800 transition-all flex items-center justify-center gap-2"
                          >
                            <RefreshCw size={14} />
                            Dọn dẹp & Tối ưu dung lượng
                          </button>
                          
                          <button 
                            onClick={async () => {
                              setIsReconciling(true);
                              const result = await reconcileInventoryWithProducts();
                              setIsReconciling(false);
                              fetchStorageStats();
                              alert(`Đồng bộ thành công! Đã tạo ${result.createdCount} mã kho mới và xóa ${result.deletedCount} mã rác.`);
                            }}
                            disabled={isReconciling}
                            className="w-full py-3 bg-pink-600 text-white rounded-2xl text-xs font-bold hover:bg-pink-700 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                          >
                            {isReconciling ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                            Kiểm tra & Đồng bộ Kho hàng
                          </button>
                          <p className="text-[10px] text-slate-400 text-center italic">
                            Hành động này sẽ chuyển đổi dữ liệu cũ sang định dạng nén và loại bỏ các thành phần rườm rà không cần thiết.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-center p-8">
                        <Loader2 size={32} className="animate-spin text-slate-200" />
                      </div>
                    )}
                  </div>

                  {/* Google Drive Section */}
                  <div className="p-8 bg-white rounded-3xl border border-slate-100 shadow-sm space-y-6">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                          <HardDrive size={20} />
                        </div>
                        <div>
                          <h4 className="font-bold text-slate-900">Đồng bộ Cloud Vĩnh viễn (Drive)</h4>
                          <p className="text-xs text-slate-500 italic">Bảo vệ 20 bản sao lưu gần nhất kể cả khi mất máy hoặc đổi thiết bị.</p>
                        </div>
                      </div>
                      <button 
                        onClick={handleDriveSync}
                        disabled={isDriveSyncing || auth.currentUser?.email !== 'trinhhoc279abc1@gmail.com'}
                        className="px-6 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold hover:bg-blue-700 transition-all flex items-center gap-2 shadow-lg shadow-blue-100 disabled:opacity-50"
                      >
                        {isDriveSyncing ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={14} />}
                        Đồng bộ Drive
                      </button>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-slate-400 pl-1">
                        <History size={14} />
                        <span className="text-[10px] font-black uppercase tracking-wider">Lịch sử 20 bản sao lưu gần nhất</span>
                      </div>
                      
                      {driveBackups.length > 0 ? (
                        <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                          {driveBackups.map((backup) => (
                            <div key={backup.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex items-center justify-between animate-in fade-in slide-in-from-top-2">
                              <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-white rounded-xl border border-slate-200 flex items-center justify-center text-blue-600 shadow-sm">
                                  <Database size={20} />
                                </div>
                                <div>
                                  <p className="text-sm font-bold text-slate-900">
                                    {backup.name.includes('_') ? backup.name.split('_').pop()?.replace('.json', '') : backup.name}
                                  </p>
                                  <div className="flex items-center gap-2">
                                    <p className="text-[10px] text-slate-500 font-medium">
                                      {new Date(backup.modifiedTime).toLocaleString('vi-VN')}
                                    </p>
                                    {backup.size && (
                                      <span className="text-[9px] bg-slate-200 text-slate-600 px-1.5 py-0.5 rounded font-bold">
                                        {(parseInt(backup.size) / 1024).toFixed(1)} KB
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <button 
                                onClick={() => handleDriveRestore(backup)}
                                disabled={isDriveSyncing}
                                className="px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg text-xs font-bold flex items-center gap-2 transition-all disabled:opacity-50"
                              >
                                {isDriveSyncing ? <Loader2 size={14} className="animate-spin" /> : <ChevronRight size={14} />}
                                Khôi phục
                              </button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="p-8 border-2 border-dashed border-slate-100 rounded-3xl text-center">
                          <p className="text-xs text-slate-400 italic">Chưa tìm thấy bản sao lưu nào trên Google Drive của bạn.</p>
                          <p className="text-[10px] text-slate-300 mt-1">Các bản sao lưu sẽ xuất hiện ở đây sau khi bạn đồng bộ.</p>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Backup Section */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-6 bg-indigo-50 rounded-2xl border border-indigo-100 flex flex-col justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-indigo-600 mb-2">
                          <Download size={18} />
                          <h4 className="font-bold">Sao lưu bằng tay</h4>
                        </div>
                        <p className="text-xs text-indigo-700">Tải toàn bộ dữ liệu của hệ thống về máy tính dưới định dạng tệp .xlsx hoặc .json để lưu trữ an toàn.</p>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <button 
                          onClick={async () => {
                            try {
                              await exportToExcel();
                            } catch (error) {
                              const errorMessage = error instanceof Error ? error.message : "Đã xảy ra lỗi không xác định.";
                              alert(errorMessage);
                            }
                          }}
                          className="py-2.5 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100 flex items-center justify-center gap-2"
                        >
                          <Database size={14} />
                          Tải .xlsx (Excel)
                        </button>
                        <button 
                          onClick={() => exportAllData()}
                          className="py-2.5 bg-white border border-indigo-200 text-indigo-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all font-mono"
                        >
                           Tải .json
                        </button>
                      </div>

                      <div className="pt-2">
                        <input
                          type="file"
                          ref={excelInputRef}
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            
                            if (confirm('Bạn có chắc chắn muốn khôi phục toàn bộ dữ liệu và hệ thống từ bản sao lưu này? Lưu ý: Hành động này sẽ ghi đè dữ liệu hiện tại.')) {
                              setIsRestoringExcel(true);
                              try {
                                const result = await importFromExcel(file);
                                alert(result.message);
                                window.location.reload();
                              } catch (err) {
                                const errorMessage = err instanceof Error ? err.message : "Đã xảy ra lỗi không xác định.";
                                alert(errorMessage);
                              } finally {
                                setIsRestoringExcel(false);
                                if (excelInputRef.current) excelInputRef.current.value = '';
                              }
                            }
                          }}
                          accept=".xlsx"
                          className="hidden"
                        />
                        <button 
                          onClick={() => excelInputRef.current?.click()}
                          disabled={isRestoringExcel}
                          className="w-full py-2.5 bg-white border-2 border-dashed border-indigo-200 text-indigo-600 rounded-xl text-xs font-black uppercase tracking-wider hover:border-indigo-600 hover:bg-indigo-50 transition-all flex items-center justify-center gap-2"
                        >
                          {isRestoringExcel ? (
                            <>
                              <Loader2 size={14} className="animate-spin" />
                              Đang khôi phục...
                            </>
                          ) : (
                            <>
                              <Upload size={14} />
                              Khôi phục từ tệp (.xlsx)
                            </>
                          )}
                        </button>
                        <p className="mt-2 text-[10px] text-slate-400 italic text-center">
                          Sử dụng bản sao lưu .xlsx để khôi phục cả dữ liệu và mã nguồn hệ thống.
                        </p>
                      </div>
                    </div>

                    <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-slate-600 mb-2">
                          <Upload size={18} />
                          <h4 className="font-bold">Khôi phục từ tệp</h4>
                        </div>
                        <p className="text-xs text-slate-500">Tải lên tệp sao lưu (.json) đã xuất trước đó để khôi phục lại dữ liệu của hệ thống.</p>
                      </div>
                      <label className="w-full py-2.5 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-900 hover:text-white transition-all shadow-sm cursor-pointer text-center">
                        {isImporting ? <Loader2 size={16} className="animate-spin mx-auto" /> : "Chọn tệp & Khôi phục"}
                        <input 
                          type="file" 
                          className="hidden" 
                          accept=".json"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            
                            const reader = new FileReader();
                            reader.onload = async (event) => {
                              const content = event.target?.result as string;
                              setIsImporting(true);
                              const success = await importAllData(content);
                              setIsImporting(false);
                              if (success) {
                                alert("Khôi phục thành công! Trang web sẽ tải lại dữ liệu mới.");
                              } else {
                                alert("Khôi phục thất bại. Định dạng tệp không đúng hoặc lỗi đường truyền.");
                              }
                            };
                            reader.readAsText(file);
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Auto Backup Toggle */}
                  <div className="p-6 bg-white rounded-2xl border border-slate-100 flex items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="p-2.5 bg-emerald-50 text-emerald-600 rounded-xl">
                        <History size={20} />
                      </div>
                      <div>
                        <h4 className="font-bold text-slate-900">Sao lưu tự động (Local)</h4>
                        <p className="text-xs text-slate-500">Tự động lưu bản sao tạm thời vào trình duyệt mỗi 5 phút.</p>
                      </div>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer"
                        checked={autoBackupEnabled}
                        onChange={() => setAutoBackupEnabled(!autoBackupEnabled)}
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-600 shadow-inner"></div>
                    </label>
                  </div>

                  <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h4 className="font-bold text-slate-900">Khôi phục dữ liệu mẫu</h4>
                      <p className="text-xs text-slate-500">Thêm lại các danh mục và sản phẩm mẫu ban đầu vào cơ sở dữ liệu nếu bảng hiện tại bị trống.</p>
                      <div className="pt-2 flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Trạng thái hiện tại:</span>
                        <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                          {MOCK_PRODUCTS.length} sản phẩm
                        </span>
                      </div>
                    </div>
                    <button 
                      onClick={async () => {
                        setIsRestoring(true);
                        const success = await restoreAllData();
                        setIsRestoring(false);
                        if (success) {
                          alert("Khôi phục dữ liệu mẫu thành công!");
                        } else {
                          alert("Khôi phục thất bại. Vui lòng kiểm tra kết nối hoặc hạn mức cloud (Quota).");
                        }
                      }}
                      disabled={isRestoring}
                      className="px-6 py-3 bg-slate-900 text-white rounded-xl text-sm font-bold flex items-center gap-2 hover:bg-slate-800 transition-all disabled:opacity-50"
                    >
                      {isRestoring ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                      Bắt đầu khôi phục
                    </button>
                  </div>

                  <div className="p-6 bg-rose-50 rounded-2xl border border-rose-100 space-y-4">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="text-rose-600 shrink-0" size={20} />
                      <div>
                        <h4 className="font-bold text-rose-900">Lưu ý về hạn mức Cloud (Quota)</h4>
                        <p className="text-sm text-rose-700 leading-relaxed mt-1">
                          Nếu bạn nhận được thông báo lỗi "Quota exceeded", nghĩa là hệ thống Cloud đang tạm thời khóa do vượt quá lượt sử dụng miễn phí trong ngày.
                        </p>
                        <ul className="text-xs text-rose-600 list-disc list-inside mt-3 space-y-1 font-medium">
                          <li>Hạn mức sẽ tự động khôi phục sau 24 giờ.</li>
                          <li>Nâng cấp lên gói Blaze trong Firebase Console để loại bỏ giới hạn này.</li>
                          <li>Dữ liệu cũ của bạn KHÔNG bị mất, chỉ tạm thời không thể truy cập.</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
