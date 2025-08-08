/**
 * Root tRPC router – replaces the old Express sub-routers
 */
import { router, procedure } from '@server/trpc/core';
import { forecastRouter } from './forecast';
import { polymarketRouter } from './polymarketTrpc';
import { taskRouter } from './tasks';
import { agentsRouter } from './agents';
import { panelsRouter } from './panels';
import { evaluationRouter } from './evaluation';
import { usersRouter } from './users';

/* ───────────────── TRPC Routes ─────────── */
export const appRouter = router({
  forecast: forecastRouter,
  polymarket: polymarketRouter,
  tasks: taskRouter,
  agents: agentsRouter,
  panels: panelsRouter,
  evaluation: evaluationRouter,
  users: usersRouter,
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
