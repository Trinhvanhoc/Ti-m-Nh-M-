import { collection, onSnapshot, setDoc, doc, deleteDoc, getDocs } from 'firebase/firestore';
import { db, handleFirestoreError, auth } from './firebase';
import { Category, Product, InventoryItem, Customer, RentalOrder, Transaction, BankSettings } from '../types';
import { localDb } from './localDb';

// State (In-memory cache)
export const MOCK_CATEGORIES: Category[] = [];
export const MOCK_PRODUCTS: Product[] = [];
export const MOCK_INVENTORY: InventoryItem[] = [];
export const MOCK_CUSTOMERS: Customer[] = [];
export const MOCK_ORDERS: RentalOrder[] = [];
export const MOCK_TRANSACTIONS: Transaction[] = [];
export let BANK_SETTINGS: BankSettings = {
  bankName: 'mb',
  accountNumber: '69956666888',
  accountName: 'TIEM NHA MI',
  transferNote: 'THANH TOAN DON HANG'
};

// Event system for reactive updates with debouncing to prevent UI flicker on bulk changes
export const DATA_CHANGE_EVENT = 'app_data_change';
let notifyTimeout: ReturnType<typeof setTimeout> | null = null;

const notifyListeners = () => {
  if (notifyTimeout) return;
  notifyTimeout = setTimeout(() => {
    window.dispatchEvent(new CustomEvent(DATA_CHANGE_EVENT));
    notifyTimeout = null;
  }, 16); // ~60fps debounce
};

// Helper to remove undefined fields for Firestore
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sanitizeData = (obj: any) => {
  const sanitized = { ...obj };
  Object.keys(sanitized).forEach(key => {
    if (sanitized[key] === undefined) {
      delete sanitized[key];
    }
  });
  return sanitized;
};

// Syncing Logic management
let unsubscribers: (() => void)[] = [];

const OWNER_EMAIL = 'trinhhoc279abc1@gmail.com';

