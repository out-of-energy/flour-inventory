import { and, desc, eq, gte, like, lte, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  InsertUser,
  customers,
  inventory,
  inventoryLogs,
  products,
  purchaseOrderItems,
  purchaseOrders,
  saleOrderItems,
  saleOrders,
  suppliers,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ============================================================
// 用户相关
// ============================================================
export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) { console.warn("[Database] Cannot upsert user: database not available"); return; }
  try {
    const values: InsertUser = { openId: user.openId };
    const updateSet: Record<string, unknown> = {};
    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];
    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };
    textFields.forEach(assignNullable);
    if (user.lastSignedIn !== undefined) { values.lastSignedIn = user.lastSignedIn; updateSet.lastSignedIn = user.lastSignedIn; }
    if (user.role !== undefined) { values.role = user.role; updateSet.role = user.role; }
    else if (user.openId === ENV.ownerOpenId) { values.role = "admin"; updateSet.role = "admin"; }
    if (!values.lastSignedIn) values.lastSignedIn = new Date();
    if (Object.keys(updateSet).length === 0) updateSet.lastSignedIn = new Date();
    await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
  } catch (error) { console.error("[Database] Failed to upsert user:", error); throw error; }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// ============================================================
// 产品相关
// ============================================================
export async function getProducts(search?: string) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [eq(products.isActive, "1")];
  if (search) conditions.push(like(products.name, `%${search}%`));
  return db.select().from(products).where(and(...conditions)).orderBy(desc(products.createdAt));
}

export async function getProductById(id: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return result[0];
}

export async function createProduct(data: typeof products.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(products).values(data);
  const insertId = (result[0] as any).insertId;
  // 同时初始化库存记录
  await db.insert(inventory).values({ productId: insertId, quantity: 0 });
  return insertId;
}

export async function updateProduct(id: number, data: Partial<typeof products.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(products).set(data).where(eq(products.id, id));
}

export async function deleteProduct(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(products).set({ isActive: "0" }).where(eq(products.id, id));
}

// ============================================================
// 供应商相关
// ============================================================
export async function getSuppliers(search?: string) {
  const db = await getDb();
  if (!db) return [];
  if (search) return db.select().from(suppliers).where(like(suppliers.name, `%${search}%`)).orderBy(desc(suppliers.createdAt));
  return db.select().from(suppliers).orderBy(desc(suppliers.createdAt));
}

export async function createSupplier(data: typeof suppliers.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(suppliers).values(data);
  return (result[0] as any).insertId;
}

export async function updateSupplier(id: number, data: Partial<typeof suppliers.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(suppliers).set(data).where(eq(suppliers.id, id));
}

export async function deleteSupplier(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(suppliers).where(eq(suppliers.id, id));
}

// ============================================================
// 客户相关
// ============================================================
export async function getCustomers(search?: string) {
  const db = await getDb();
  if (!db) return [];
  if (search) return db.select().from(customers).where(like(customers.name, `%${search}%`)).orderBy(desc(customers.createdAt));
  return db.select().from(customers).orderBy(desc(customers.createdAt));
}

export async function createCustomer(data: typeof customers.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(customers).values(data);
  return (result[0] as any).insertId;
}

export async function updateCustomer(id: number, data: Partial<typeof customers.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.update(customers).set(data).where(eq(customers.id, id));
}

export async function deleteCustomer(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  await db.delete(customers).where(eq(customers.id, id));
}

// ============================================================
// 库存相关
// ============================================================
export async function getInventoryList() {
  const db = await getDb();
  if (!db) return [];
  return db
    .select({
      id: inventory.id,
      productId: inventory.productId,
      quantity: inventory.quantity,
      updatedAt: inventory.updatedAt,
      productName: products.name,
      brand: products.brand,
      spec: products.spec,
      unit: products.unit,
      alertStock: products.alertStock,
      costPrice: products.costPrice,
      salePrice: products.salePrice,
      category: products.category,
    })
    .from(inventory)
    .innerJoin(products, and(eq(inventory.productId, products.id), eq(products.isActive, "1")))
    .orderBy(products.name);
}

export async function getInventoryByProductId(productId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(inventory).where(eq(inventory.productId, productId)).limit(1);
  return result[0];
}

