import { localDb } from './localDb';

export interface StorageStats {
  quota: number;
  usage: number;
  percentUsed: number;
  tableCounts: {
    categories: number;
    products: number;
    inventory: number;
    customers: number;
    orders: number;
    transactions: number;
  };
  lastCheck: string;
}

export const getStorageStats = async (): Promise<StorageStats> => {
  let quota = 0;
  let usage = 0;
  let percentUsed = 0;

  if (navigator.storage && navigator.storage.estimate) {
    const estimate = await navigator.storage.estimate();
    quota = estimate.quota || 0;
    usage = estimate.usage || 0;
    percentUsed = quota > 0 ? (usage / quota) * 100 : 0;
  }

  const tableCounts = {
    categories: await localDb.categories.count(),
    products: await localDb.products.count(),
    inventory: await localDb.inventory.count(),
    customers: await localDb.customers.count(),
    orders: await localDb.orders.count(),
    transactions: await localDb.transactions.count(),
  };

  return {
    quota,
    usage,
    percentUsed,
    tableCounts,
    lastCheck: new Date().toISOString(),
  };
};

export const formatBytes = (bytes: number, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};
