/**
 * Root tRPC router – replaces the old Express sub-routers
 */
import express from 'express';
import type { Router } from 'express';
import { router, procedure } from '@server/trpc/core';
import initPolymarketRouter from './polymarket';
import { forecastRouter } from './forecast';
import { taskRouter } from './tasks';
import { agentsRouter } from './agents';
import { panelsRouter } from './panels';
import { evaluationRouter } from './evaluation';

import { requireAuth } from '@clerk/express'


// Legacy Routes, TODO: Port to tRPC
export function buildRestRouter(): Router {
  const router = express.Router();
  router.use('/polymarket', requireAuth(), initPolymarketRouter());
  // (mount any other legacy REST routers here
  return router;
}

/* ───────────────── TRPC Routes ─────────── */
export const appRouter = router({
  forecast: forecastRouter,
  tasks: taskRouter,
  agents: agentsRouter,
  panels: panelsRouter,
  evaluation: evaluationRouter,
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
