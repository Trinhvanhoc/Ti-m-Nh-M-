import Dexie, { Table } from 'dexie';
import { Category, Product, InventoryItem, Customer, RentalOrder, Transaction, BankSettings } from '../types';

export class LocalDB extends Dexie {
  categories!: Table<Category>;
  products!: Table<Product>;
  inventory!: Table<InventoryItem>;
  customers!: Table<Customer>;
  orders!: Table<RentalOrder>;
  transactions!: Table<Transaction>;
  settings!: Table<{ id: string } & BankSettings>;
  backups!: Table<{ id: string; timestamp: string; data: unknown }>;

  constructor() {
    super('TiemNhaMiLocal');
    
    /**
     * CRITICAL: NEVER perform destructive schema changes (e.g. renaming primary keys) 
     * without implementing a data migration strategy. This application is used in production 
     * and must preserve all local data across version updates.
     */
    this.version(1).stores({
      categories: 'id, name, status',
      products: 'id, name, categoryId, status, isHot',
      inventory: 'id, productId, sku, status',
      customers: 'id, name, phone',
      orders: 'id, customerId, orderDate, status, paymentStatus',
      transactions: 'id, type, amount, date',
      settings: 'id',
      backups: 'id, timestamp'
    });
  }
}

export const localDb = new LocalDB();
