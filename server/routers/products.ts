import { z } from "zod";
import { protectedProcedure, router } from "../_core/trpc";
import {
  createProduct,
  deleteProduct,
  getProductById,
  getProducts,
  updateProduct,
} from "../db";

export const productsRouter = router({
  list: protectedProcedure
    .input(z.object({ search: z.string().optional() }).optional())
    .query(({ input }) => getProducts(input?.search)),

  getById: protectedProcedure
    .input(z.object({ id: z.number() }))
    .query(({ input }) => getProductById(input.id)),

  create: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1),
        brand: z.string().optional(),
        category: z.string().optional(),
        spec: z.string().optional(),
        unit: z.string().optional(),
        costPrice: z.number().int().min(0),
        salePrice: z.number().int().min(0),
        alertStock: z.number().int().min(0).optional(),
        remark: z.string().optional(),
      })
    )
    .mutation(({ input }) =>
      createProduct({
        name: input.name,
        brand: input.brand ?? "陈克明",
        category: input.category,
        spec: input.spec,
        unit: input.unit ?? "袋",
        costPrice: input.costPrice,
        salePrice: input.salePrice,
        alertStock: input.alertStock ?? 10,
        remark: input.remark,
      })
    ),

  update: protectedProcedure
    .input(
      z.object({
        id: z.number(),
        name: z.string().min(1).optional(),
        brand: z.string().optional(),
        category: z.string().optional(),
        spec: z.string().optional(),
        unit: z.string().optional(),
        costPrice: z.number().int().min(0).optional(),
        salePrice: z.number().int().min(0).optional(),
        alertStock: z.number().int().min(0).optional(),
        remark: z.string().optional(),
      })
    )
    .mutation(({ input }) => {
      const { id, ...data } = input;
      return updateProduct(id, data);
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number() }))
    .mutation(({ input }) => deleteProduct(input.id)),
});
