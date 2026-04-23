import React, { useState, useRef } from 'react';
import { 
  X, 
  Upload, 
  FileText, 
  Loader2, 
  Table as TableIcon,
  Sparkles,
  Save,
  Trash2,
  AlertCircle,
  Info,
  CheckCircle2
} from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";
import { MOCK_PRODUCTS, MOCK_INVENTORY } from '../services/mockData';
import { cn } from '../lib/utils';

interface ExtractedProduct {
  name: string;
  category: string;
  color: string;
  size: string;
  rentalPrice: number;
  salePrice: number;
  deposit: number;
  quantity: number;
}

interface BulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (products: ExtractedProduct[]) => void;
}

export const BulkImportModal: React.FC<BulkImportModalProps> = ({ 
  isOpen, 
  onClose,
  onSuccess 
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [extractedData, setExtractedData] = useState<ExtractedProduct[]>([]);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError(null);
      if (selectedFile.type.startsWith('image/')) {
        const url = URL.createObjectURL(selectedFile);
        setPreviewUrl(url);
      } else {
        setPreviewUrl(null);
      }
    }
  };

  const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = (error) => reject(error);
    });
  };

  const analyzeWithAI = async () => {
    if (!file) return;

    setIsAnalyzing(true);
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const base64Data = await fileToBase64(file);

      const prompt = `
        Bạn là một chuyên gia quản lý kho trang phục. 
        Hãy phân tích hình ảnh hóa đơn hoặc tài liệu này và trích xuất danh sách các sản phẩm/trang phục.
        Đối với mỗi sản phẩm, hãy tìm:
        - Tên sản phẩm (name)
        - Loại sản phẩm (category - ví dụ: Áo dài, Váy, Cổ phục)
        - Màu sắc (color)
        - Kích thước (size)
        - Giá thuê (rentalPrice - số nguyên)
        - Giá bán (salePrice - số nguyên, nếu không có hãy để 0)
        - Tiền cọc (deposit - số nguyên, nếu không có hãy ước tính khoảng 1.5 lần giá thuê)
        - Số lượng (quantity - số nguyên)

        Trả về kết quả dưới dạng mảng JSON.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              { inlineData: { data: base64Data, mimeType: file.type } },
              { text: prompt }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                category: { type: Type.STRING },
                color: { type: Type.STRING },
                size: { type: Type.STRING },
                rentalPrice: { type: Type.NUMBER },
                salePrice: { type: Type.NUMBER },
                deposit: { type: Type.NUMBER },
                quantity: { type: Type.NUMBER }
              },
              required: ["name", "category", "rentalPrice", "quantity"]
            }
          }
        }
      });

      const data = JSON.parse(response.text || "[]");
      setExtractedData(data);
    } catch (err) {
      console.error("AI Analysis Error:", err);
      setError("Không thể phân tích tệp này. Vui lòng thử lại hoặc nhập thủ công.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSave = () => {
    setIsSaving(true);
    setIsSaving(false);
    onSuccess?.(extractedData);
    onClose();
    // Reset state
    setFile(null);
    setPreviewUrl(null);
    setExtractedData([]);
  };

  const removeRow = (index: number) => {
    setExtractedData(prev => prev.filter((_, i) => i !== index));
  };

  const updateRow = (index: number, field: keyof ExtractedProduct, value: string | number) => {
    setExtractedData(prev => {
      const newData = [...prev];
      newData[index] = { ...newData[index], [field]: value } as ExtractedProduct;
      return newData;
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-6 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-pink-500 rounded-xl flex items-center justify-center shadow-lg shadow-pink-500/20">
              <Upload size={22} />
            </div>
            <div>
              <h3 className="font-bold text-lg">Nhập hàng hàng loạt bằng AI</h3>
              <p className="text-xs text-slate-400">Hỗ trợ hình ảnh hóa đơn, PDF, Excel, Word</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden flex flex-col md:flex-row">
          {/* Left Side: Upload & Preview */}
          <div className="w-full md:w-80 border-r border-slate-100 p-6 flex flex-col gap-4 bg-slate-50/50">
            <div 
              onClick={() => fileInputRef.current?.click()}
              className={cn(
                "flex-1 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-3 cursor-pointer transition-all p-4 text-center",
                file ? "border-pink-200 bg-pink-50/30" : "border-slate-200 hover:border-pink-300 hover:bg-pink-50/30"
              )}
            >
              <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden"
                accept="image/*,.pdf,.xlsx,.docx"
              />
              
              {previewUrl ? (
                <img src={previewUrl} alt="Preview" className="w-full h-full object-contain rounded-lg" referrerPolicy="no-referrer" />
              ) : file ? (
                <div className="flex flex-col items-center gap-2">
                  <FileText size={48} className="text-pink-500" />
                  <p className="text-xs font-bold text-slate-700 truncate max-w-[200px]">{file.name}</p>
                </div>
              ) : (
                <>
                  <div className="p-3 bg-white rounded-full shadow-sm">
                    <Upload size={24} className="text-slate-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-700">Chọn hoặc kéo tệp</p>
                    <p className="text-[10px] text-slate-400 mt-1">Hóa đơn, Excel, PDF...</p>
                  </div>
                </>
              )}
            </div>

            <button 
              onClick={analyzeWithAI}
              disabled={!file || isAnalyzing}
              className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-slate-800 transition-all disabled:opacity-50 shadow-lg shadow-slate-200"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Đang phân tích...
                </>
              ) : (
                <>
                  <Sparkles size={18} className="text-pink-400" />
                  Phân tích bằng AI
                </>
              )}
            </button>

            {error && (
              <div className="p-3 bg-rose-50 text-rose-600 rounded-xl text-[10px] font-bold flex items-start gap-2 border border-rose-100">
                <AlertCircle size={14} className="shrink-0" />
                {error}
              </div>
            )}
          </div>

          {/* Right Side: Results Table */}
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="p-4 border-b border-slate-100 bg-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 text-slate-500">
                <TableIcon size={16} />
                <span className="text-xs font-bold uppercase tracking-wider">Kết quả trích xuất ({extractedData.length})</span>
              </div>
              {extractedData.length > 0 && (
                <p className="text-[10px] text-slate-400 italic">* Vui lòng kiểm tra lại thông tin trước khi lưu</p>
              )}
            </div>

            <div className="flex-1 overflow-auto p-4">
              {extractedData.length > 0 ? (
                <table className="w-full text-sm border-collapse">
                  <thead className="sticky top-0 bg-white z-10">
                    <tr className="bg-slate-50">
                      <th className="px-3 py-2 text-left text-[10px] font-bold text-slate-500 uppercase">Sản phẩm</th>
                      <th className="px-3 py-2 text-left text-[10px] font-bold text-slate-500 uppercase">Loại</th>
                      <th className="px-3 py-2 text-center text-[10px] font-bold text-slate-500 uppercase">Màu/Size</th>
                      <th className="px-3 py-2 text-right text-[10px] font-bold text-slate-500 uppercase">Giá thuê</th>
                      <th className="px-3 py-2 text-right text-[10px] font-bold text-slate-500 uppercase">SL</th>
                      <th className="px-3 py-2 text-center text-[10px] font-bold text-slate-500 uppercase">Xóa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {extractedData.map((item, idx) => {
                      const existingProduct = MOCK_PRODUCTS.find(p => p.name.toLowerCase() === item.name.toLowerCase() && !p.deletedAt);
                      const isExistingSku = existingProduct && MOCK_INVENTORY.some(inv => 
                        inv.productId === existingProduct.id && 
                        inv.color.toLowerCase() === item.color.toLowerCase() && 
                        inv.size.toLowerCase() === item.size.toLowerCase()
                      );

                      return (
                        <tr key={idx} className="hover:bg-slate-50/50 transition-colors group">
                          <td className="px-3 py-2">
                            <div className="flex flex-col gap-0.5">
                              <input 
                                type="text" 
                                value={item.name}
                                onChange={(e) => updateRow(idx, 'name', e.target.value)}
                                className="w-full bg-transparent border-none p-0 text-sm font-bold text-slate-900 focus:ring-0"
                              />
                              {existingProduct && (
                                <div className="flex items-center gap-1">
                                  <span className="text-[8px] font-bold px-1.5 py-0.5 bg-blue-50 text-blue-600 rounded flex items-center gap-0.5 whitespace-nowrap">
                                    <Info size={8} />
                                    Mẫu đã tồn tại
                                  </span>
                                  {isExistingSku && (
                                    <span className="text-[8px] font-bold px-1.5 py-0.5 bg-emerald-50 text-emerald-600 rounded flex items-center gap-0.5 whitespace-nowrap">
                                      <CheckCircle2 size={8} />
                                      SKU cộng dồn SL
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </td>
                        <td className="px-3 py-2">
                          <input 
                            type="text" 
                            value={item.category}
                            onChange={(e) => updateRow(idx, 'category', e.target.value)}
                            className="w-full bg-transparent border-none p-0 text-xs text-slate-500 focus:ring-0"
                          />
                        </td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-1 justify-center">
                            <input 
                              type="text" 
                              value={item.color}
                              onChange={(e) => updateRow(idx, 'color', e.target.value)}
                              className="w-12 bg-slate-50 border-none rounded px-1 py-0.5 text-[10px] text-center focus:ring-1 focus:ring-pink-500"
                            />
                            <span className="text-slate-300">/</span>
                            <input 
                              type="text" 
                              value={item.size}
                              onChange={(e) => updateRow(idx, 'size', e.target.value)}
                              className="w-8 bg-slate-50 border-none rounded px-1 py-0.5 text-[10px] text-center focus:ring-1 focus:ring-pink-500"
                            />
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right">
                          <input 
                            type="number" 
                            value={item.rentalPrice}
                            onChange={(e) => updateRow(idx, 'rentalPrice', Number(e.target.value))}
                            className="w-20 bg-transparent border-none p-0 text-sm font-bold text-pink-600 text-right focus:ring-0"
                          />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <input 
                            type="number" 
                            value={item.quantity}
                            onChange={(e) => updateRow(idx, 'quantity', Number(e.target.value))}
                            className="w-10 bg-transparent border-none p-0 text-sm font-bold text-slate-900 text-right focus:ring-0"
                          />
                        </td>
                        <td className="px-3 py-2 text-center">
                          <button 
                            onClick={() => removeRow(idx)}
                            className="p-1 text-slate-300 hover:text-rose-500 transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                </table>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-3">
                  <div className="p-4 bg-slate-50 rounded-full">
                    <Sparkles size={32} />
                  </div>
                  <p className="text-sm font-medium">Tải tệp lên và nhấn "Phân tích bằng AI"</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 bg-slate-50 border-t border-slate-100 shrink-0 flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-6 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-bold hover:bg-slate-100 transition-all"
          >
            Hủy bỏ
          </button>
          <button 
            onClick={handleSave}
            disabled={extractedData.length === 0 || isSaving}
            className="px-8 py-3 bg-pink-600 text-white rounded-xl font-bold shadow-lg shadow-pink-200 hover:bg-pink-700 transition-all flex items-center gap-2 disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Đang nhập kho...
              </>
            ) : (
              <>
                <Save size={18} />
                Xác nhận nhập kho
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