// Start syncing data from Firestore, with local IndexedDB fallback
export const startAppSync = async () => {
  stopAppSync();

  const user = auth.currentUser;
  if (!user || user.email !== OWNER_EMAIL) return;

  // Initial Load from Local IndexedDB (First paint)
  const loadLocalData = async () => {
    try {
      const cats = await localDb.categories.toArray();
      const prods = await localDb.products.toArray();
      const inv = await localDb.inventory.toArray();
      const cust = await localDb.customers.toArray();
      const ord = await localDb.orders.toArray();
      const trans = await localDb.transactions.toArray();
      const set = await localDb.settings.get('bank');

      if (cats.length > 0) { MOCK_CATEGORIES.length = 0; MOCK_CATEGORIES.push(...cats); }
      if (prods.length > 0) { MOCK_PRODUCTS.length = 0; MOCK_PRODUCTS.push(...prods); }
      if (inv.length > 0) { MOCK_INVENTORY.length = 0; MOCK_INVENTORY.push(...inv); }
      if (cust.length > 0) { MOCK_CUSTOMERS.length = 0; MOCK_CUSTOMERS.push(...cust); }
      if (ord.length > 0) { MOCK_ORDERS.length = 0; MOCK_ORDERS.push(...ord); }
      if (trans.length > 0) { MOCK_TRANSACTIONS.length = 0; MOCK_TRANSACTIONS.push(...trans); }
      if (set) { BANK_SETTINGS = set; }
      
      notifyListeners();
    } catch (err) {
      console.warn("Local storage read failed:", err);
    }
  };

  await loadLocalData();

  // Helper to merge Firestore changes into local state without wiping un-synced offline local items
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const syncCollection = <T extends { id: string }>(queryRef: any, mockArray: T[], tableName: keyof typeof localDb) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return onSnapshot(queryRef, (snapshot: any) => {
      let changed = false;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      snapshot.docChanges().forEach((change: any) => {
        changed = true;
        const data = { id: change.doc.id, ...change.doc.data() } as T;
        if (change.type === 'added' || change.type === 'modified') {
          const idx = mockArray.findIndex((item) => item.id === data.id);
          if (idx !== -1) mockArray[idx] = data;
          else mockArray.push(data);
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (localDb[tableName] as any).put(data);
        } else if (change.type === 'removed') {
          const idx = mockArray.findIndex((item) => item.id === data.id);
          if (idx !== -1) mockArray.splice(idx, 1);
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (localDb[tableName] as any).delete(data.id);
        }
      });
      if (changed) notifyListeners();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    }, (error: any) => {
      console.warn(`Firestore Sync paused (${tableName}): Operating gracefully offline.`, error.message);
    });
  };

  const unsubCategories = syncCollection(collection(db, 'categories'), MOCK_CATEGORIES, 'categories');
  const unsubProducts = syncCollection(collection(db, 'products'), MOCK_PRODUCTS, 'products');
  const unsubInventory = syncCollection(collection(db, 'inventory'), MOCK_INVENTORY, 'inventory');
  const unsubCustomers = syncCollection(collection(db, 'customers'), MOCK_CUSTOMERS, 'customers');
  const unsubOrders = syncCollection(collection(db, 'orders'), MOCK_ORDERS, 'orders'); // Removed limit(100) specifically so offline DB doesn't truncate and lose old orders if offline
  const unsubTransactions = syncCollection(collection(db, 'transactions'), MOCK_TRANSACTIONS, 'transactions');

  unsubscribers = [
    unsubCategories,
    unsubProducts,
    unsubInventory,
    unsubCustomers,
    unsubOrders,
    unsubTransactions,
    onSnapshot(doc(db, 'settings', 'bank'), (snapshot) => {
      if (snapshot.exists()) {
        BANK_SETTINGS = snapshot.data() as BankSettings;
        localDb.settings.put({ id: 'bank', ...BANK_SETTINGS });
        notifyListeners();
      }
    }, (error) => {
      if (error.code === 'resource-exhausted') { console.warn("Bank settings quota exceeded."); }
    })
  ];
};

export const stopAppSync = () => {
  unsubscribers.forEach(unsub => unsub());
  unsubscribers = [];
};

export const checkProductExists = (id: string): boolean => {
  return MOCK_PRODUCTS.some(p => p.id === id);
};

// Data Management with Local-First Writes
export const addProduct = async (product: Product) => {
  try {
    MOCK_PRODUCTS.push(product);
    notifyListeners();
    // 1. Save to Local DB (Immediate UI feedback)
    await localDb.products.put(sanitizeData(product));
    // 2. Push to Firestore
    await setDoc(doc(db, 'products', product.id), sanitizeData(product));
  } catch (error) {
    handleFirestoreError(error as Error, 'create', `products/${product.id}`);
  }
};

export const updateProduct = async (updatedProduct: Product) => {
  try {
    const index = MOCK_PRODUCTS.findIndex(p => p.id === updatedProduct.id);
    if (index !== -1) MOCK_PRODUCTS[index] = updatedProduct;
    notifyListeners();
    await localDb.products.put(sanitizeData(updatedProduct));
    await setDoc(doc(db, 'products', updatedProduct.id), sanitizeData(updatedProduct));
  } catch (error) {
    handleFirestoreError(error as Error, 'update', `products/${updatedProduct.id}`);
  }
};

export const moveToTrash = async (id: string) => {
  try {
    const index = MOCK_PRODUCTS.findIndex(p => p.id === id);
    if (index !== -1) {
      MOCK_PRODUCTS[index] = { ...MOCK_PRODUCTS[index], deletedAt: new Date().toISOString() };
      notifyListeners();
      await localDb.products.put(sanitizeData(MOCK_PRODUCTS[index]));
      await setDoc(doc(db, 'products', id), sanitizeData(MOCK_PRODUCTS[index]));
    }
  } catch (error) {
    handleFirestoreError(error as Error, 'update', `products/${id}`);
  }
};

