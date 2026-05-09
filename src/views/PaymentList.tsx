import React, { useState, useEffect } from 'react';
import { 
  Search, 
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
  RefreshCw,
  Printer
} from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';
import { MOCK_TRANSACTIONS, BANK_SETTINGS, DATA_CHANGE_EVENT, MOCK_ORDERS, addTransaction } from '../services/mockData';

import { Transaction } from '../types';

const generateTransactionId = (prefix: string) => `${prefix}${Date.now().toString().slice(-6)}`;

export const PaymentList: React.FC = () => {
  const [showQRModal, setShowQRModal] = useState(false);
  const [showCashModal, setShowCashModal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [paymentResult, setPaymentResult] = useState<{ link: string; qr: string } | null>(null);
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [copied, setCopied] = useState(false);
  
  // New States for real data
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentType, setPaymentType] = useState<Transaction['type']>('Thu tiền thuê');
  const [paymentMethod, setPaymentMethod] = useState<Transaction['method']>('Tiền mặt');
  const [paymentNote, setPaymentNote] = useState('');

  const [, setTick] = useState(0);

  useEffect(() => {
    const handleDataChange = () => {
      setTick(t => t + 1);
    };
    window.addEventListener(DATA_CHANGE_EVENT, handleDataChange);
    return () => window.removeEventListener(DATA_CHANGE_EVENT, handleDataChange);
  }, []);

  const handlePrint = (tx: Transaction) => {
    setSelectedTx(tx);
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const totalQR = MOCK_TRANSACTIONS.filter(t => t.method === 'QR Ngân hàng' && t.status === 'Thành công').reduce((acc, curr) => acc + curr.amount, 0);
  const totalCash = MOCK_TRANSACTIONS.filter(t => t.method === 'Tiền mặt' && t.status === 'Thành công').reduce((acc, curr) => acc + curr.amount, 0);
  const totalPending = MOCK_TRANSACTIONS.filter(t => t.status === 'Chờ thanh toán').reduce((acc, curr) => acc + curr.amount, 0);

  const handleGenerateQR = async () => {
    if (!selectedOrderId || paymentAmount <= 0) {
      alert("Vui lòng chọn đơn hàng và nhập số tiền");
      return;
    }
    
    setIsGenerating(true);
    try {
      const bankId = BANK_SETTINGS.bankName.toLowerCase().replace(/\s/g, '');
      const note = BANK_SETTINGS.transferNote || 'THANH TOAN DON HANG';
      const fullNote = `${note} ${selectedOrderId}`;
      
      setPaymentResult({
        link: `${BANK_SETTINGS.accountNumber} - ${BANK_SETTINGS.bankName.toUpperCase()}`,
        qr: `https://img.vietqr.io/image/${bankId}-${BANK_SETTINGS.accountNumber}-compact.png?amount=${paymentAmount}&addInfo=${encodeURIComponent(fullNote)}&accountName=${encodeURIComponent(BANK_SETTINGS.accountName)}`
      });
      
      // We don't save the transaction until the user confirms or we have real-time callback
      // For now, let's keep it as is, or we could create a "Pending" transaction
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSaveCashPayment = async () => {
    if (!selectedOrderId || paymentAmount === 0) {
      alert("Vui lòng nhập đầy đủ thông tin");
      return;
    }

    setIsSaving(true);
    try {
      const newTx: Transaction = {
        id: generateTransactionId('TX'),
        orderId: selectedOrderId,
        type: paymentType,
        amount: paymentAmount,
        method: paymentMethod,
        category: paymentType === 'Thu cọc' ? 'Tiền cọc' : 'Doanh thu thuê',
        description: paymentNote || `${paymentType} đơn hàng ${selectedOrderId}`,
        date: new Date().toLocaleString('vi-VN'),
        status: 'Thành công'
      };
      
      await addTransaction(newTx);
      setShowCashModal(false);
      resetModalFields();
    } catch (error) {
       console.error("Payment save failed:", error);
    } finally {
      setIsSaving(false);
    }
  };

  const resetModalFields = () => {
    setSelectedOrderId('');
    setPaymentAmount(0);
    setPaymentType('Thu tiền thuê');
    setPaymentNote('');
    setPaymentMethod('Tiền mặt');
  };

  const resetModal = () => {
    setShowQRModal(false);
    setPaymentResult(null);
    setIsGenerating(false);
    resetModalFields();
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
          <p className="text-slate-500 text-sm">Quản lý các giao dịch tiền thuê, tiền cọc và QR Ngân hàng.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setShowQRModal(true)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 shadow-sm shadow-indigo-200 flex items-center gap-2 transition-all active:scale-95"
          >
            <QrCode size={18} />
            Mã QR Ngân hàng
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
          <p className="text-xs text-slate-500 font-medium mb-1">Doanh thu QR Ngân hàng</p>
          <h3 className="text-2xl font-bold text-indigo-600">{formatCurrency(totalQR)}</h3>
          <div className="mt-2 flex items-center gap-1 text-[10px] text-slate-400 font-medium">
            <span>Tháng này</span>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-xs text-slate-500 font-medium mb-1">Tiền mặt tại quầy</p>
          <h3 className="text-2xl font-bold text-slate-900">{formatCurrency(totalCash)}</h3>
          <div className="mt-2 flex items-center gap-1 text-[10px] text-slate-400 font-medium">
            <span>Tháng này</span>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-xs text-slate-500 font-medium mb-1">Đang chờ thanh toán</p>
          <h3 className="text-2xl font-bold text-amber-600">{formatCurrency(totalPending)}</h3>
          <div className="mt-2 flex items-center gap-1 text-[10px] text-amber-500 font-medium">
            <span>{MOCK_TRANSACTIONS.filter(t => t.status === 'Chờ thanh toán').length} giao dịch đang chờ</span>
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
            <option>QR Ngân hàng</option>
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
              {MOCK_TRANSACTIONS.length > 0 ? MOCK_TRANSACTIONS.map((tx) => (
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
                      {tx.method === 'QR Ngân hàng' ? (
                        <div className="flex items-center gap-1.5 px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[10px] font-bold border border-indigo-100">
                          <QrCode size={10} />
                          QR Bank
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
                    <div className="flex items-center justify-end gap-1">
                      <button 
                        onClick={() => handlePrint(tx)}
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                        title="In biên lai"
                      >
                        <Printer size={16} />
                      </button>
                      <button className="p-2 text-slate-400 hover:text-pink-600 hover:bg-pink-50 rounded-lg transition-all">
                        <ExternalLink size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    <CreditCard size={32} className="mx-auto mb-2 opacity-20" />
                    <p className="text-sm">Chưa có giao dịch nào</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bank QR Modal */}
      {showQRModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 bg-indigo-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                  <QrCode size={24} />
                </div>
                <div>
                  <h3 className="font-bold">Mã QR Thanh toán</h3>
                  <p className="text-xs text-indigo-100">Tài khoản ngân hàng Tiệm Nhà Mị</p>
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
                      <select 
                        value={selectedOrderId}
                        onChange={e => {
                          const order = MOCK_ORDERS.find(o => o.id === e.target.value);
                          if (order) {
                            setSelectedOrderId(order.id);
                            setPaymentAmount(order.grandTotal);
                          }
                        }}
                        className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="">Chọn đơn hàng...</option>
                        {MOCK_ORDERS.filter(o => o.status !== 'Đã hủy' && o.status !== 'Hoàn tất').map(o => (
                          <option key={o.id} value={o.id}>{o.id} - {o.customerName}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Loại giao dịch</label>
                      <div className="grid grid-cols-2 gap-3">
                        <button 
                          onClick={() => setPaymentType('Thu cọc')}
                          className={cn(
                            "px-4 py-3 rounded-xl text-xs font-bold transition-all",
                            paymentType === 'Thu cọc' ? "bg-indigo-50 border border-indigo-200 text-indigo-600" : "bg-slate-50 border border-transparent text-slate-600 hover:bg-slate-100"
                          )}
                        >
                          Thu cọc
                        </button>
                        <button 
                          onClick={() => setPaymentType('Thu tiền thuê')}
                          className={cn(
                            "px-4 py-3 rounded-xl text-xs font-bold transition-all",
                            paymentType === 'Thu tiền thuê' ? "bg-indigo-50 border border-indigo-200 text-indigo-600" : "bg-slate-50 border border-transparent text-slate-600 hover:bg-slate-100"
                          )}
                        >
                          Tiền thuê
                        </button>
                      </div>
                    </div>
                    <div>
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Số tiền thanh toán</label>
                      <div className="relative">
                        <input 
                          type="number" 
                          value={paymentAmount}
                          onChange={e => setPaymentAmount(Number(e.target.value))}
                          className="w-full pl-4 pr-12 py-3 bg-slate-50 border-none rounded-xl text-lg font-bold text-slate-900 focus:ring-2 focus:ring-indigo-500"
                        />
                        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">đ</span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-indigo-50 rounded-2xl border border-indigo-100">
                    <p className="text-[10px] text-indigo-600 font-medium leading-relaxed">
                      Hệ thống sẽ tạo mã QR VietQR tương ứng với số tiền đơn hàng. Khách hàng có thể quét để chuyển khoản nhanh.
                    </p>
                  </div>

                  <button 
                    onClick={handleGenerateQR}
                    disabled={isGenerating}
                    className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 size={18} className="animate-spin" />
                        Đang tạo mã QR...
                      </>
                    ) : (
                      <>
                        Hiện mã QR Thanh toán
                        <ArrowRight size={18} />
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <div className="space-y-6 text-center animate-in zoom-in-95 duration-300">
                  <div className="bg-white p-4 rounded-3xl border-4 border-slate-900 inline-block mx-auto">
                    <img 
                      src={paymentResult.qr} 
                      alt="QR Code" 
                      className="w-56 h-auto mx-auto"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  
                  <div className="space-y-1">
                    <h4 className="font-bold text-slate-900 uppercase">TIỆM NHÀ MỊ</h4>
                    <p className="text-xs text-indigo-600 font-bold uppercase">{BANK_SETTINGS.bankName.toUpperCase()} - {BANK_SETTINGS.accountNumber}</p>
                    <p className="text-[10px] text-slate-500">Vui lòng kiểm tra kỹ số tiền và nội dung trước khi chuyển</p>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="flex-1 text-left">
                        <p className="text-[8px] text-slate-400 font-bold uppercase">Nội dung chuyển khoản</p>
                        <p className="text-xs font-bold text-slate-900">
                          {BANK_SETTINGS.transferNote || 'THANH TOAN DON HANG'} DT20260421001
                        </p>
                      </div>
                      <button 
                        onClick={async () => {
                          const note = `${BANK_SETTINGS.transferNote || 'THANH TOAN DON HANG'} DT20260421001`;
                          try {
                            await navigator.clipboard.writeText(note);
                          } catch (err) {
                            console.warn("Clipboard restricted", err);
                          }
                          setCopied(true);
                          setTimeout(() => setCopied(false), 2000);
                        }}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                      >
                        {copied ? <Check size={16} /> : <Copy size={16} />}
                      </button>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-3">
                      <button 
                        onClick={() => setPaymentResult(null)}
                        className="flex items-center justify-center gap-2 py-3 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition-all"
                      >
                        Quay lại
                        <RefreshCw size={14} />
                      </button>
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
                  <select 
                    value={selectedOrderId}
                    onChange={e => setSelectedOrderId(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500"
                  >
                    <option value="">Chọn đơn hàng...</option>
                    {MOCK_ORDERS.filter(o => o.status !== 'Đã hủy' && o.status !== 'Hoàn tất').map(o => (
                      <option key={o.id} value={o.id}>{o.id} - {o.customerName}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Loại giao dịch</label>
                  <select 
                    value={paymentType}
                    onChange={e => setPaymentType(e.target.value as Transaction['type'])}
                    className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500"
                  >
                    <option value="Thu cọc">Thu cọc</option>
                    <option value="Thu tiền thuê">Thu tiền thuê</option>
                    <option value="Thu phụ thu">Thu phụ thu</option>
                    <option value="Hoàn cọc">Hoàn cọc</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Hình thức</label>
                  <select 
                    value={paymentMethod}
                    onChange={e => setPaymentMethod(e.target.value as Transaction['method'])}
                    className="w-full px-4 py-3 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-pink-500"
                  >
                    <option value="Tiền mặt">Tiền mặt</option>
                    <option value="Chuyển khoản">Chuyển khoản</option>
                    <option value="QR Ngân hàng">QR Bank</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Số tiền</label>
                  <div className="relative">
                    <input 
                      type="number" 
                      value={paymentAmount}
                      onChange={e => setPaymentAmount(Number(e.target.value))}
                      placeholder="0"
                      className="w-full pl-4 pr-12 py-3 bg-slate-50 border-none rounded-xl text-lg font-bold text-slate-900 focus:ring-2 focus:ring-pink-500"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">đ</span>
                  </div>
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5 block">Ghi chú</label>
                  <textarea 
                    value={paymentNote}
                    onChange={e => setPaymentNote(e.target.value)}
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
      {/* ... rest of PaymentList ... */}
      
      {/* Receipt Print Template */}
      {selectedTx && (
        <div className="print-only p-8 text-black bg-white font-sans">
          <div className="text-center space-y-2 mb-8">
            <h1 className="text-xl font-black uppercase tracking-widest">TIỆM NHÀ MỊ</h1>
            <p className="text-[10px] font-medium tracking-wider">BIÊN LAI THANH TOÁN</p>
            <div className="h-px bg-slate-200 w-16 mx-auto my-3"></div>
          </div>

          <div className="space-y-4 mb-8">
            <div className="flex justify-between items-center italic">
              <span className="text-xs text-slate-500 font-medium">Bên trả:</span>
              <span className="text-sm font-bold">Quý khách hàng của {selectedTx.orderId}</span>
            </div>
            <div className="flex justify-between items-center italic">
              <span className="text-xs text-slate-500 font-medium">Mã giao dịch:</span>
              <span className="text-xs font-mono">{selectedTx.id}</span>
            </div>
            <div className="flex justify-between items-center italic">
              <span className="text-xs text-slate-500 font-medium">Ngày giờ:</span>
              <span className="text-xs">{selectedTx.date}</span>
            </div>
            <div className="flex justify-between items-center italic">
              <span className="text-xs text-slate-500 font-medium">Phương thức:</span>
              <span className="text-xs">{selectedTx.method}</span>
            </div>
            <div className="flex justify-between items-center italic">
              <span className="text-xs text-slate-500 font-medium">Nội dung:</span>
              <span className="text-xs font-bold">{selectedTx.type}</span>
            </div>
          </div>

          <div className="bg-slate-50 p-6 rounded-2xl border-2 border-slate-900 border-dashed text-center mb-8">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">Số tiền đã {selectedTx.amount < 0 ? 'Hoàn' : 'Thu'}</p>
            <p className="text-3xl font-black text-slate-900 leading-none py-2">{formatCurrency(Math.abs(selectedTx.amount))}</p>
            <p className="text-[10px] text-emerald-600 font-bold uppercase mt-1 tracking-wider">
              {selectedTx.status === 'Thành công' ? 'Giao dịch thành công' : selectedTx.status}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-12 text-center text-xs mb-10 italic">
            <div className="space-y-12">
              <p className="font-bold uppercase italic">Người nộp tiền</p>
              <p className="text-[8px] text-slate-400 italic">(Ký và ghi rõ họ tên)</p>
            </div>
            <div className="space-y-12">
              <p className="font-bold uppercase italic">Thủ quỹ</p>
              <p className="font-bold italic">Admin Mị</p>
            </div>
          </div>

          <div className="text-center pt-6 border-t border-slate-100 italic">
            <p className="text-xs font-bold italic">Cảm ơn quý khách!</p>
            <p className="text-[9px] text-slate-500 mt-1 italic">Tiệm Nhà Mị - Trang phục & Phụ kiện cao cấp</p>
          </div>
        </div>
      )}
    </div>
  );
};
