import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  createPurchaseOrder,
  deletePurchaseOrder,
  getPurchaseOrderById,
  getPurchaseOrders,
} from "../db";

function genOrderNo(prefix: string) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = String(Math.floor(Math.random() * 10000)).padStart(4, "0");
  return `${prefix}${y}${m}${d}${rand}`;
}

export const purchasesRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        supplierId: z.number().optional(),
        startDate: z.number().optional(), // timestamp ms
        endDate: z.number().optional(),
      }).optional()
    )
    .query(({ input }) =>
      getPurchaseOrders({
        supplierId: input?.supplierId,
        startDate: input?.startDate ? new Date(input.startDate) : undefined,
        endDate: input?.endDate ? new Date(input.endDate) : undefined,
      })
    ),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getPurchaseOrderById(input.id)),

  create: protectedProcedure
    .input(
      z.object({
        supplierId: z.number().optional(),
        supplierName: z.string().optional(),
        paidAmount: z.number().int().min(0).optional(),
        remark: z.string().optional(),
        orderDate: z.number().optional(), // timestamp ms
        items: z.array(
          z.object({
            productId: z.number(),
            productName: z.string(),
            spec: z.string().optional(),
            unit: z.string().optional(),
            quantity: z.number().int().min(1),
            unitPrice: z.number().int().min(0),
            subtotal: z.number().int().min(0),
          })
        ).min(1),
      })
    )
    .mutation(({ input }) => {
      const totalAmount = input.items.reduce((sum, i) => sum + i.subtotal, 0);
      const orderNo = genOrderNo("PO");
      return createPurchaseOrder(
        {
          orderNo,
          supplierId: input.supplierId,
          supplierName: input.supplierName,
          totalAmount,
          paidAmount: input.paidAmount ?? totalAmount,
          status: "completed",
          remark: input.remark,
          orderDate: input.orderDate ? new Date(input.orderDate) : new Date(),
        },
        input.items.map(item => ({ ...item, orderId: 0 }))
      );
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deletePurchaseOrder(input.id)),
});
