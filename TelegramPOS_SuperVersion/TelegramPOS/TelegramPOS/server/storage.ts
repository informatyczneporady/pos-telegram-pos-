import { 
  categories, type Category, type InsertCategory,
  products, type Product, type InsertProduct,
  customers, type Customer, type InsertCustomer,
  suppliers, type Supplier, type InsertSupplier,
  paymentMethods, type PaymentMethod, type InsertPaymentMethod,
  promotions, type Promotion, type InsertPromotion,
  registerSessions, type RegisterSession, type InsertRegisterSession,
  orders, type Order, type InsertOrder,
  orderItems, type OrderItem, type InsertOrderItem,
  inventoryMovements, type InventoryMovement, type InsertInventoryMovement,
  settings, type Setting, type InsertSetting,
  users, type User, type InsertUser,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, sql, gte, lte } from "drizzle-orm";

export interface IStorage {
  // Categories
  getCategories(): Promise<Category[]>;
  getCategory(id: number): Promise<Category | undefined>;
  createCategory(data: InsertCategory): Promise<Category>;
  updateCategory(id: number, data: Partial<InsertCategory>): Promise<Category | undefined>;
  deleteCategory(id: number): Promise<void>;

  // Products
  getProducts(): Promise<Product[]>;
  getProduct(id: number): Promise<Product | undefined>;
  createProduct(data: InsertProduct): Promise<Product>;
  updateProduct(id: number, data: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: number): Promise<void>;

  // Customers
  getCustomers(): Promise<Customer[]>;
  getCustomer(id: number): Promise<Customer | undefined>;
  createCustomer(data: InsertCustomer): Promise<Customer>;
  updateCustomer(id: number, data: Partial<InsertCustomer>): Promise<Customer | undefined>;
  deleteCustomer(id: number): Promise<void>;

  // Suppliers
  getSuppliers(): Promise<Supplier[]>;
  getSupplier(id: number): Promise<Supplier | undefined>;
  createSupplier(data: InsertSupplier): Promise<Supplier>;
  updateSupplier(id: number, data: Partial<InsertSupplier>): Promise<Supplier | undefined>;
  deleteSupplier(id: number): Promise<void>;

  // Payment Methods
  getPaymentMethods(): Promise<PaymentMethod[]>;
  getPaymentMethod(id: number): Promise<PaymentMethod | undefined>;
  createPaymentMethod(data: InsertPaymentMethod): Promise<PaymentMethod>;
  updatePaymentMethod(id: number, data: Partial<InsertPaymentMethod>): Promise<PaymentMethod | undefined>;
  deletePaymentMethod(id: number): Promise<void>;

  // Promotions
  getPromotions(): Promise<Promotion[]>;
  getPromotion(id: number): Promise<Promotion | undefined>;
  getPromotionByCode(code: string): Promise<Promotion | undefined>;
  createPromotion(data: InsertPromotion): Promise<Promotion>;
  updatePromotion(id: number, data: Partial<InsertPromotion>): Promise<Promotion | undefined>;
  deletePromotion(id: number): Promise<void>;

  // Register Sessions
  getCurrentRegisterSession(): Promise<RegisterSession | undefined>;
  getRegisterSessions(): Promise<RegisterSession[]>;
  openRegisterSession(data: InsertRegisterSession): Promise<RegisterSession>;
  closeRegisterSession(id: number, data: Partial<InsertRegisterSession>): Promise<RegisterSession | undefined>;
  updateRegisterExpectedCash(id: number, amount: string): Promise<RegisterSession | undefined>;

  // Orders
  getOrders(): Promise<Order[]>;
  getOrder(id: number): Promise<Order | undefined>;
  getOrdersByCustomer(customerId: number): Promise<Order[]>;
  createOrder(data: InsertOrder): Promise<Order>;
  updateOrderStatus(id: number, status: string): Promise<Order | undefined>;

  // Order Items
  getOrderItems(orderId: number): Promise<OrderItem[]>;
  createOrderItem(data: InsertOrderItem): Promise<OrderItem>;

  // Inventory Movements
  getInventoryMovements(): Promise<InventoryMovement[]>;
  createInventoryMovement(data: InsertInventoryMovement): Promise<InventoryMovement>;

  // Settings
  getSetting(key: string): Promise<Setting | undefined>;
  setSetting(key: string, value: string, type?: string): Promise<Setting>;

  // Users (legacy)
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
}

export class DatabaseStorage implements IStorage {
  // Categories
  async getCategories(): Promise<Category[]> {
    return db.select().from(categories).orderBy(categories.name);
  }

