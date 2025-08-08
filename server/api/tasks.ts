import { z } from 'zod/v4';
import { router, protectedProcedure as procedure } from '../trpc/core';
import { taskCrud } from '../services/crud/tasks';
import { compareForecast } from '../services/forecast'; // Import forecastCrud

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

  submit: procedure
    .input(
      z.object({
        question: z.string().min(1),
        limit: z.number().int().positive(),
        polymarketTokenId: z.string().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { question, limit, polymarketTokenId } = input;

      // 1. Create the task
      const newTask = await taskCrud(ctx).create({
        name: question, // Use question as initial task name
        question: question,
      });

      // 2. Immediately call forecast.compare
      await compareForecast(
        ctx,
        newTask.id,
        polymarketTokenId, 
        limit, 
        question
      );

      return newTask;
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