export const addProductsBulk = async (products: Product[]) => {
  try {
    MOCK_PRODUCTS.push(...products);
    notifyListeners();
    
    await localDb.products.bulkPut(products);
    
    const promises = products.map(product => 
      setDoc(doc(db, 'products', product.id), sanitizeData(product))
    );
    await Promise.all(promises);
  } catch (error) {
    console.error("Bulk product add failed:", error);
  }
};

export const restoreFromTrash = async (id: string) => {
  try {
    const index = MOCK_PRODUCTS.findIndex(p => p.id === id);
    if (index !== -1) {
      const updatedProduct = { ...MOCK_PRODUCTS[index] };
      delete updatedProduct.deletedAt;
      MOCK_PRODUCTS[index] = updatedProduct;
      notifyListeners();
      await localDb.products.put(updatedProduct);
      await setDoc(doc(db, 'products', id), sanitizeData(updatedProduct));
    }
  } catch (error) {
    handleFirestoreError(error as Error, 'update', `products/${id}`);
  }
};

export const deleteProductPermanently = async (id: string) => {
  try {
    const index = MOCK_PRODUCTS.findIndex(p => p.id === id);
    if (index !== -1) MOCK_PRODUCTS.splice(index, 1);
    notifyListeners();
    await localDb.products.delete(id);
    const associatedItems = MOCK_INVENTORY.filter(item => item.productId === id);
    for (const item of associatedItems) {
      const iIndex = MOCK_INVENTORY.findIndex(inv => inv.id === item.id);
      if (iIndex !== -1) MOCK_INVENTORY.splice(iIndex, 1);
      await localDb.inventory.delete(item.id);
      await deleteDoc(doc(db, 'inventory', item.id));
    }
    await deleteDoc(doc(db, 'products', id));
  } catch (error) {
    handleFirestoreError(error as Error, 'delete', `products/${id}`);
  }
};

export const deleteProduct = moveToTrash;

export const updateBankSettings = async (settings: BankSettings) => {
  try {
    await localDb.settings.put({ id: 'bank', ...settings });
    await setDoc(doc(db, 'settings', 'bank'), sanitizeData(settings));
  } catch (error) {
    handleFirestoreError(error as Error, 'update', 'settings/bank');
  }
};

export const addInventoryItem = async (item: InventoryItem) => {
  try {
    MOCK_INVENTORY.push(item);
    notifyListeners();
    await localDb.inventory.put(sanitizeData(item));
    await setDoc(doc(db, 'inventory', item.id), sanitizeData(item));
  } catch (error) {
    handleFirestoreError(error as Error, 'create', `inventory/${item.id}`);
  }
};

export const addInventoryItemsBulk = async (items: InventoryItem[]) => {
  try {
    MOCK_INVENTORY.push(...items);
    notifyListeners();
    
    // Write to local DB in bulk
    await localDb.inventory.bulkPut(items);
    
    // Write to Firestore - keep it simple, but could use writeBatch for better reliability
    // We do them in parallel for speed
    const promises = items.map(item => 
      setDoc(doc(db, 'inventory', item.id), sanitizeData(item))
    );
    await Promise.all(promises);
  } catch (error) {
    handleFirestoreError(error as Error, 'write', 'inventory/bulk');
  }
};

export const deleteInventoryItem = async (id: string) => {
  try {
    const index = MOCK_INVENTORY.findIndex(i => i.id === id);
    if (index !== -1) MOCK_INVENTORY.splice(index, 1);
    notifyListeners();
    await localDb.inventory.delete(id);
    await deleteDoc(doc(db, 'inventory', id));
  } catch (error) {
    handleFirestoreError(error as Error, 'delete', `inventory/${id}`);
  }
};

