/**
 * Root tRPC router – replaces the old Express sub-routers
 */
import { z } from 'zod';
import { router, procedure } from '@server/trpc/core';
import initPolymarketRouter from './polymarket';
import { forecastRouter } from './forecast';
import express from 'express';
import type { Router } from 'express';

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

// Legacy Routes, TODO: Port to tRPC
export function buildRestRouter(): Router {
  const router = express.Router();

  router.use('/polymarket', initPolymarketRouter());

  // (mount any other legacy routers here)
  // router.use('/forecast', legacyForecastRouter());

  return router;
}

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
