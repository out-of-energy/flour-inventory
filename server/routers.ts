import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { productsRouter } from "./routers/products";
import { suppliersRouter, customersRouter } from "./routers/contacts";
import { purchasesRouter } from "./routers/purchases";
import { salesRouter } from "./routers/sales";
import { inventoryRouter, statsRouter } from "./routers/inventory";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  products: productsRouter,
  suppliers: suppliersRouter,
  customers: customersRouter,
  purchases: purchasesRouter,
  sales: salesRouter,
  inventory: inventoryRouter,
  stats: statsRouter,
});

export type AppRouter = typeof appRouter;