export async function adjustInventory(productId: number, changeQty: number, changeType: "purchase" | "sale" | "adjust", refId?: number, remark?: string) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  // 获取当前库存
  const inv = await getInventoryByProductId(productId);
  const currentQty = inv ? inv.quantity : 0;
  const afterQty = currentQty + changeQty;
  if (inv) {
    await db.update(inventory).set({ quantity: afterQty }).where(eq(inventory.productId, productId));
  } else {
    await db.insert(inventory).values({ productId, quantity: afterQty });
  }
  // 记录流水
  await db.insert(inventoryLogs).values({ productId, changeType, changeQty, afterQty, refId, remark });
  return afterQty;
}

export async function getInventoryLogs(productId?: number, limit = 50) {
  const db = await getDb();
  if (!db) return [];
  const conditions = productId ? [eq(inventoryLogs.productId, productId)] : [];
  return db
    .select({
      id: inventoryLogs.id,
      productId: inventoryLogs.productId,
      changeType: inventoryLogs.changeType,
      changeQty: inventoryLogs.changeQty,
      afterQty: inventoryLogs.afterQty,
      refId: inventoryLogs.refId,
      remark: inventoryLogs.remark,
      createdAt: inventoryLogs.createdAt,
      productName: products.name,
    })
    .from(inventoryLogs)
    .leftJoin(products, eq(inventoryLogs.productId, products.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(inventoryLogs.createdAt))
    .limit(limit);
}

// ============================================================
// 进货单相关
// ============================================================
export async function getPurchaseOrders(params?: { startDate?: Date; endDate?: Date; supplierId?: number }) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (params?.supplierId) conditions.push(eq(purchaseOrders.supplierId, params.supplierId));
  if (params?.startDate) conditions.push(gte(purchaseOrders.orderDate, params.startDate));
  if (params?.endDate) conditions.push(lte(purchaseOrders.orderDate, params.endDate));
  return db
    .select()
    .from(purchaseOrders)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(purchaseOrders.orderDate));
}

export async function getPurchaseOrderById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const orders = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, id)).limit(1);
  if (!orders[0]) return null;
  const items = await db.select().from(purchaseOrderItems).where(eq(purchaseOrderItems.orderId, id));
  return { ...orders[0], items };
}

export async function createPurchaseOrder(
  order: typeof purchaseOrders.$inferInsert,
  items: Array<typeof purchaseOrderItems.$inferInsert>
) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(purchaseOrders).values(order);
  const orderId = (result[0] as any).insertId;
  for (const item of items) {
    await db.insert(purchaseOrderItems).values({ ...item, orderId });
    // 增加库存
    await adjustInventory(item.productId!, item.quantity, "purchase", orderId, `进货单${order.orderNo}`);
  }
  return orderId;
}

export async function deletePurchaseOrder(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  // 回滚库存
  const items = await db.select().from(purchaseOrderItems).where(eq(purchaseOrderItems.orderId, id));
  for (const item of items) {
    await adjustInventory(item.productId, -item.quantity, "adjust", id, "撤销进货单");
  }
  await db.update(purchaseOrders).set({ status: "cancelled" }).where(eq(purchaseOrders.id, id));
}

// ============================================================
// 销售单相关
// ============================================================
export async function getSaleOrders(params?: { startDate?: Date; endDate?: Date; customerId?: number }) {
  const db = await getDb();
  if (!db) return [];
  const conditions = [];
  if (params?.customerId) conditions.push(eq(saleOrders.customerId, params.customerId));
  if (params?.startDate) conditions.push(gte(saleOrders.orderDate, params.startDate));
  if (params?.endDate) conditions.push(lte(saleOrders.orderDate, params.endDate));
  return db
    .select()
    .from(saleOrders)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(saleOrders.orderDate));
}

export async function getSaleOrderById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const orders = await db.select().from(saleOrders).where(eq(saleOrders.id, id)).limit(1);
  if (!orders[0]) return null;
  const items = await db.select().from(saleOrderItems).where(eq(saleOrderItems.orderId, id));
  return { ...orders[0], items };
}

export async function createSaleOrder(
  order: typeof saleOrders.$inferInsert,
  items: Array<typeof saleOrderItems.$inferInsert>
) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const result = await db.insert(saleOrders).values(order);
  const orderId = (result[0] as any).insertId;
  for (const item of items) {
    await db.insert(saleOrderItems).values({ ...item, orderId });
    // 减少库存
    await adjustInventory(item.productId!, -item.quantity, "sale", orderId, `销售单${order.orderNo}`);
  }
  // 更新客户应收账款
  if (order.customerId && order.debtAmount && order.debtAmount > 0) {
    await db
      .update(customers)
      .set({ receivable: sql`receivable + ${order.debtAmount}` })
      .where(eq(customers.id, order.customerId));
  }
  return orderId;
}

