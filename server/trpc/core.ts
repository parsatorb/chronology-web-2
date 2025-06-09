import { initTRPC } from '@trpc/server';
import superjson from 'superjson';
import { PrismaClient } from 'generated/prisma';
import { AppConfig } from '@server/config/default';

export interface Context {
  /** expose your agents everywhere */
  config: AppConfig;
  prisma: PrismaClient;
}

export const t = initTRPC.context<Context>().create({
    transformer: superjson,
});
export const router   = t.router;
export const procedure = t.procedure;
