import { initTRPC } from '@trpc/server';
import superjson from 'superjson';
import { BaseAgent } from '@server/agent'
import { PrismaClient } from 'generated/prisma';

export interface Context {
  /** expose your agents everywhere */
  agents: Record<string, BaseAgent>;
  prisma: PrismaClient;
}

export const t = initTRPC.context<Context>().create({
    transformer: superjson,
});
export const router   = t.router;
export const procedure = t.procedure;