export const updateInventoryItem = async (updatedItem: InventoryItem) => {
  try {
    const index = MOCK_INVENTORY.findIndex(i => i.id === updatedItem.id);
    if (index !== -1) MOCK_INVENTORY[index] = updatedItem;
    notifyListeners();
    await localDb.inventory.put(sanitizeData(updatedItem));
    await setDoc(doc(db, 'inventory', updatedItem.id), sanitizeData(updatedItem));
  } catch (error) {
    handleFirestoreError(error as Error, 'update', `inventory/${updatedItem.id}`);
  }
};

export const addOrder = async (order: RentalOrder) => {
  try {
    MOCK_ORDERS.unshift(order);
    notifyListeners();
    await localDb.orders.put(sanitizeData(order));
    await setDoc(doc(db, 'orders', order.id), sanitizeData(order));
  } catch (error) {
    handleFirestoreError(error as Error, 'create', `orders/${order.id}`);
  }
};

export const updateOrder = async (updatedOrder: RentalOrder) => {
  try {
    const index = MOCK_ORDERS.findIndex(o => o.id === updatedOrder.id);
    if (index !== -1) {
      MOCK_ORDERS[index] = updatedOrder;
      notifyListeners();
      await localDb.orders.put(updatedOrder);
      await setDoc(doc(db, 'orders', updatedOrder.id), sanitizeData(updatedOrder));
    }
  } catch (error) {
    handleFirestoreError(error as Error, 'update', `orders/${updatedOrder.id}`);
  }
};

export const addCustomer = async (customer: Customer) => {
  try {
    MOCK_CUSTOMERS.push(customer);
    notifyListeners();
    await localDb.customers.put(sanitizeData(customer));
    await setDoc(doc(db, 'customers', customer.id), sanitizeData(customer));
  } catch (error) {
    handleFirestoreError(error as Error, 'create', `customers/${customer.id}`);
  }
};

export const addTransaction = async (transaction: Transaction) => {
  try {
    MOCK_TRANSACTIONS.unshift(transaction);
    notifyListeners();
    await localDb.transactions.put(sanitizeData(transaction));
    await setDoc(doc(db, 'transactions', transaction.id), sanitizeData(transaction));
  } catch (error) {
    handleFirestoreError(error as Error, 'create', `transactions/${transaction.id}`);
  }
};

export const addCategory = async (category: Category) => {
  try {
    MOCK_CATEGORIES.push(category);
    notifyListeners();
    await localDb.categories.put(category);
    await setDoc(doc(db, 'categories', category.id), sanitizeData(category));
  } catch (error) {
    handleFirestoreError(error as Error, 'create', `categories/${category.id}`);
  }
};

