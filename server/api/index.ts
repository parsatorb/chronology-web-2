/**
 * Root tRPC router – replaces the old Express sub-routers
 */
import { router, procedure } from '@server/trpc/core';
import initPolymarketRouter from './polymarket';
import { forecastRouter } from './forecast';
import { taskRouter } from './tasks';
import { agentsRouter } from './agents'; // Import the new agentsRouter
import express from 'express';
import type { Router } from 'express';


// Legacy Routes, TODO: Port to tRPC
export function buildRestRouter(): Router {
  const router = express.Router();
  router.use('/polymarket', initPolymarketRouter());
  // (mount any other legacy REST routers here
  return router;
}

/* ───────────────── health / meta ─────────── */
export const appRouter = router({
  forecast: forecastRouter,
  // telemetry: telemetryRouter,
  tasks: taskRouter,
  agents: agentsRouter,
  health: procedure.query(async ({ ctx }) => {
    const agents = await ctx.prisma.agent.findMany({
      select: { name: true },
    });
    return {
      status: 'ok',
      agents: agents.map(agent => agent.name),
      timestamp: new Date().toISOString(),
    };
  }),
});

export type AppRouter = typeof appRouter;
