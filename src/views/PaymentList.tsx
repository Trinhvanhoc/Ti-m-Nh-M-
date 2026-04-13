import React, { useState } from 'react';
import { 
  Search, 
  Filter, 
  Plus, 
  CreditCard, 
  ExternalLink, 
  CheckCircle2, 
  Clock, 
  XCircle,
  QrCode,
  ArrowRight,
  Copy,
  Check,
  Loader2,
  RefreshCw
} from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';

interface Transaction {
  id: string;
  orderId: string;
  type: 'Thu cọc' | 'Thu tiền thuê' | 'Thu phụ thu' | 'Hoàn cọc';
  amount: number;
  method: 'Tiền mặt' | 'Chuyển khoản' | 'payOS';
  status: 'Chờ thanh toán' | 'Thành công' | 'Thất bại' | 'Đã hoàn';
  date: string;
  reference?: string;
}

const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 'TT001',
    orderId: 'DT20260402001',
    type: 'Thu cọc',
    amount: 250000,
    method: 'payOS',
    status: 'Thành công',
    date: '2026-04-02 10:30',
    reference: 'PAYOS-123456'
  },
  {
    id: 'TT002',
    orderId: 'DT20260402002',
    type: 'Thu tiền thuê',
    amount: 270000,
    method: 'Tiền mặt',
    status: 'Thành công',
    date: '2026-04-01 15:00'
  },
  {
    id: 'TT003',
    orderId: 'DT20260402001',
    type: 'Thu tiền thuê',
    amount: 180000,
    method: 'payOS',
    status: 'Chờ thanh toán',
    date: '2026-04-05 09:00'
  }
];

