import React, { useEffect, useRef } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { X } from 'lucide-react';

interface QRScannerProps {
  onScanSuccess: (decodedText: string) => void;
  onClose: () => void;
  title?: string;
}

export const QRScanner: React.FC<QRScannerProps> = ({ onScanSuccess, onClose, title = "Quét mã QR" }) => {
  const scannerRef = useRef<Html5QrcodeScanner | null>(null);

  useEffect(() => {
    scannerRef.current = new Html5QrcodeScanner(
      "qr-reader",
      { 
        fps: 10, 
        qrbox: { width: 250, height: 250 },
        aspectRatio: 1.0
      },
      /* verbose= */ false
    );

    scannerRef.current.render(
      (decodedText) => {
        onScanSuccess(decodedText);
        if (scannerRef.current) {
          scannerRef.current.clear().catch(error => {
            console.error("Failed to clear scanner", error);
          });
        }
      },
      () => {
        // errorMessage is ignored
      }
    );

    return () => {
      if (scannerRef.current) {
        scannerRef.current.clear().catch(error => {
          console.error("Failed to clear scanner on unmount", error);
        });
      }
    };
  }, [onScanSuccess]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center">
              <div className="w-6 h-6 border-2 border-white rounded-sm relative">
                <div className="absolute top-1 left-1 w-1 h-1 bg-white"></div>
                <div className="absolute top-1 right-1 w-1 h-1 bg-white"></div>
                <div className="absolute bottom-1 left-1 w-1 h-1 bg-white"></div>
              </div>
            </div>
            <div>
              <h3 className="font-bold">{title}</h3>
              <p className="text-xs text-slate-400">Đưa mã QR vào khung hình để quét</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>
        <div className="p-6">
          <div id="qr-reader" className="w-full overflow-hidden rounded-2xl border-2 border-slate-100"></div>
          
          <div className="mt-6 space-y-4">
            <div className="relative">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-slate-400 font-bold">Hoặc nhập mã nhanh</span>
              </div>
            </div>

            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="Nhập mã SKU (VD: ADCT-HONG-S-01)"
                id="simulated-sku"
                className="flex-1 px-4 py-2 bg-slate-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-slate-900 transition-all"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const val = (e.target as HTMLInputElement).value;
                    if (val) onScanSuccess(val);
                  }
                }}
              />
              <button 
                onClick={() => {
                  const input = document.getElementById('simulated-sku') as HTMLInputElement;
                  if (input.value) onScanSuccess(input.value);
                }}
                className="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all"
              >
                Xác nhận
              </button>
            </div>

            <p className="text-[10px] text-slate-500 text-center leading-relaxed">
              Trong môi trường xem trước, nếu camera không khả dụng, bạn có thể nhập mã SKU trực tiếp để giả lập quá trình quét mã QR.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
