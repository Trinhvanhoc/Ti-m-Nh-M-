
export type EntityStatus = 'Sẵn sàng' | 'Đã đặt trước' | 'Đang cho thuê' | 'Quá hạn' | 'Đang giặt' | 'Bảo trì' | 'Thanh lý' | 'Hỏng - Loại bỏ';

export type RentalStatus = 'Mới tạo' | 'Đã xác nhận' | 'Chờ lấy đồ' | 'Đã giao đồ' | 'Quá hạn' | 'Đã trả đồ' | 'Hoàn tất' | 'Đã hủy';

export type PaymentStatus = 'Chưa thanh toán' | 'Đã cọc' | 'Đã thanh toán đủ' | 'Đã hoàn cọc';

export interface Category {
  id: string;
  name: string;
  subCategory?: string;
  description?: string;
  status: 'Hoạt động' | 'Ẩn';
}

export interface Product {
  id: string;
  name: string;
  categoryId: string;
  gender: 'Nam' | 'Nữ' | 'Unisex';
  colors: string[];
  sizes: string[];
  rentalPrice: number;
  salePrice?: number;
  deposit: number;
  images: string[];
  description?: string;
  type: 'Thuê lẻ' | 'Thuê combo' | 'Cả hai';
  tags: string[];
  isHot: boolean;
  status: 'Đang kinh doanh' | 'Ngừng kinh doanh' | 'Thanh lý';
}

export interface InventoryItem {
  id: string;
  productId: string;
  color: string;
  size: string;
  sku: string;
  status: EntityStatus;
  quality: 'Mới' | 'Tốt' | 'Trung bình' | 'Cũ' | 'Hỏng';
  location?: string;
  rentalCount: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email?: string;
  address?: string;
  idCard?: string;
  totalRentals: number;
  createdAt: string;
}

export interface RentalOrder {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  type: 'Lấy ngay' | 'Đặt trước';
  orderDate: string;
  pickupDate: string;
  returnDate: string;
  actualReturnDate?: string;
  rentalTotal: number;
  depositTotal: number;
  overdueFee: number;
  damageFee: number;
  grandTotal: number;
  status: RentalStatus;
  paymentStatus: PaymentStatus;
  returnStatus?: 'Chưa trả' | 'Đã trả' | 'Trả có hư hỏng' | 'Trả bẩn';
  staffName: string;
  notes?: string;
}

export interface RentalDetail {
  id: string;
  orderId: string;
  inventoryId: string;
  productName: string;
  color: string;
  size: string;
  type: 'Trang phục' | 'Phụ kiện';
  rentalPrice: number;
  deposit: number;
  returnCondition?: string;
  extraFee: number;
}
