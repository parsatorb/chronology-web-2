import { protectedProcedure, router } from '../trpc/core';
import { z } from 'zod';

export const usersRouter = router({
  getByClerkId: protectedProcedure
    .input(z.object({ clerkId: z.string() }))
    .query(async ({ ctx, input }) => {
        const prisma = ctx.prisma;
        const user = await prisma.user.findUnique({
        where: {
            clerkId: input.clerkId,
        },
        });
        return user;
    }),
});
