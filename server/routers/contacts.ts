import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  createCustomer,
  createSupplier,
  deleteCustomer,
  deleteSupplier,
  getCustomers,
  getSuppliers,
  updateCustomer,
  updateSupplier,
} from "../db";

export const suppliersRouter = router({
  list: protectedProcedure
    .input(z.object({ search: z.string().optional() }).optional())
    .query(({ input }) => getSuppliers(input?.search)),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        contact: z.string().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        remark: z.string().optional(),
      })
    )
    .mutation(({ input }) => createSupplier(input)),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        contact: z.string().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        remark: z.string().optional(),
      })
    )
    .mutation(({ input }) => {
      const { id, ...data } = input;
      return updateSupplier(id, data);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteSupplier(input.id)),
});

export const customersRouter = router({
  list: protectedProcedure
    .input(z.object({ search: z.string().optional() }).optional())
    .query(({ input }) => getCustomers(input?.search)),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        contact: z.string().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        remark: z.string().optional(),
      })
    )
    .mutation(({ input }) => createCustomer({ ...input, receivable: 0 })),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        contact: z.string().optional(),
        phone: z.string().optional(),
        address: z.string().optional(),
        remark: z.string().optional(),
      })
    )
    .mutation(({ input }) => {
      const { id, ...data } = input;
      return updateCustomer(id, data);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteCustomer(input.id)),
});
