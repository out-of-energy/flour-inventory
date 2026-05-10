import {
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
  decimal,
  bigint,
} from "drizzle-orm/mysql-core";

// ============================================================
// 用户表（认证基础）
// ============================================================
export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ============================================================
// 供应商表
// ============================================================
export const suppliers = mysqlTable("suppliers", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  contact: varchar("contact", { length: 50 }),
  phone: varchar("phone", { length: 20 }),
  address: text("address"),
  remark: text("remark"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Supplier = typeof suppliers.$inferSelect;
export type InsertSupplier = typeof suppliers.$inferInsert;

// ============================================================
// 客户表
// ============================================================
export const customers = mysqlTable("customers", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  contact: varchar("contact", { length: 50 }),
  phone: varchar("phone", { length: 20 }),
  address: text("address"),
  // 应收账款（欠款余额，单位：分）
  receivable: bigint("receivable", { mode: "number" }).default(0).notNull(),
  remark: text("remark"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = typeof customers.$inferInsert;

// ============================================================
// 产品表
// ============================================================
export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  brand: varchar("brand", { length: 50 }).default("陈克明"),
  category: varchar("category", { length: 50 }),
  spec: varchar("spec", { length: 100 }), // 规格，如 5kg/袋
  unit: varchar("unit", { length: 20 }).default("袋"), // 单位
  // 进价（单位：分）
  costPrice: bigint("costPrice", { mode: "number" }).default(0).notNull(),
  // 售价（单位：分）
  salePrice: bigint("salePrice", { mode: "number" }).default(0).notNull(),
  // 库存预警数量
  alertStock: int("alertStock").default(10).notNull(),
  remark: text("remark"),
  isActive: mysqlEnum("isActive", ["1", "0"]).default("1").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

// ============================================================
// 库存表（每个产品一条记录）
// ============================================================
export const inventory = mysqlTable("inventory", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  quantity: int("quantity").default(0).notNull(), // 当前库存数量
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Inventory = typeof inventory.$inferSelect;
export type InsertInventory = typeof inventory.$inferInsert;

// ============================================================
// 库存流水表
// ============================================================
export const inventoryLogs = mysqlTable("inventory_logs", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull(),
  changeType: mysqlEnum("changeType", ["purchase", "sale", "adjust"]).notNull(),
  changeQty: int("changeQty").notNull(), // 正数增加，负数减少
  afterQty: int("afterQty").notNull(), // 变动后数量
  refId: int("refId"), // 关联单据ID（进货单/销售单）
  remark: text("remark"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type InventoryLog = typeof inventoryLogs.$inferSelect;
export type InsertInventoryLog = typeof inventoryLogs.$inferInsert;

// ============================================================
// 进货单表
// ============================================================
export const purchaseOrders = mysqlTable("purchase_orders", {
  id: int("id").autoincrement().primaryKey(),
  orderNo: varchar("orderNo", { length: 32 }).notNull().unique(),
  supplierId: int("supplierId"),
  supplierName: varchar("supplierName", { length: 100 }), // 冗余字段，防止供应商被删
  // 总金额（单位：分）
  totalAmount: bigint("totalAmount", { mode: "number" }).default(0).notNull(),
  // 已付金额（单位：分）
  paidAmount: bigint("paidAmount", { mode: "number" }).default(0).notNull(),
  status: mysqlEnum("status", ["pending", "completed", "cancelled"]).default("completed").notNull(),
  remark: text("remark"),
  orderDate: timestamp("orderDate").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type PurchaseOrder = typeof purchaseOrders.$inferSelect;
export type InsertPurchaseOrder = typeof purchaseOrders.$inferInsert;

// ============================================================
// 进货单明细表
// ============================================================
export const purchaseOrderItems = mysqlTable("purchase_order_items", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  productId: int("productId").notNull(),
  productName: varchar("productName", { length: 100 }).notNull(), // 冗余
  spec: varchar("spec", { length: 100 }),
  unit: varchar("unit", { length: 20 }),
  quantity: int("quantity").notNull(),
  // 单价（单位：分）
  unitPrice: bigint("unitPrice", { mode: "number" }).notNull(),
  // 小计（单位：分）
  subtotal: bigint("subtotal", { mode: "number" }).notNull(),
});

export type PurchaseOrderItem = typeof purchaseOrderItems.$inferSelect;
export type InsertPurchaseOrderItem = typeof purchaseOrderItems.$inferInsert;

// ============================================================
// 销售单表
// ============================================================
export const saleOrders = mysqlTable("sale_orders", {
  id: int("id").autoincrement().primaryKey(),
  orderNo: varchar("orderNo", { length: 32 }).notNull().unique(),
  customerId: int("customerId"),
  customerName: varchar("customerName", { length: 100 }), // 冗余字段
  // 总金额（单位：分）
  totalAmount: bigint("totalAmount", { mode: "number" }).default(0).notNull(),
  // 实收金额（单位：分）
  paidAmount: bigint("paidAmount", { mode: "number" }).default(0).notNull(),
  // 欠款（单位：分）
  debtAmount: bigint("debtAmount", { mode: "number" }).default(0).notNull(),
  status: mysqlEnum("status", ["pending", "completed", "cancelled"]).default("completed").notNull(),
  remark: text("remark"),
  orderDate: timestamp("orderDate").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type SaleOrder = typeof saleOrders.$inferSelect;
export type InsertSaleOrder = typeof saleOrders.$inferInsert;

// ============================================================
// 销售单明细表
// ============================================================
export const saleOrderItems = mysqlTable("sale_order_items", {
  id: int("id").autoincrement().primaryKey(),
  orderId: int("orderId").notNull(),
  productId: int("productId").notNull(),
  productName: varchar("productName", { length: 100 }).notNull(), // 冗余
  spec: varchar("spec", { length: 100 }),
  unit: varchar("unit", { length: 20 }),
  quantity: int("quantity").notNull(),
  // 单价（单位：分）
  unitPrice: bigint("unitPrice", { mode: "number" }).notNull(),
  // 小计（单位：分）
  subtotal: bigint("subtotal", { mode: "number" }).notNull(),
  // 成本价（用于利润计算，单位：分）
  costPrice: bigint("costPrice", { mode: "number" }).default(0).notNull(),
});

export type SaleOrderItem = typeof saleOrderItems.$inferSelect;
export type InsertSaleOrderItem = typeof saleOrderItems.$inferInsert;
