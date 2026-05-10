import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  collectPayment,
  createSaleOrder,
  deleteSaleOrder,
  getSaleOrderById,
  getSaleOrders,
} from "../db";

function genOrderNo(prefix: string) {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = String(Math.floor(Math.random() * 10000)).padStart(4, "0");
  return `${prefix}${y}${m}${d}${rand}`;
}

export const salesRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        customerId: z.number().optional(),
        startDate: z.number().optional(),
        endDate: z.number().optional(),
      }).optional()
    )
    .query(({ input }) =>
      getSaleOrders({
        customerId: input?.customerId,
        startDate: input?.startDate ? new Date(input.startDate) : undefined,
        endDate: input?.endDate ? new Date(input.endDate) : undefined,
      })
    ),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getSaleOrderById(input.id)),

  create: protectedProcedure
    .input(
      z.object({
        customerId: z.number().optional(),
        customerName: z.string().optional(),
        paidAmount: z.number().int().min(0),
        remark: z.string().optional(),
        orderDate: z.number().optional(),
        items: z.array(
          z.object({
            productId: z.number(),
            productName: z.string(),
            spec: z.string().optional(),
            unit: z.string().optional(),
            quantity: z.number().int().min(1),
            unitPrice: z.number().int().min(0),
            subtotal: z.number().int().min(0),
            costPrice: z.number().int().min(0).optional(),
          })
        ).min(1),
      })
    )
    .mutation(({ input }) => {
      const totalAmount = input.items.reduce((sum, i) => sum + i.subtotal, 0);
      const debtAmount = Math.max(0, totalAmount - input.paidAmount);
      const orderNo = genOrderNo("SO");
      return createSaleOrder(
        {
          orderNo,
          customerId: input.customerId,
          customerName: input.customerName,
          totalAmount,
          paidAmount: input.paidAmount,
          debtAmount,
          status: "completed",
          remark: input.remark,
          orderDate: input.orderDate ? new Date(input.orderDate) : new Date(),
        },
        input.items.map(item => ({ ...item, orderId: 0, costPrice: item.costPrice ?? 0 }))
      );
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteSaleOrder(input.id)),

  collectPayment: protectedProcedure
    .input(z.object({ orderId: z.number(), amount: z.number().int().min(1) }))
    .mutation(({ input }) => collectPayment(input.orderId, input.amount)),
});
