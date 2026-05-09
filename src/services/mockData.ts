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

// Helper to remove undefined fields for Firestore (recursive to handle nested objects/arrays)
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const sanitizeData = (payload: any): any => {
  if (Array.isArray(payload)) {
    return payload.map(sanitizeData);
  }
  
  if (payload !== null && typeof payload === 'object' && !(payload instanceof Date)) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const sanitized: any = {};
    Object.keys(payload).forEach(key => {
      if (payload[key] !== undefined) {
        sanitized[key] = sanitizeData(payload[key]);
      }
    });
    return sanitized;
  }
  
  return payload;
};

// Syncing Logic management
let unsubscribers: (() => void)[] = [];
let quotaExceeded = false;

export const getQuotaExceeded = () => quotaExceeded;

const OWNER_EMAIL = 'trinhhoc279abc1@gmail.com';

// Start syncing data from Firestore, with local IndexedDB fallback
export const startAppSync = async () => {
  if (quotaExceeded) return; // Don't even try if we know quota is dead for this session
  
  stopAppSync();

  const user = auth.currentUser;
  if (!user || user.email !== OWNER_EMAIL) return;

  // Initial Load from Local IndexedDB (First paint - FAST)
  const loadLocalData = async () => {
    try {
      const [cats, prods, inv, cust, ord, trans, set] = await Promise.all([
        localDb.categories.toArray(),
        localDb.products.toArray(),
        localDb.inventory.toArray(),
        localDb.customers.toArray(),
        localDb.orders.toArray(),
        localDb.transactions.toArray(),
        localDb.settings.get('bank')
      ]);

      if (cats.length > 0) { MOCK_CATEGORIES.length = 0; MOCK_CATEGORIES.push(...cats); }
      if (prods.length > 0) { MOCK_PRODUCTS.length = 0; MOCK_PRODUCTS.push(...prods); }
      if (inv.length > 0) { MOCK_INVENTORY.length = 0; MOCK_INVENTORY.push(...inv); }
      if (cust.length > 0) { MOCK_CUSTOMERS.length = 0; MOCK_CUSTOMERS.push(...cust); }
      if (ord.length > 0) { MOCK_ORDERS.length = 0; MOCK_ORDERS.push(...ord); }
      if (trans.length > 0) { MOCK_TRANSACTIONS.length = 0; MOCK_TRANSACTIONS.push(...trans); }
      if (set) { BANK_SETTINGS = set; }
      
      notifyListeners();
    } catch {
      // Local DB should always work, but if it fails, we keep going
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
      if (error.code === 'resource-exhausted') {
        if (!quotaExceeded) {
          quotaExceeded = true;
          console.info("Hệ thống chuyển sang chế độ Offline do giới hạn băng thông đám mây.");
          stopAppSync(); // Stop all listeners to save resources
        }
      } else {
        console.warn(`Firestore Sync paused (${tableName}): Operating gracefully offline.`);
      }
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
      if (error.code === 'resource-exhausted') { 
        quotaExceeded = true;
        stopAppSync();
      }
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

/**
 * Resolves ID conflicts by appending suffixes like .A, .B, etc.
 * @param id The desired ID
 * @param excludeId Internal ID to ignore (usually the product's own current ID during update)
 */
export const resolveProductIdConflict = (id: string, excludeId?: string): string => {
  let uniqueId = id;
  let counter = 0;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  
  while (MOCK_PRODUCTS.some(p => p.id === uniqueId && p.id !== excludeId)) {
    const suffix = alphabet[counter % 26];
    const multiplier = Math.floor(counter / 26);
    const suffixStr = multiplier > 0 ? `${suffix}${multiplier}` : suffix;
    uniqueId = `${id}.${suffixStr}`;
    counter++;
    
    // Safety break
    if (counter > 100) break;
  }
  return uniqueId;
};

// Helper to estimate object size in bytes
const estimateSize = (obj: unknown): number => {
  return new TextEncoder().encode(JSON.stringify(obj)).length;
};

// Helper to shrink a base64 image if it's too large
const shrinkImage = async (base64: string, maxWidth = 800, quality = 0.6): Promise<string> => {
  if (!base64.startsWith('data:image')) return base64;
  if (base64.length < 100000) return base64; // Skip if already small (~100KB)

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height *= maxWidth / width;
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx?.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(base64);
    img.src = base64;
  });
};

// Data Management with Local-First Writes
export const addProduct = async (product: Product) => {
  try {
    // Resolve ID potential conflict
    const finalId = resolveProductIdConflict(product.id);
    let finalProduct = { ...product, id: finalId };

    // Check size and compress if needed
    if (estimateSize(finalProduct) > 800000) { // 800KB threshold
      const compressedImages = await Promise.all(
        finalProduct.images.map(img => shrinkImage(img, 600, 0.5))
      );
      finalProduct = { ...finalProduct, images: compressedImages };
    }

    MOCK_PRODUCTS.push(finalProduct);
    notifyListeners();
    // 1. Save to Local DB (Immediate UI feedback)
    await localDb.products.put(sanitizeData(finalProduct));
    // 2. Push to Firestore
    await setDoc(doc(db, 'products', finalProduct.id), sanitizeData(finalProduct));
    
    return finalProduct; // Return updated product with potentially changed ID
  } catch (error) {
    handleFirestoreError(error as Error, 'create', `products/${product.id}`);
  }
};

export const updateProduct = async (updatedProduct: Product, originalId?: string) => {
  try {
    const targetId = originalId || updatedProduct.id;
    const index = MOCK_PRODUCTS.findIndex(p => p.id === targetId);
    
    if (index !== -1) {
      // If the ID is being changed, we need to check for conflicts with the NEW id
      let finalProduct = { ...updatedProduct };
      if (originalId && originalId !== updatedProduct.id) {
        // ID changed, resolve conflict for the new ID
        const newUniqueId = resolveProductIdConflict(updatedProduct.id, originalId);
        finalProduct.id = newUniqueId;
        
        // If ID changed, we must delete the old document in Firestore and IndexedDB
        await localDb.products.delete(originalId);
        await deleteDoc(doc(db, 'products', originalId)).catch(() => {});
      }

      // Size protection: if document is approaching 1MB limit, compress images aggressively
      const estimatedSize = estimateSize(finalProduct);
      if (estimatedSize > 900000) { // 900KB threshold
        console.warn(`Product ${finalProduct.id} size (${estimatedSize} bytes) is near limit. Compressing images...`);
        const compressedImages = await Promise.all(
          finalProduct.images.map(img => shrinkImage(img, 500, 0.4))
        );
        finalProduct = { ...finalProduct, images: compressedImages };
      }

      MOCK_PRODUCTS[index] = finalProduct;
      notifyListeners();
      await localDb.products.put(sanitizeData(finalProduct));
      await setDoc(doc(db, 'products', finalProduct.id), sanitizeData(finalProduct));
      
      return finalProduct;
    }
  } catch (error) {
    handleFirestoreError(error as Error, 'update', `products/${updatedProduct.id}`);
  }
};

export const getProductStock = (productId: string): number => {
  return MOCK_INVENTORY
    .filter(item => item.productId === productId)
    .reduce((sum, item) => sum + (item.quantity || 0), 0);
};

export const updateProductStock = async (productId: string, newTotal: number) => {
  try {
    const currentItems = MOCK_INVENTORY.filter(item => item.productId === productId);
    const currentTotal = currentItems.reduce((sum, item) => sum + (item.quantity || 0), 0);
    
    if (newTotal === currentTotal) return;

    if (currentItems.length === 0) {
      // Create a default item if none exists
      const newItem: InventoryItem = {
        id: `${productId}-SKU-GEN-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
        productId: productId,
        color: 'Phổ thông',
        size: 'Free size',
        sku: `${productId}-GEN`,
        status: 'Sẵn sàng',
        quality: 'Mới',
        rentalCount: 0,
        quantity: newTotal
      };
      await addInventoryItem(newItem);
    } else {
      // Adjust the first item to reach the total
      // This is a simple logic for manual override from product catalog
      const firstItem = { ...currentItems[0] };
      const otherItemsTotal = currentItems.slice(1).reduce((sum, item) => sum + (item.quantity || 0), 0);
      
      const adjustedQuantity = Math.max(0, newTotal - otherItemsTotal);
      firstItem.quantity = adjustedQuantity;
      
      if (firstItem.quantity > 0) {
        firstItem.status = 'Sẵn sàng';
      } else if (firstItem.quantity === 0) {
        // If it's 0, we only mark as rented if it was actually rented, 
        // but here it's a manual adjustment, so let's keep it as available if they want, 
        // or let the existing logic handle it.
      }
      
      await updateInventoryItem(firstItem);
    }
    notifyListeners();
  } catch (error) {
    console.error("Failed to sync product stock:", error);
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
    const finalProducts: Product[] = [];
    
    for (const prod of products) {
      // Resolve ID potential conflict, also checking against products we just added in this loop
      let finalId = prod.id;
      let counter = 0;
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      
      while (
        MOCK_PRODUCTS.some(p => p.id === finalId) || 
        finalProducts.some(p => p.id === finalId)
      ) {
        const suffix = alphabet[counter % 26];
        const multiplier = Math.floor(counter / 26);
        const suffixStr = multiplier > 0 ? `${suffix}${multiplier}` : suffix;
        finalId = `${prod.id}.${suffixStr}`;
        counter++;
        if (counter > 100) break;
      }
      
      finalProducts.push({ ...prod, id: finalId });
    }

    MOCK_PRODUCTS.push(...finalProducts);
    notifyListeners();
    
    await localDb.products.bulkPut(sanitizeData(finalProducts));
    
    const promises = finalProducts.map(product => 
      setDoc(doc(db, 'products', product.id), sanitizeData(product))
    );
    await Promise.all(promises);
    return finalProducts;
  } catch (error) {
    console.error("Bulk product add failed:", error);
    throw error;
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

export const syncInventoryLevels = async (items: RentalOrderItem[], action: 'rent' | 'return') => {
  for (const item of items) {
    // Try to find by ID (which could be inventory item ID)
    let invIndex = MOCK_INVENTORY.findIndex(i => i.id === item.id);
    
    // Fallback: if not found by ID (maybe it's a product ID or SKU mismatch), 
    // try to find by productId, color, and size
    if (invIndex === -1) {
      invIndex = MOCK_INVENTORY.findIndex(i => 
        (i.productId === item.productId || i.productId === item.id) && 
        i.color === item.color && 
        i.size === item.size
      );
    }
    
    if (invIndex !== -1) {
      const invItem = { ...MOCK_INVENTORY[invIndex] };
      
      if (action === 'rent') {
        const currentQty = invItem.quantity || 1;
        if (currentQty > 0) {
          invItem.quantity = currentQty - 1;
          invItem.rentalCount = (invItem.rentalCount || 0) + 1;
          
          // If it was the last one, mark as renting
          if (invItem.quantity === 0) {
            invItem.status = 'Đang cho thuê';
          }
        }
      } else {
        // returning
        invItem.quantity = (invItem.quantity || 0) + 1;
        if (invItem.quantity > 0) {
          invItem.status = 'Sẵn sàng';
        }
      }
      
      MOCK_INVENTORY[invIndex] = invItem;
      await localDb.inventory.put(sanitizeData(invItem));
      await setDoc(doc(db, 'inventory', invItem.id), sanitizeData(invItem));
    }
  }
  notifyListeners();
};

export const addOrder = async (order: RentalOrder) => {
  try {
    // 0. Robust duplicate order ID check (both in-memory and local DB)
    const existsInMemory = MOCK_ORDERS.some(o => o.id === order.id);
    const existsLocally = await localDb.orders.get(order.id);
    
    if (existsInMemory || existsLocally) {
      console.warn(`Attempted duplicate order creation: ${order.id}`);
      throw new Error(`Đơn hàng với mã ${order.id} đã tồn tại trong hệ thống.`);
    }

    // Ensure customer exists and is synced
    await findOrCreateCustomer(order.customerName, order.customerPhone);

    MOCK_ORDERS.unshift(order);
    notifyListeners();
    await localDb.orders.put(sanitizeData(order));
    await setDoc(doc(db, 'orders', order.id), sanitizeData(order));

    // 1. Update customer stats
    await syncCustomerStats(order.customerId);

    // 2. Update inventory status if items exist
    if (order.items && order.items.length > 0) {
      await syncInventoryLevels(order.items, 'rent');
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('đã tồn tại')) {
      throw error;
    }
    handleFirestoreError(error as Error, 'create', `orders/${order.id}`);
  }
};

export const updateOrder = async (updatedOrder: RentalOrder) => {
  try {
    const index = MOCK_ORDERS.findIndex(o => o.id === updatedOrder.id);
    if (index !== -1) {
      const oldOrder = MOCK_ORDERS[index];
      MOCK_ORDERS[index] = updatedOrder;
      notifyListeners();
      await localDb.orders.put(updatedOrder);
      await setDoc(doc(db, 'orders', updatedOrder.id), sanitizeData(updatedOrder));
      
      // Handle inventory status changes based on order status transition
      const activeStatuses: RentalStatus[] = ['Đã xác nhận', 'Chờ lấy đồ', 'Đã giao đồ', 'Quá hạn'];
      const closedStatuses: RentalStatus[] = ['Hoàn tất', 'Đã hủy', 'Đã trả đồ'];

      const wasActive = activeStatuses.includes(oldOrder.status);
      const isActive = activeStatuses.includes(updatedOrder.status);
      const wasClosed = closedStatuses.includes(oldOrder.status);
      const isClosed = closedStatuses.includes(updatedOrder.status);

      // 1. Moving from non-active (like New/Canceled) to Active -> Rent
      if (!wasActive && isActive) {
        if (updatedOrder.items && updatedOrder.items.length > 0) {
          await syncInventoryLevels(updatedOrder.items, 'rent');
        }
      }
      // 2. Moving from Active to Closed -> Return
      else if (wasActive && isClosed) {
        if (updatedOrder.items && updatedOrder.items.length > 0) {
          await syncInventoryLevels(updatedOrder.items, 'return');
        }
      }
      // 3. Moving from Closed back to Active -> Rent (Re-opening an order)
      else if (wasClosed && isActive) {
        if (updatedOrder.items && updatedOrder.items.length > 0) {
          await syncInventoryLevels(updatedOrder.items, 'rent');
        }
      }

      // Update customer stats if customer changed or status changed
      await syncCustomerStats(updatedOrder.customerId);
    }
  } catch (error) {
    handleFirestoreError(error as Error, 'update', `orders/${updatedOrder.id}`);
  }
};

export const completeOrderQuickly = async (orderId: string) => {
  try {
    const order = MOCK_ORDERS.find(o => o.id === orderId);
    if (!order) return;

    // Calculate total paid
    const transactions = MOCK_TRANSACTIONS.filter(t => t.orderId === orderId && t.status === 'Thành công');
    const totalPaid = transactions.reduce((sum, t) => {
      if (t.type === 'Thu cọc' || t.type === 'Thu tiền thuê' || t.type === 'Thu phụ thu') return sum + t.amount;
      if (t.type === 'Hoàn cọc') return sum - t.amount;
      return sum;
    }, 0);

    const remaining = order.grandTotal - totalPaid;

    // Add transaction if there's a balance
    if (remaining > 0) {
      const transaction: Transaction = {
        id: `TX${Date.now().toString(36).toUpperCase()}`,
        orderId: order.id,
        type: 'Thu tiền thuê',
        amount: remaining,
        method: 'Tiền mặt',
        category: 'Doanh thu thuê',
        description: `Thanh toán nhanh hoàn tất đơn ${order.id}`,
        date: new Date().toISOString().split('T')[0],
        status: 'Thành công'
      };
      await addTransaction(transaction);
    }

    // Update order status
    const updatedOrder: RentalOrder = {
      ...order,
      status: 'Hoàn tất',
      paymentStatus: 'Đã thanh toán đủ'
    };
    await updateOrder(updatedOrder);
  } catch (error) {
    console.error("Error completing order quickly:", error);
    throw error;
  }
};

export const deleteOrder = async (id: string) => {
  try {
    const index = MOCK_ORDERS.findIndex(o => o.id === id);
    if (index !== -1) {
      const order = MOCK_ORDERS[index];
      
      // If order was active, return inventory
      if (order.status !== 'Hoàn tất' && order.status !== 'Đã hủy') {
        if (order.items && order.items.length > 0) {
          await syncInventoryLevels(order.items, 'return');
        }
      }
      
      MOCK_ORDERS.splice(index, 1);
      notifyListeners();
      await localDb.orders.delete(id);
      await deleteDoc(doc(db, 'orders', id));
      
      // Update customer stats
      await syncCustomerStats(order.customerId);
    }
  } catch (error) {
    handleFirestoreError(error as Error, 'delete', `orders/${id}`);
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

export const syncCustomerStats = async (customerId: string) => {
  const customer = MOCK_CUSTOMERS.find(c => c.id === customerId);
  if (!customer) return;

  const customerOrders = MOCK_ORDERS.filter(o => o.customerId === customerId && o.status !== 'Đã hủy');
  customer.totalRentals = customerOrders.length;
  
  const index = MOCK_CUSTOMERS.findIndex(c => c.id === customerId);
  if (index !== -1) {
    MOCK_CUSTOMERS[index] = { ...customer };
    notifyListeners();
    await localDb.customers.put(sanitizeData(customer));
    await setDoc(doc(db, 'customers', customer.id), sanitizeData(customer));
  }
};

export const findOrCreateCustomer = async (name: string, phone: string, email?: string) => {
  // Check if customer exists by phone
  let customer = MOCK_CUSTOMERS.find(c => c.phone.replace(/[^0-9]/g, '') === phone.replace(/[^0-9]/g, ''));
  
  if (!customer) {
    // Also check orders if not in MOCK_CUSTOMERS yet (could happen if sync wasn't perfect)
    const existingOrder = MOCK_ORDERS.find(o => o.customerPhone.replace(/[^0-9]/g, '') === phone.replace(/[^0-9]/g, ''));
    if (existingOrder) {
      customer = {
        id: existingOrder.customerId,
        name: existingOrder.customerName,
        phone: existingOrder.customerPhone,
        totalRentals: 0,
        createdAt: new Date().toISOString().split('T')[0]
      };
      await addCustomer(customer);
    } else {
      customer = {
        id: `KH${Date.now().toString(36).toUpperCase().slice(-5)}`,
        name,
        phone,
        email,
        totalRentals: 0,
        createdAt: new Date().toISOString().split('T')[0]
      };
      await addCustomer(customer);
    }
  } else if (name && customer.name !== name) {
    // Update name if changed
    customer.name = name;
    if (email) customer.email = email;
    await addCustomer({ ...customer }); // Put/Set handles updates
  }
  
  return customer;
};

export const syncAllCustomersFromOrders = async () => {
  const customerMap = new Map<string, {name: string, phone: string, ordersCount: number}>();
  
  // Group orders by phone number (strongest unique identifier we have for customers across multiple machines)
  MOCK_ORDERS.forEach(order => {
    if (order.status === 'Đã hủy') return;
    const phone = order.customerPhone.replace(/[^0-9]/g, '');
    if (!phone) return;
    
    if (!customerMap.has(phone)) {
      customerMap.set(phone, {
        name: order.customerName,
        phone: order.customerPhone,
        ordersCount: 1
      });
    } else {
      const existing = customerMap.get(phone)!;
      existing.ordersCount++;
    }
  });
  
  let syncedCount = 0;
  for (const [phone, info] of customerMap.entries()) {
    let customer = MOCK_CUSTOMERS.find(c => c.phone.replace(/[^0-9]/g, '') === phone);
    
    if (!customer) {
      // Find a customerId from one of the orders or generate new
      const order = MOCK_ORDERS.find(o => o.customerPhone.replace(/[^0-9]/g, '') === phone);
      customer = {
        id: order?.customerId || `KH${Date.now().toString(36).toUpperCase().slice(-5)}`,
        name: info.name,
        phone: info.phone,
        totalRentals: info.ordersCount,
        createdAt: new Date().toISOString().split('T')[0]
      };
      await addCustomer(customer);
      syncedCount++;
    } else {
      // Just update counts
      if (customer.totalRentals !== info.ordersCount) {
        customer.totalRentals = info.ordersCount;
        await localDb.customers.put(sanitizeData(customer));
        await setDoc(doc(db, 'customers', customer.id), sanitizeData(customer));
        syncedCount++;
      }
    }
  }
  
  if (syncedCount > 0) notifyListeners();
  return syncedCount;
};

export const syncOrderPaymentStatus = async (orderId: string) => {
  const order = MOCK_ORDERS.find(o => o.id === orderId);
  if (!order) return;

  const transactions = MOCK_TRANSACTIONS.filter(t => t.orderId === orderId && t.status === 'Thành công');
  
  const totalPaid = transactions.reduce((sum, t) => {
    if (t.type === 'Thu cọc' || t.type === 'Thu tiền thuê' || t.type === 'Thu phụ thu') {
      return sum + t.amount;
    }
    if (t.type === 'Hoàn cọc') {
      return sum - t.amount;
    }
    return sum;
  }, 0);

  let newStatus: PaymentStatus = 'Chưa thanh toán';
  
  if (totalPaid >= order.grandTotal && order.grandTotal > 0) {
    newStatus = 'Đã thanh toán đủ';
  } else if (totalPaid > 0) {
    newStatus = 'Đã cọc';
  } else if (transactions.some(t => t.type === 'Hoàn cọc') && totalPaid <= 0) {
    newStatus = 'Đã hoàn cọc';
  }

  if (order.paymentStatus !== newStatus) {
    order.paymentStatus = newStatus;
    // Call updateOrder without recursively calling syncCustomerStats if possible, 
    // but here we just use the existing updateOrder which is safe enough.
    const index = MOCK_ORDERS.findIndex(o => o.id === order.id);
    if (index !== -1) {
      MOCK_ORDERS[index] = order;
      notifyListeners();
      await localDb.orders.put(order);
      await setDoc(doc(db, 'orders', order.id), sanitizeData(order));
    }
  }
};

export const addTransaction = async (transaction: Transaction) => {
  try {
    MOCK_TRANSACTIONS.unshift(transaction);
    notifyListeners();
    await localDb.transactions.put(sanitizeData(transaction));
    await setDoc(doc(db, 'transactions', transaction.id), sanitizeData(transaction));

    // Automated update for related order
    if (transaction.orderId) {
      await syncOrderPaymentStatus(transaction.orderId);
    }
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
  { id: 'cat3', name: 'Váy Tiệc', group: 'Trang phục', subCategory: 'Luxury/Sự kiện', status: 'Hoạt động' },
  { id: 'cat4', name: 'Váy Tiệc', group: 'Trang phục', subCategory: 'Sexy/Bar', status: 'Hoạt động' },
  { id: 'cat11', name: 'Váy Đi Biển', group: 'Trang phục', subCategory: 'Maxi/Dạo phố', status: 'Hoạt động' },
  { id: 'cat12', name: 'Bikini', group: 'Trang phục', subCategory: 'Đồ bơi/Chụp ảnh', status: 'Hoạt động' },
  { id: 'cat10', name: 'Trang phục biểu diễn', group: 'Trang phục', subCategory: 'Sân khấu/Văn nghệ', status: 'Hoạt động' },
  { id: 'cat15', name: 'Cổ Phục', group: 'Trang phục', subCategory: 'Việt/Trung/Nhật', status: 'Hoạt động' },
  { id: 'cat13', name: 'Váy Cưới', group: 'Trang phục', subCategory: 'Pre-wedding', status: 'Hoạt động' },
  { id: 'cat14', name: 'Concept Chụp Ảnh', group: 'Trang phục', subCategory: 'Nghệ thuật', status: 'Hoạt động' },
  { id: 'cat5', name: 'Vest & Âu', group: 'Trang phục', subCategory: 'Nam/Nữ', status: 'Hoạt động' },
  { id: 'cat6', name: 'Phụ kiện', group: 'Phụ kiện', subCategory: 'Túi/Mũ cói', status: 'Hoạt động' },
  { id: 'cat7', name: 'Phụ kiện', group: 'Phụ kiện', subCategory: 'Trang sức/Vương miện', status: 'Hoạt động' },
  { id: 'cat8', name: 'Phụ kiện', group: 'Phụ kiện', subCategory: 'Giày/Dép', status: 'Hoạt động' },
  { id: 'cat9', name: 'Phụ kiện', group: 'Phụ kiện', subCategory: 'Kính/Nơ/Khác', status: 'Hoạt động' }
];

// Initial data migration check (if needed)
export const reconcileInventoryWithProducts = async () => {
  let createdCount = 0;
  let deletedCount = 0;
  
  // 1. Remove inventory items that point to non-existent products
  for (let i = MOCK_INVENTORY.length - 1; i >= 0; i--) {
    const inv = MOCK_INVENTORY[i];
    const product = MOCK_PRODUCTS.find(p => p.id === inv.productId && !p.deletedAt);
    if (!product) {
      MOCK_INVENTORY.splice(i, 1);
      await localDb.inventory.delete(inv.id);
      await deleteDoc(doc(db, 'inventory', inv.id)).catch(() => {});
      deletedCount++;
    }
  }

  // 2. Ensure each product has inventory items for its defined colors and sizes
  for (const product of MOCK_PRODUCTS) {
    if (product.deletedAt) continue;

    for (const color of product.colors) {
      for (const size of product.sizes) {
        const existingIndex = MOCK_INVENTORY.findIndex(inv => 
          inv.productId === product.id && 
          inv.color === color && 
          inv.size === size
        );

        if (existingIndex === -1) {
          const newItem: InventoryItem = {
            id: `${product.id}-SKU-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
            productId: product.id,
            sku: `${product.id}-${color.substring(0,3).toUpperCase()}-${size.toUpperCase()}`,
            color,
            size,
            status: 'Sẵn sàng',
            quality: 'Mới',
            rentalCount: 0,
            quantity: 1
          };
          MOCK_INVENTORY.push(newItem);
          await localDb.inventory.put(newItem);
          await setDoc(doc(db, 'inventory', newItem.id), sanitizeData(newItem)).catch(() => {});
          createdCount++;
        } else {
          // Force quantity to 1 for existing items if user requested uniform count
          const existing = MOCK_INVENTORY[existingIndex];
          if (existing.quantity !== 1) {
            existing.quantity = 1;
            // If it was 'Đang cho thuê' because qty was 0, but we force to 1, mark it as 'Sẵn sàng'?
            // Actually, usually 1 means it's available unless it's currently rented.
            // But if the user says "all products have quantity 1", they likely want to reset stocks.
            if (existing.status === 'Đang cho thuê' && existing.quantity > 0) {
              existing.status = 'Sẵn sàng';
            }
            
            await localDb.inventory.put(existing);
            await setDoc(doc(db, 'inventory', existing.id), sanitizeData(existing)).catch(() => {});
            createdCount++; // reused for 'updated' count for simplicity in alert
          }
        }
      }
    }
  }

  if (createdCount > 0 || deletedCount > 0) notifyListeners();
  return { createdCount, deletedCount };
};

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

