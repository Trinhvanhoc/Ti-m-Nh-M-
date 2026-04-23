import { RentalOrder } from '../types';
import { formatCurrency } from '../lib/utils';
import { BANK_SETTINGS } from './mockData';

const copyToClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
  } catch (err) {
    console.warn('Failed to copy to clipboard automatically. Write permission denied.', err);
    // Silent fail if iframe blocks it
  }
};

export const sendZaloBill = (order: RentalOrder) => {
  const phone = order.customerPhone.replace(/[^0-9]/g, '');
  const message = `Chào ${order.customerName}, Tiệm Nhà Mị gửi bạn thông tin hóa đơn #${order.id}:
- Tổng thanh toán: ${formatCurrency(order.grandTotal)}
- Trạng thái: ${order.paymentStatus}
- Hạn trả đồ: ${order.returnDate}
- Nội dung CK: ${BANK_SETTINGS.transferNote || 'THANH TOAN'} ${order.id}
Cảm ơn bạn đã ủng hộ Tiệm!`;

  // Zalo link: https://zalo.me/{phone} opens the profile/chat
  const url = `https://zalo.me/${phone}`;
  
  window.open(url, '_blank');
  
  // Copying message to clipboard for easy paste into Zalo
  copyToClipboard(message);
};

export const sendZaloReminder = (order: RentalOrder) => {
  const phone = order.customerPhone.replace(/[^0-9]/g, '');
  const message = `Chào ${order.customerName}, Tiệm Nhà Mị nhắc bạn về đơn thuê #${order.id} đã quá hạn trả:
- Ngày trả dự kiến: ${order.returnDate}
- Phí phụ thu quá hạn: ${formatCurrency(order.overdueFee)}
- Tổng số tiền cần thanh toán: ${formatCurrency(order.grandTotal + order.overdueFee)}
Vui lòng ghé Tiệm trả đồ sớm nhất có thể nhé. Chúc bạn một ngày tốt lành!`;

  const url = `https://zalo.me/${phone}`;
  
  window.open(url, '_blank');
  copyToClipboard(message);
};

export const openZaloChat = (phone: string) => {
  const cleanPhone = phone.replace(/[^0-9]/g, '');
  window.open(`https://zalo.me/${cleanPhone}`, '_blank');
};

export const sendSMS = (order: RentalOrder, type: 'bill' | 'reminder') => {
  const phone = order.customerPhone.replace(/[^0-9]/g, '');
  const message = type === 'bill' 
    ? `Tiem Nha Mi gui Bill #${order.id}: ${formatCurrency(order.grandTotal)}. Tra do: ${order.returnDate}. CK: ${BANK_SETTINGS.transferNote} ${order.id}`
    : `Tiem Nha Mi nhac Bill #${order.id} QUA HAN. Phi qua han: ${formatCurrency(order.overdueFee)}. Vui long tra do som.`;

  const url = `sms:${phone}?body=${encodeURIComponent(message)}`;
  window.location.href = url;
};
