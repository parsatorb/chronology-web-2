import { z } from 'zod';
import { router, procedure } from '../trpc/core';

export const taskRouter = router({
  create: procedure
    .input(z.object({ name: z.string().min(1) }))
    .mutation(async ({ input, ctx }) => {
      const newTask = await ctx.prisma.task.create({
        data: {
          name: input.name,
        },
      });
      return newTask;
    }),

  getAll: procedure.query(async ({ ctx }) => {
    return ctx.prisma.task.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }),

  delete: procedure
    .input(z.string()) // Task ID
    .mutation(async ({ input: taskId, ctx }) => {
      await ctx.prisma.task.delete({
        where: { id: taskId },
      });
      return { success: true };
    }),
});
