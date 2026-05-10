import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// 创建测试上下文
function createTestContext(): TrpcContext {
  return {
    user: {
      id: 999,
      openId: "test-user-999",
      email: "test@example.com",
      name: "Test User",
      loginMethod: "test",
      role: "user",
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: () => {},
    } as TrpcContext["res"],
  };
}

describe("Products Router", () => {
  const ctx = createTestContext();
  const caller = appRouter.createCaller(ctx);

  it("should list products", async () => {
    const result = await caller.products.list({ search: "" });
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThanOrEqual(0);
  });
});

describe("Customers Router", () => {
  const ctx = createTestContext();
  const caller = appRouter.createCaller(ctx);

  it("should list customers", async () => {
    const result = await caller.customers.list({ search: "" });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("Suppliers Router", () => {
  const ctx = createTestContext();
  const caller = appRouter.createCaller(ctx);

  it("should list suppliers", async () => {
    const result = await caller.suppliers.list({ search: "" });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("Inventory Router", () => {
  const ctx = createTestContext();
  const caller = appRouter.createCaller(ctx);

  it("should get inventory list", async () => {
    const result = await caller.inventory.list();
    expect(Array.isArray(result)).toBe(true);
  });

  it("should get inventory logs", async () => {
    const result = await caller.inventory.logs({ limit: 10 });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("Stats Router", () => {
  const ctx = createTestContext();
  const caller = appRouter.createCaller(ctx);

  it("should get dashboard stats", async () => {
    const result = await caller.stats.dashboard();
    expect(result).toBeDefined();
    expect(typeof result.todaySales).toBe("number");
  });

  it("should get sales trend", async () => {
    const result = await caller.stats.salesTrend({ days: 7 });
    expect(Array.isArray(result)).toBe(true);
  });
});

describe("Auth Router", () => {
  const ctx = createTestContext();
  const caller = appRouter.createCaller(ctx);

  it("should get current user", async () => {
    const result = await caller.auth.me();
    expect(result).toBeDefined();
    expect(result?.id).toBe(999);
  });
});
