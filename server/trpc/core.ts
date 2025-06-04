import { initTRPC } from '@trpc/server';

export interface Context {
  /** expose your agents everywhere */
  agents: Record<string, any>;
}

export const t = initTRPC.context<Context>().create();
export const router   = t.router;
export const procedure = t.procedure;
