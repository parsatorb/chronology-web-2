import { z } from 'zod/v4';
import { router, protectedProcedure as procedure } from '../trpc/core';
import { taskCrud } from '../services/crud/tasks';

export const taskRouter = router({
  create: procedure
    .input(
      z.object({
        name: z.string().min(1),
        question: z.string(),
        agentId: z.uuid().optional(),
        panelId: z.string().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      return taskCrud(ctx).create(input);
    }),

  getAll: procedure.query(async ({ ctx }) => {
    return taskCrud(ctx).getAll();
  }),

  delete: procedure
    .input(z.object({ taskId: z.uuid() }))
    .mutation(async ({ input, ctx }) => {
      return taskCrud(ctx).delete(input);
    }),

  getById: procedure
    .input(z.object({ taskId: z.uuid() }))
    .query(async ({ input, ctx }) => {
      return taskCrud(ctx).getById(input);
    }),

  update: procedure
    .input(
      z.object({
        id: z.uuid(),
        name: z.string().min(1),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      return taskCrud(ctx).update(input);
    }),
});