export const migrateProductCategories = async () => {
  if (auth.currentUser?.email !== OWNER_EMAIL) return { success: false, message: 'Chỉ chủ tiệm mới có quyền thực hiện.' };

  const moves = [
    { targetCategoryId: 'cat11', productIds: ['SP004', 'SP006', 'SP003', 'SP002', 'SP021', 'SP005', 'VA-22'] },
    { targetCategoryId: 'cat13', productIds: ['SP04', 'SP022'] }
  ];

  let count = 0;
  for (const move of moves) {
    for (const pid of move.productIds) {
      const product = MOCK_PRODUCTS.find(p => p.id === pid);
      if (product && product.categoryId !== move.targetCategoryId) {
        await updateProduct({ ...product, categoryId: move.targetCategoryId });
        count++;
      }
    }
  }

  if (count > 0) notifyListeners();
  return { success: true, count };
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

// Note: migrateInitialData is manually triggered or restricted to avoid 
// unnecessary reads on every component mount.
export const initializeAppFirstTime = async () => {
  try {
    const catsSnapshot = await getDocs(collection(db, 'categories'));
    if (catsSnapshot.empty) {
      console.log("Database empty, initializing sample data...");
      await restoreAllData();
    }
  } catch {
    console.log("Initialization skipped (likely quota or network issue)");
  }
};