export async function deleteSaleOrder(id: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const order = await getSaleOrderById(id);
  if (!order) return;
  // 回滚库存
  for (const item of order.items) {
    await adjustInventory(item.productId, item.quantity, "adjust", id, "撤销销售单");
  }
  // 回滚客户应收账款
  if (order.customerId && order.debtAmount > 0) {
    await db
      .update(customers)
      .set({ receivable: sql`receivable - ${order.debtAmount}` })
      .where(eq(customers.id, order.customerId));
  }
  await db.update(saleOrders).set({ status: "cancelled" }).where(eq(saleOrders.id, id));
}

export async function collectPayment(orderId: number, amount: number) {
  const db = await getDb();
  if (!db) throw new Error("DB not available");
  const order = await getSaleOrderById(orderId);
  if (!order) throw new Error("Order not found");
  const newPaid = order.paidAmount + amount;
  const newDebt = Math.max(0, order.totalAmount - newPaid);
  await db.update(saleOrders).set({ paidAmount: newPaid, debtAmount: newDebt }).where(eq(saleOrders.id, orderId));
  // 更新客户应收账款
  if (order.customerId) {
    await db
      .update(customers)
      .set({ receivable: sql`receivable - ${amount}` })
      .where(eq(customers.id, order.customerId));
  }
}

// ============================================================
// 数据统计
// ============================================================
export async function getDashboardStats() {
  const db = await getDb();
  if (!db) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  // 今日销售额
  const todaySales = await db
    .select({ total: sql<number>`COALESCE(SUM(totalAmount), 0)` })
    .from(saleOrders)
    .where(and(gte(saleOrders.orderDate, today), lte(saleOrders.orderDate, tomorrow), eq(saleOrders.status, "completed")));

  // 本月销售额
  const monthSales = await db
    .select({ total: sql<number>`COALESCE(SUM(totalAmount), 0)` })
    .from(saleOrders)
    .where(and(gte(saleOrders.orderDate, monthStart), eq(saleOrders.status, "completed")));

  // 本月进货额
  const monthPurchase = await db
    .select({ total: sql<number>`COALESCE(SUM(totalAmount), 0)` })
    .from(purchaseOrders)
    .where(and(gte(purchaseOrders.orderDate, monthStart), eq(purchaseOrders.status, "completed")));

  // 总应收账款
  const totalReceivable = await db
    .select({ total: sql<number>`COALESCE(SUM(receivable), 0)` })
    .from(customers);

  // 库存预警数量（库存低于预警值的产品数）
  const alertCount = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(inventory)
    .innerJoin(products, and(eq(inventory.productId, products.id), eq(products.isActive, "1")))
    .where(sql`inventory.quantity <= products.alertStock`);

  // 本月利润（销售额 - 进货成本）
  const monthProfit = await db
    .select({ total: sql<number>`COALESCE(SUM(subtotal - costPrice * quantity), 0)` })
    .from(saleOrderItems)
    .innerJoin(saleOrders, and(eq(saleOrderItems.orderId, saleOrders.id), eq(saleOrders.status, "completed"), gte(saleOrders.orderDate, monthStart)));

  return {
    todaySales: Number(todaySales[0]?.total ?? 0),
    monthSales: Number(monthSales[0]?.total ?? 0),
    monthPurchase: Number(monthPurchase[0]?.total ?? 0),
    totalReceivable: Number(totalReceivable[0]?.total ?? 0),
    alertCount: Number(alertCount[0]?.count ?? 0),
    monthProfit: Number(monthProfit[0]?.total ?? 0),
  };
}

export async function getSalesTrend(days = 7) {
  const db = await getDb();
  if (!db) return [];
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days + 1);
  startDate.setHours(0, 0, 0, 0);
  return db
    .select({
      date: sql<string>`DATE(orderDate)`,
      total: sql<number>`COALESCE(SUM(totalAmount), 0)`,
      count: sql<number>`COUNT(*)`,
    })
    .from(saleOrders)
    .where(and(gte(saleOrders.orderDate, startDate), eq(saleOrders.status, "completed")))
    .groupBy(sql`DATE(orderDate)`)
    .orderBy(sql`DATE(orderDate)`);
}
