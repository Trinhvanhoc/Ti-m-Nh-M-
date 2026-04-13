import { Category, Product, InventoryItem, Customer, RentalOrder } from '../types';

export const MOCK_CATEGORIES: Category[] = [
  { id: 'DM001', name: 'Áo dài', subCategory: 'Áo dài kỷ yếu', status: 'Hoạt động' },
  { id: 'DM002', name: 'Váy', subCategory: 'Váy dạ hội', status: 'Hoạt động' },
  { id: 'DM003', name: 'Cổ phục', subCategory: 'Việt phục', status: 'Hoạt động' },
];

export const MOCK_PRODUCTS: Product[] = [
  {
    id: 'SP001',
    name: 'Áo dài cách tân Cổ Ngọc',
    categoryId: 'DM001',
    gender: 'Nữ',
    colors: ['Hồng', 'Xanh', 'Trắng'],
    sizes: ['S', 'M', 'L'],
    rentalPrice: 150000,
    deposit: 200000,
    images: ['https://picsum.photos/seed/aodai/400/600'],
    type: 'Cả hai',
    tags: ['cách tân', 'cổ ngọc', 'kỷ yếu'],
    isHot: true,
    status: 'Đang kinh doanh',
  },
  {
    id: 'SP002',
    name: 'Váy dạ hội Nàng Thơ',
    categoryId: 'DM002',
    gender: 'Nữ',
    colors: ['Trắng', 'Kem'],
    sizes: ['S', 'M'],
    rentalPrice: 250000,
    deposit: 500000,
    images: ['https://picsum.photos/seed/dress/400/600'],
    type: 'Thuê lẻ',
    tags: ['dạ hội', 'nàng thơ'],
    isHot: false,
    status: 'Đang kinh doanh',
  }
];

export const MOCK_INVENTORY: InventoryItem[] = [
  { id: 'KH001', productId: 'SP001', color: 'Hồng', size: 'S', sku: 'ADCT-HONG-S-01', status: 'Sẵn sàng', quality: 'Tốt', rentalCount: 12 },
  { id: 'KH002', productId: 'SP001', color: 'Xanh', size: 'M', sku: 'ADCT-XANH-M-01', status: 'Đang cho thuê', quality: 'Tốt', rentalCount: 8 },
  { id: 'KH003', productId: 'SP002', color: 'Trắng', size: 'S', sku: 'VDH-TRANG-S-01', status: 'Quá hạn', quality: 'Mới', rentalCount: 3 },
];

export const MOCK_CUSTOMERS: Customer[] = [
  { id: 'KHA001', name: 'Nguyễn Thị Lan', phone: '0901234567', email: 'lan@gmail.com', totalRentals: 5, createdAt: '2026-01-15' },
  { id: 'KHA002', name: 'Trần Thị Mai', phone: '0987654321', totalRentals: 2, createdAt: '2026-02-20' },
];

export const MOCK_ORDERS: RentalOrder[] = [
  {
    id: 'DT20260402001',
    customerId: 'KHA001',
    customerName: 'Nguyễn Thị Lan',
    customerPhone: '0901234567',
    type: 'Đặt trước',
    orderDate: '2026-04-02 10:00',
    pickupDate: '2026-04-05',
    returnDate: '2026-04-06',
    rentalTotal: 180000,
    depositTotal: 250000,
    overdueFee: 0,
    damageFee: 0,
    grandTotal: 180000,
    status: 'Chờ lấy đồ',
    paymentStatus: 'Đã cọc',
    staffName: 'Mị',
  },
  {
    id: 'DT20260402002',
    customerId: 'KHA002',
    customerName: 'Trần Thị Mai',
    customerPhone: '0987654321',
    type: 'Lấy ngay',
    orderDate: '2026-04-01 14:30',
    pickupDate: '2026-04-01',
    returnDate: '2026-04-02',
    rentalTotal: 250000,
    depositTotal: 500000,
    overdueFee: 20000,
    damageFee: 0,
    grandTotal: 270000,
    status: 'Quá hạn',
    paymentStatus: 'Đã cọc',
    staffName: 'Mị',
  }
];