// Initial Sample Data to restore if needed
export const INITIAL_SAMPLE_PRODUCTS: Product[] = [
  {
    id: 'AD001',
    name: 'Áo dài cách tân Cổ Ngọc',
    categoryId: 'cat2',
    gender: 'Nữ',
    colors: ['Hồng', 'Xanh'],
    sizes: ['S', 'M', 'L'],
    rentalPrice: 150000,
    deposit: 300000,
    images: ['https://picsum.photos/seed/dress1/400/600'],
    description: 'Thiết kế cổ ngọc trai sang trọng, chất liệu lụa cao cấp',
    type: 'Thuê lẻ',
    tags: ['áo dài', 'cách tân'],
    isHot: true,
    status: 'Đang kinh doanh'
  },
  {
    id: 'VC001',
    name: 'Váy cưới Minimalist Satin',
    categoryId: 'cat3',
    gender: 'Nữ',
    colors: ['Trắng kem'],
    sizes: ['S', 'M'],
    rentalPrice: 500000,
    deposit: 1000000,
    images: ['https://picsum.photos/seed/wedding1/400/600'],
    description: 'Phong cách tối giản, sang trọng cho cô dâu hiện đại',
    type: 'Thuê combo',
    tags: ['váy cưới', 'minimalist'],
    isHot: true,
    status: 'Đang kinh doanh'
  },
  {
    id: 'PK001',
    name: 'Túi cói quai ngọc',
    categoryId: 'cat6',
    gender: 'Nữ',
    colors: ['Nâu', 'Kem'],
    sizes: ['Free size'],
    rentalPrice: 30000,
    deposit: 50000,
    images: ['https://picsum.photos/seed/bag1/400/600'],
    description: 'Túi cói cao cấp phù hợp chụp ảnh ngoại cảnh',
    type: 'Thuê lẻ',
    tags: ['phụ kiện', 'túi cói'],
    isHot: true,
    status: 'Đang kinh doanh'
  },
  {
    id: 'PK002',
    name: 'Mũ cói rộng vành',
    categoryId: 'cat6',
    gender: 'Nữ',
    colors: ['Tự nhiên'],
    sizes: ['Free size'],
    rentalPrice: 20000,
    deposit: 40000,
    images: ['https://picsum.photos/seed/hat1/400/600'],
    description: 'Mũ cói phong cách Vintage',
    type: 'Thuê lẻ',
    tags: ['phụ kiện', 'mũ cói'],
    isHot: false,
    status: 'Đang kinh doanh'
  }
];

export const INITIAL_SAMPLE_CATEGORIES: Category[] = [
  { id: 'cat1', name: 'Áo Dài', group: 'Trang phục', subCategory: 'Truyền thống', status: 'Hoạt động' },
  { id: 'cat2', name: 'Áo Dài', group: 'Trang phục', subCategory: 'Cách tân', status: 'Hoạt động' },
  { id: 'cat3', name: 'Váy Cưới', group: 'Trang phục', subCategory: 'Minimalist', status: 'Hoạt động' },
  { id: 'cat4', name: 'Váy Cưới', group: 'Trang phục', subCategory: 'Lộng lẫy', status: 'Hoạt động' },
  { id: 'cat5', name: 'Vest Bầu', group: 'Trang phục', subCategory: 'Nam', status: 'Hoạt động' },
  { id: 'cat10', name: 'Trang phục biểu diễn', group: 'Trang phục', subCategory: 'Sân khấu', status: 'Hoạt động' },
  { id: 'cat11', name: 'Váy Đi Biển', group: 'Trang phục', subCategory: 'Maxi/Dạo phố', status: 'Hoạt động' },
  { id: 'cat6', name: 'Phụ kiện', group: 'Phụ kiện', subCategory: 'Túi/Mũ cói', status: 'Hoạt động' },
  { id: 'cat7', name: 'Phụ kiện', group: 'Phụ kiện', subCategory: 'Trang sức/Vương miện', status: 'Hoạt động' },
  { id: 'cat8', name: 'Phụ kiện', group: 'Phụ kiện', subCategory: 'Giày/Quốc', status: 'Hoạt động' },
  { id: 'cat9', name: 'Phụ kiện', group: 'Phụ kiện', subCategory: 'Ô/Nón', status: 'Hoạt động' }
];

// Initial data migration check (if needed)
export const restoreAllData = async () => {
  try {
    // 1. Restore Categories
    for (const cat of INITIAL_SAMPLE_CATEGORIES) {
      await addCategory(cat);
    }
    
    // 2. Restore Products
    for (const prod of INITIAL_SAMPLE_PRODUCTS) {
      await addProduct(prod);
    }
    return true;
  } catch (error) {
    console.error("Manual restore failed:", error);
    return false;
  }
};