  async getCategory(id: number): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category;
  }

  async createCategory(data: InsertCategory): Promise<Category> {
    const [category] = await db.insert(categories).values(data).returning();
    return category;
  }

  async updateCategory(id: number, data: Partial<InsertCategory>): Promise<Category | undefined> {
    const [category] = await db.update(categories).set(data).where(eq(categories.id, id)).returning();
    return category;
  }

  async deleteCategory(id: number): Promise<void> {
    await db.delete(categories).where(eq(categories.id, id));
  }

  // Products
  async getProducts(): Promise<Product[]> {
    return db.select().from(products).orderBy(products.name);
  }

  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async createProduct(data: InsertProduct): Promise<Product> {
    const [product] = await db.insert(products).values(data).returning();
    return product;
  }

  async updateProduct(id: number, data: Partial<InsertProduct>): Promise<Product | undefined> {
    const [product] = await db.update(products).set(data).where(eq(products.id, id)).returning();
    return product;
  }

  async deleteProduct(id: number): Promise<void> {
    await db.delete(products).where(eq(products.id, id));
  }

  // Customers
  async getCustomers(): Promise<Customer[]> {
    return db.select().from(customers).orderBy(customers.name);
  }

  async getCustomer(id: number): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer;
  }

  async createCustomer(data: InsertCustomer): Promise<Customer> {
    const [customer] = await db.insert(customers).values(data).returning();
    return customer;
  }

  async updateCustomer(id: number, data: Partial<InsertCustomer>): Promise<Customer | undefined> {
    const [customer] = await db.update(customers).set(data).where(eq(customers.id, id)).returning();
    return customer;
  }

  async deleteCustomer(id: number): Promise<void> {
    await db.delete(customers).where(eq(customers.id, id));
  }

  // Suppliers
  async getSuppliers(): Promise<Supplier[]> {
    return db.select().from(suppliers).orderBy(suppliers.name);
  }

  async getSupplier(id: number): Promise<Supplier | undefined> {
    const [supplier] = await db.select().from(suppliers).where(eq(suppliers.id, id));
    return supplier;
  }

  async createSupplier(data: InsertSupplier): Promise<Supplier> {
    const [supplier] = await db.insert(suppliers).values(data).returning();
    return supplier;
  }

  async updateSupplier(id: number, data: Partial<InsertSupplier>): Promise<Supplier | undefined> {
    const [supplier] = await db.update(suppliers).set(data).where(eq(suppliers.id, id)).returning();
    return supplier;
  }

  async deleteSupplier(id: number): Promise<void> {
    await db.delete(suppliers).where(eq(suppliers.id, id));
  }

  // Payment Methods
  async getPaymentMethods(): Promise<PaymentMethod[]> {
    return db.select().from(paymentMethods).orderBy(paymentMethods.sortOrder, paymentMethods.name);
  }

  async getPaymentMethod(id: number): Promise<PaymentMethod | undefined> {
    const [method] = await db.select().from(paymentMethods).where(eq(paymentMethods.id, id));
    return method;
  }

  async createPaymentMethod(data: InsertPaymentMethod): Promise<PaymentMethod> {
    const [method] = await db.insert(paymentMethods).values(data).returning();
    return method;
  }

  async updatePaymentMethod(id: number, data: Partial<InsertPaymentMethod>): Promise<PaymentMethod | undefined> {
    const [method] = await db.update(paymentMethods).set(data).where(eq(paymentMethods.id, id)).returning();
    return method;
  }

  async deletePaymentMethod(id: number): Promise<void> {
    await db.delete(paymentMethods).where(eq(paymentMethods.id, id));
  }

  // Promotions
  async getPromotions(): Promise<Promotion[]> {
    return db.select().from(promotions).orderBy(promotions.name);
  }

  async getPromotion(id: number): Promise<Promotion | undefined> {
    const [promotion] = await db.select().from(promotions).where(eq(promotions.id, id));
    return promotion;
  }

  async getPromotionByCode(code: string): Promise<Promotion | undefined> {
    const [promotion] = await db.select().from(promotions)
      .where(and(
        eq(promotions.code, code.toUpperCase()),
        eq(promotions.isActive, true)
      ));
    return promotion;
  }

  async createPromotion(data: InsertPromotion): Promise<Promotion> {
    const [promotion] = await db.insert(promotions).values({
      ...data,
      code: data.code?.toUpperCase(),
    }).returning();
    return promotion;
  }

  async updatePromotion(id: number, data: Partial<InsertPromotion>): Promise<Promotion | undefined> {
    const [promotion] = await db.update(promotions).set({
      ...data,
      code: data.code?.toUpperCase(),
    }).where(eq(promotions.id, id)).returning();
    return promotion;
  }

  async deletePromotion(id: number): Promise<void> {
    await db.delete(promotions).where(eq(promotions.id, id));
  }

  // Register Sessions
  async getCurrentRegisterSession(): Promise<RegisterSession | undefined> {
    const [session] = await db.select().from(registerSessions)
      .where(eq(registerSessions.status, "open"))
      .orderBy(desc(registerSessions.openedAt))
      .limit(1);
    return session;
  }

  async getRegisterSessions(): Promise<RegisterSession[]> {
    return db.select().from(registerSessions).orderBy(desc(registerSessions.openedAt));
  }

  async openRegisterSession(data: InsertRegisterSession): Promise<RegisterSession> {
    const [session] = await db.insert(registerSessions).values({
      ...data,
      status: "open",
    }).returning();
    return session;
  }

  async closeRegisterSession(id: number, data: Partial<InsertRegisterSession>): Promise<RegisterSession | undefined> {
    const [session] = await db.update(registerSessions).set({
      ...data,
      closedAt: new Date(),
      status: "closed",
    }).where(eq(registerSessions.id, id)).returning();
    return session;
  }

  async updateRegisterExpectedCash(id: number, amount: string): Promise<RegisterSession | undefined> {
    const [session] = await db.update(registerSessions).set({
      expectedCash: amount,
    }).where(eq(registerSessions.id, id)).returning();
    return session;
  }

  // Orders
  async getOrders(): Promise<Order[]> {
    return db.select().from(orders).orderBy(desc(orders.createdAt));
  }

  async getOrder(id: number): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order;
  }

  async getOrdersByCustomer(customerId: number): Promise<Order[]> {
    return db.select().from(orders)
      .where(eq(orders.customerId, customerId))
      .orderBy(desc(orders.createdAt));
  }

  async createOrder(data: InsertOrder): Promise<Order> {
    const [order] = await db.insert(orders).values(data).returning();
    return order;
  }

  async updateOrderStatus(id: number, status: string): Promise<Order | undefined> {
    const [order] = await db.update(orders).set({ status }).where(eq(orders.id, id)).returning();
    return order;
  }

  // Order Items
  async getOrderItems(orderId: number): Promise<OrderItem[]> {
    return db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  }

  async createOrderItem(data: InsertOrderItem): Promise<OrderItem> {
    const [item] = await db.insert(orderItems).values(data).returning();
    return item;
  }

  // Inventory Movements
  async getInventoryMovements(): Promise<InventoryMovement[]> {
    return db.select().from(inventoryMovements).orderBy(desc(inventoryMovements.createdAt));
  }

  async createInventoryMovement(data: InsertInventoryMovement): Promise<InventoryMovement> {
    const [movement] = await db.insert(inventoryMovements).values(data).returning();
    return movement;
  }

  // Settings
  async getSetting(key: string): Promise<Setting | undefined> {
    const [setting] = await db.select().from(settings).where(eq(settings.key, key));
    return setting;
  }

  async setSetting(key: string, value: string, type: string = "string"): Promise<Setting> {
    const existing = await this.getSetting(key);
    if (existing) {
      const [setting] = await db.update(settings).set({ value, type }).where(eq(settings.key, key)).returning();
      return setting;
    }
    const [setting] = await db.insert(settings).values({ key, value, type }).returning();
    return setting;
  }

  // Users (legacy)
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }
}