export const PaymentList: React.FC = () => {
  const [showPayOSModal, setShowPayOSModal] = useState(false);
  const [showCashModal, setShowCashModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [paymentResult, setPaymentResult] = useState<{ link: string; qr: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const handleGenerateLink = () => {
    setIsGenerating(true);
    // Simulate API call to payOS
    setTimeout(() => {
      setPaymentResult({
        link: 'https://pay.payos.vn/web/124c33293c934a85be5b7f8761a27a07',
        qr: 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=https://pay.payos.vn/web/124c33293c934a85be5b7f8761a27a07'
      });
      setIsGenerating(false);
    }, 1500);
  };

  const handleSaveCashPayment = () => {
    setIsSaving(true);
    setTimeout(() => {
      setIsSaving(false);
      setShowCashModal(false);
      // In a real app, we would update the transaction list here
    }, 1000);
  };

  const handleCopy = () => {
    if (paymentResult) {
      navigator.clipboard.writeText(paymentResult.link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const resetModal = () => {
    setShowPayOSModal(false);
    setPaymentResult(null);
    setIsGenerating(false);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'Thành công': return <CheckCircle2 size={14} className="text-emerald-500" />;
      case 'Chờ thanh toán': return <Clock size={14} className="text-amber-500" />;
      case 'Thất bại': return <XCircle size={14} className="text-rose-500" />;
      default: return null;
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'Thành công': return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'Chờ thanh toán': return 'bg-amber-50 text-amber-700 border-amber-100';
      case 'Thất bại': return 'bg-rose-50 text-rose-700 border-rose-100';
      default: return 'bg-slate-50 text-slate-700 border-slate-100';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Lịch sử thanh toán</h2>
          <p className="text-slate-500 text-sm">Quản lý các giao dịch tiền thuê, tiền cọc và tích hợp payOS.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setShowPayOSModal(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 shadow-sm shadow-indigo-200 flex items-center gap-2 transition-all active:scale-95"
          >
            <QrCode size={18} />
            Tạo link payOS
          </button>
          <button 
            onClick={() => setShowCashModal(true)}
            className="px-4 py-2 bg-pink-600 text-white rounded-xl text-sm font-medium hover:bg-pink-700 shadow-sm shadow-pink-200 flex items-center gap-2 transition-all active:scale-95"
          >
            <Plus size={18} />
            Ghi nhận tiền mặt
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-xs text-slate-500 font-medium mb-1">Doanh thu qua payOS</p>
          <h3 className="text-2xl font-bold text-indigo-600">{formatCurrency(12500000)}</h3>
          <div className="mt-2 flex items-center gap-1 text-[10px] text-emerald-600 font-bold">
            <TrendingUp size={12} />
            <span>+15% so với tháng trước</span>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-xs text-slate-500 font-medium mb-1">Tiền mặt tại quầy</p>
          <h3 className="text-2xl font-bold text-slate-900">{formatCurrency(8400000)}</h3>
          <div className="mt-2 flex items-center gap-1 text-[10px] text-slate-400 font-medium">
            <span>Chiếm 40% tổng doanh thu</span>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-xs text-slate-500 font-medium mb-1">Đang chờ thanh toán</p>
          <h3 className="text-2xl font-bold text-amber-600">{formatCurrency(1200000)}</h3>
          <div className="mt-2 flex items-center gap-1 text-[10px] text-amber-500 font-medium">
            <span>3 giao dịch payOS đang chờ</span>
          </div>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-wrap items-center gap-4">
        <div className="flex-1 min-w-[300px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input 
            type="text" 
            placeholder="Tìm theo mã đơn, mã giao dịch..." 
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 transition-all"
          />
        </div>
        <div className="flex items-center gap-2">
          <select className="bg-slate-50 border-none rounded-xl text-sm font-medium text-slate-600 focus:ring-2 focus:ring-pink-500">
            <option>Tất cả phương thức</option>
            <option>payOS</option>
            <option>Tiền mặt</option>
            <option>Chuyển khoản</option>
          </select>
          <select className="bg-slate-50 border-none rounded-xl text-sm font-medium text-slate-600 focus:ring-2 focus:ring-pink-500">
            <option>Tất cả trạng thái</option>
            <option>Thành công</option>
            <option>Chờ thanh toán</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Giao dịch</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Đơn thuê</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Loại</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Số tiền</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Phương thức</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Trạng thái</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {MOCK_TRANSACTIONS.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-900">{tx.id}</span>
                      <span className="text-[10px] text-slate-400">{tx.date}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-medium text-slate-600">{tx.orderId}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-xs font-medium text-slate-700">{tx.type}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "text-sm font-bold",
                      tx.amount < 0 ? "text-rose-600" : "text-slate-900"
                    )}>
                      {formatCurrency(tx.amount)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      {tx.method === 'payOS' ? (
                        <div className="flex items-center gap-1.5 px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[10px] font-bold border border-indigo-100">
                          <QrCode size={10} />
                          payOS
                        </div>
                      ) : (
                        <span className="text-xs text-slate-600 font-medium">{tx.method}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className={cn(
                      "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border",
                      getStatusClass(tx.status)
                    )}>
                      {getStatusIcon(tx.status)}
                      {tx.status}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button className="p-2 text-slate-400 hover:text-pink-600 hover:bg-pink-50 rounded-lg transition-all">
                      <ExternalLink size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* PayOS Modal Simulation */}
      {showPayOSModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 bg-indigo-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <QrCode size={24} />
                </div>
                <div>
                  <h3 className="font-bold">Link thanh toán payOS</h3>
                  <p className="text-xs text-indigo-100">Tích hợp thanh toán QR & Chuyển khoản</p>
                </div>
              </div>
              <button 
                onClick={resetModal}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
              >
                <XCircle size={20} />
              </button>
            </div>
            
            <div className="p-8">
              {!paymentResult ? (
                <div className="space-y-6">
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Chọn đơn thuê</label>
                      <select className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-indigo-500">
                        <option>DT20260402001 - Nguyễn Thị Lan</option>
                        <option>DT20260402003 - Lê Hoa</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Loại giao dịch</label>
                      <div className="grid grid-cols-2 gap-3">
                        <button className="px-4 py-3 bg-indigo-50 border border-indigo-200 text-indigo-600 rounded-xl text-xs font-bold">Thu cọc</button>
                        <button className="px-4 py-3 bg-slate-50 border border-transparent text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-100">Tiền thuê</button>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Số tiền thanh toán</label>
                      <div className="relative">
                        <input 
                          type="text" 
                          value="250.000" 
                          readOnly
                          className="w-full pl-4 pr-12 py-3 bg-slate-50 border-none rounded-xl text-lg font-bold text-slate-900"
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">đ</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                    <p className="text-[10px] text-indigo-600 font-medium leading-relaxed">
                      Hệ thống sẽ tạo một link thanh toán duy nhất qua payOS. Khách hàng có thể quét mã QR từ bất kỳ ứng dụng ngân hàng nào để hoàn tất.
                    </p>
                  </div>

                  <button 
                    onClick={handleGenerateLink}
                    disabled={isGenerating}
                    className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        Đang tạo link...
                      </>
                    ) : (
                      <>
                        Tạo Link Thanh Toán
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="space-y-6 text-center animate-in zoom-in-95 duration-300">
                  <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 inline-block mx-auto">
                    <img 
                      src={paymentResult.qr} 
                      alt="QR Code" 
                      className="w-48 h-48 mx-auto rounded-xl shadow-sm"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <h4 className="font-bold text-slate-900">Quét mã để thanh toán</h4>
                    <p className="text-xs text-slate-500">Sử dụng ứng dụng Ngân hàng hoặc Ví điện tử</p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <input 
                        type="text" 
                        value={paymentResult.link} 
                        readOnly
                        className="flex-1 bg-transparent border-none text-[10px] text-slate-500 font-medium focus:ring-0"
                      />
                      <button 
                        onClick={handleCopy}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      >
                        {copied ? <Check size={16} /> : <Copy size={16} />}
                      </button>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <a 
                        href={paymentResult.link} 
                        target="_blank" 
                        rel="noreferrer"
                        className="flex items-center justify-center gap-2 py-3 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all"
                      >
                        Mở link
                        <ExternalLink size={14} />
                      </a>
                      <button 
                        onClick={() => setPaymentResult(null)}
                        className="flex items-center justify-center gap-2 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-50 transition-all"
                      >
                        Tạo lại
                        <RefreshCw size={14} />
                      </button>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-center gap-2 text-[10px] text-amber-600 font-bold">
                      <Clock size={12} />
                      <span>Link có hiệu lực trong 15 phút</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Cash Payment Modal Simulation */}
      {showCashModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 bg-pink-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <Plus size={24} />
                </div>
                <div>
                  <h3 className="font-bold">Ghi nhận tiền mặt</h3>
                  <p className="text-xs text-pink-100">Ghi nhận giao dịch trực tiếp tại quầy</p>
                </div>
              </div>
              <button 
                onClick={() => setShowCashModal(false)}
                className="p-2 hover:bg-white/10 rounded-full transition-colors"
              >
                <XCircle size={20} />
              </button>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Chọn đơn thuê</label>
                  <select className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500">
                    <option>DT20260402001 - Nguyễn Thị Lan</option>
                    <option>DT20260402002 - Trần Thị Mai</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Loại giao dịch</label>
                  <select className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500">
                    <option>Thu cọc</option>
                    <option>Thu tiền thuê</option>
                    <option>Thu phụ thu</option>
                    <option>Hoàn cọc</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Số tiền</label>
                  <div className="relative">
                    <input 
                      type="number" 
                      placeholder="0"
                      className="w-full pl-4 pr-12 py-3 bg-slate-50 border-none rounded-xl text-lg font-bold text-slate-900 focus:ring-2 focus:ring-pink-500"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">đ</span>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Ghi chú</label>
                  <textarea 
                    placeholder="Nhập ghi chú nếu có..."
                    className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500 min-h-[80px]"
                  ></textarea>
                </div>
              </div>

              <button 
                onClick={handleSaveCashPayment}
                disabled={isSaving}
                className="w-full py-4 bg-pink-600 text-white rounded-2xl font-bold shadow-lg shadow-pink-200 hover:bg-pink-700 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {isSaving ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    Đang lưu...
                  </>
                ) : (
                  <>
                    Xác nhận thu tiền
                    <CheckCircle2 size={18} />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const TrendingUp = ({ size, className }: { size: number, className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width={size} 
    height={size} 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>
  </svg>
);
