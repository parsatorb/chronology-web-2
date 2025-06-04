/**
 * Root tRPC router – replaces the old Express sub-routers
 */
import { z } from 'zod';
import { router, procedure } from '@server/trpc/core';

/* ───────────────── forecast ──────────────── */
export const forecastRouter = router({
  process: procedure
    .input(z.object({ question: z.string() }))
    .mutation(async ({ input, ctx }) => {
      return ctx.agents.forecast.process(input.question);
    }),
});

/* ───────────────── polymarket (stub) ─────── */
export const polymarketRouter = router({
  listMarkets: procedure.query(async () => {
    /* …your existing logic here… */
  }),
});

/* ───────────────── telemetry (stub) ──────── */
export const telemetryRouter = router({
  log: procedure
    .input(z.any())
    .mutation(async ({ input, ctx }) => {
      /* … */
    }),
});

/* ───────────────── health / meta ─────────── */
export const appRouter = router({
  forecast: forecastRouter,
  polymarket: polymarketRouter,
  telemetry: telemetryRouter,
  health: procedure.query(({ ctx }) => ({
    status: 'ok',
    agents: Object.keys(ctx.agents),
    timestamp: new Date().toISOString(),
  })),
});

export type AppRouter = typeof appRouter;