// ----------------- ADDED STORAGE HELPERS -----------------
// adjustCustomerLoyaltyPoints(id, delta, meta)
async adjustCustomerLoyaltyPoints(id: number, delta: number, meta?: { note?: string }): Promise<any> {
  // minimal implementation: update customers.loyaltyPoints
  const cust = await this.getCustomer(id);
  if (!cust) throw new Error("Customer not found");
  const current = Number(cust.loyaltyPoints || 0);
  const newPoints = Math.max(0, current + Number(delta));
  await db.update(customers).set({ loyaltyPoints: newPoints }).where(eq(customers.id, id));
  // optional: create loyalty transaction if table exists
  try {
    await db.insert(loyaltyTransactions).values({
      customerId: id,
      points: delta,
      type: delta >= 0 ? "earn" : "redeem",
      reference: null,
      note: meta?.note || null,
    }).onConflictDoNothing();
  } catch (e) {
    // ignore if table not present
  }
  return { id, loyaltyPoints: newPoints };
}

// createInventoryMovement
async createInventoryMovement(data: InsertInventoryMovement): Promise<any> {
  const [mv] = await db.insert(inventoryMovements).values(data).returning();
  return mv;
}

// getPromotions
async getPromotions(): Promise<any[]> {
  try {
    return await db.select().from(promotions);
  } catch (e) {
    return [];
  }
}

// expose these on export


export const storage = new DatabaseStorage();