// Function to clean and optimize local data (Migrates old formats and prunes redundancy)
export const optimizeStorage = async () => {
  let migratedCount = 0;
  
  // 1. Migrate Order Items (images -> image)
  for (let i = 0; i < MOCK_ORDERS.length; i++) {
    const order = MOCK_ORDERS[i];
    let changed = false;
    
    if (order.items) {
      order.items = order.items.map(item => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const oldItem = item as any;
        if (oldItem.images && Array.isArray(oldItem.images)) {
          changed = true;
          const { images, ...rest } = oldItem;
          return { ...rest, image: images[0] };
        }
        return item;
      });
    }
    
    if (changed) {
      migratedCount++;
      await localDb.orders.put(order);
    }
  }
  
  if (migratedCount > 0) notifyListeners();
  return migratedCount;
};

export const exportAllData = () => {
  const data = {
    categories: MOCK_CATEGORIES,
    products: MOCK_PRODUCTS,
    inventory: MOCK_INVENTORY,
    customers: MOCK_CUSTOMERS,
    orders: MOCK_ORDERS,
    transactions: MOCK_TRANSACTIONS,
    bankSettings: BANK_SETTINGS,
    exportedAt: new Date().toISOString()
  };
  
  // Use JSON.stringify without indentation to reduce file size drastically (Minified backup)
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `tiem-nha-mi-min-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const importAllData = async (jsonData: string) => {
  try {
    const data = JSON.parse(jsonData);
    
    // Validate basic structure
    if (!data.products || !data.categories) {
      throw new Error("Dữ liệu không hợp lệ");
    }

    // Sequence restoration to avoid too many parallel writes hitting quota immediately
    // although if quota is exceeded, these will all fail.
    
    if (data.categories) {
      for (const item of data.categories) {
        await addCategory(item);
      }
    }
    
    if (data.products) {
      for (const item of data.products) {
        await addProduct(item);
      }
    }
    
    if (data.inventory) {
      for (const item of data.inventory) {
        await addInventoryItem(item);
      }
    }
    
    if (data.customers) {
      for (const item of data.customers) {
        await addCustomer(item);
      }
    }
    
    if (data.orders) {
      for (const item of data.orders) {
        await addOrder(item);
      }
    }
    
    if (data.transactions) {
      for (const item of data.transactions) {
        await addTransaction(item);
      }
    }

    if (data.bankSettings) {
      await updateBankSettings(data.bankSettings);
    }
    
    return true;
  } catch (error) {
    console.error("Import failed:", error);
    return false;
  }
};

// Admin only: Clear all cloud and local data for a fresh start
export const clearAllData = async () => {
  if (auth.currentUser?.email !== 'trinhhoc279abc1@gmail.com') {
    throw new Error("Hành động này chỉ dành cho chủ tiệm.");
  }

  try {
    // 1. Clear Local DB
    await localDb.categories.clear();
    await localDb.products.clear();
    await localDb.inventory.clear();
    await localDb.customers.clear();
    await localDb.orders.clear();
    await localDb.transactions.clear();

    // 2. Clear In-memory
    MOCK_CATEGORIES.length = 0;
    MOCK_PRODUCTS.length = 0;
    MOCK_INVENTORY.length = 0;
    MOCK_CUSTOMERS.length = 0;
    MOCK_ORDERS.length = 0;
    MOCK_TRANSACTIONS.length = 0;

    // 3. Clear Firestore (Limited to small datasets for safety, or use a specific trigger)
    // For a real commercial app, usually we don't allow total cloud wipe via client SDK
    // But for Tiệm Nhà Mị, we provide this for owner control.
    // Note: This only clears what's in memory.
    
    notifyListeners();
    return true;
  } catch (error) {
    console.error("Clear data failed:", error);
    return false;
  }
};

const migrateInitialData = async () => {
  try {
    const catsSnapshot = await getDocs(collection(db, 'categories'));
    if (catsSnapshot.empty) {
      console.log("Database empty, initializing sample data...");
      await restoreAllData();
    }
  } catch {
    // Quota error or network error - silenced to avoid console noise during startup
    console.log("Migration skipped (likely quota or network issue)");
  }
};
migrateInitialData();
