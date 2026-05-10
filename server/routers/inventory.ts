import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  adjustInventory,
  getDashboardStats,
  getInventoryList,
  getInventoryLogs,
  getSalesTrend,
} from "../db";

export const inventoryRouter = router({
  list: protectedProcedure.query(() => getInventoryList()),

  logs: protectedProcedure
    .input(z.object({ productId: z.number().optional(), limit: z.number().optional() }).optional())
    .query(({ input }) => getInventoryLogs(input?.productId, input?.limit ?? 50)),

  adjust: protectedProcedure
    .input(
      z.object({
        productId: z.number(),
        quantity: z.number().int(), // 正数或负数
        remark: z.string().optional(),
      })
    )
    .mutation(({ input }) =>
      adjustInventory(input.productId, input.quantity, "adjust", undefined, input.remark)
    ),
});

export const statsRouter = router({
  dashboard: protectedProcedure.query(() => getDashboardStats()),
  salesTrend: protectedProcedure
    .input(z.object({ days: z.number().optional() }).optional())
    .query(({ input }) => getSalesTrend(input?.days ?? 7)),
});
