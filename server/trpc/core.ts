import { initTRPC } from '@trpc/server';
import superjson from 'superjson';

export interface Context {
  /** expose your agents everywhere */
  agents: Record<string, any>;
}

export const t = initTRPC.context<Context>().create({
    transformer: superjson,
});
export const router   = t.router;
export const procedure = t.procedure;
