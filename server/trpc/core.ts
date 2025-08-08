import { initTRPC, TRPCError } from '@trpc/server'
import superjson from 'superjson';
import { PrismaClient, User } from '../../generated/prisma';
import { AppConfig } from '@server/config/default';

export interface Context {
  config: AppConfig;
  prisma: PrismaClient;
  auth: { user: User | null };
}

export const t = initTRPC.context<Context>().create({
    transformer: superjson,
});

const isAuthed = t.middleware(({ next, ctx }) => {
  if (ctx.auth.user === null) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: 'You must be logged in to access this resource.' });
  }
  return next({
    ctx: {
      auth: ctx.auth,
    },
  })
})


export const router   = t.router;
export const procedure = t.procedure;
export const protectedProcedure = t.procedure.use(isAuthed)
