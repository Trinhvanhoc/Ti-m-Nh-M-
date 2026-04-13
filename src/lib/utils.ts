import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
  }).format(amount);
};

export const STATUS_COLORS: Record<string, string> = {
  // Inventory Status
  'Sẵn sàng': 'bg-emerald-100 text-emerald-700 border-emerald-200',
  'Đã đặt trước': 'bg-amber-100 text-amber-700 border-amber-200',
  'Đang cho thuê': 'bg-blue-100 text-blue-700 border-blue-200',
  'Quá hạn': 'bg-rose-100 text-rose-700 border-rose-200',
  'Đang giặt': 'bg-orange-100 text-orange-700 border-orange-200',
  'Bảo trì': 'bg-stone-100 text-stone-700 border-stone-200',
  
  // Rental Status
  'Mới tạo': 'bg-slate-100 text-slate-700 border-slate-200',
  'Đã xác nhận': 'bg-indigo-100 text-indigo-700 border-indigo-200',
  'Chờ lấy đồ': 'bg-cyan-100 text-cyan-700 border-cyan-200',
  'Đã giao đồ': 'bg-blue-100 text-blue-700 border-blue-200',
  'Đã trả đồ': 'bg-teal-100 text-teal-700 border-teal-200',
  'Hoàn tất': 'bg-emerald-100 text-emerald-700 border-emerald-200',
  'Đã hủy': 'bg-gray-100 text-gray-700 border-gray-200',
};
