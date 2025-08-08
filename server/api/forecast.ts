import { z } from 'zod/v4';
import { router, protectedProcedure as procedure } from '../trpc/core';
import {
  baseForecast,
  v2Forecast,
  smartForecast,
  enhancedForecast,
  compareForecast,
} from '../services/forecast';

const baseInput = z.object({
  taskId: z.uuid(),
});
const v2Input = baseInput.extend({
  start_date: z.string().optional(),
  end_date: z.string().optional(),
});
const smartInput = v2Input; // same fields
const enhancedInput = v2Input.extend({
  maxRounds: z.number().int().positive().optional(),
  temperature: z.number().optional(),
  max_tokens: z.number().int().positive().optional(),
});
const compareInput = baseInput.extend({
  polymarketTokenId: z.string().trim().min(1).optional(),
  limit: z.number().int().positive().optional(),
  question: z.string().trim().min(1).optional(),
});

export const forecastRouter = router({
  base: procedure.input(baseInput).mutation(async ({ input, ctx }) => {
    return baseForecast(ctx, input.taskId);
  }),

  v2: procedure.input(v2Input).mutation(async ({ input, ctx }) => {
    return v2Forecast(ctx, input.taskId, input.start_date, input.end_date);
  }),

  smart: procedure.input(smartInput).mutation(async ({ input, ctx }) => {
    return smartForecast(ctx, input.taskId, input.start_date, input.end_date);
  }),

  enhanced: procedure.input(enhancedInput).mutation(async ({ input, ctx }) => {
    return enhancedForecast(
      ctx,
      input.taskId,
      input.start_date,
      input.end_date,
      input.maxRounds,
      input.temperature,
      input.max_tokens,
    );
  }),

  compare: procedure.input(compareInput).mutation(async ({ input, ctx }) => {
    return compareForecast(
      ctx,
      input.taskId,
      input.polymarketTokenId,
      input.limit,
      input.question,
    );
  }),

  getByTaskId: procedure
    .input(z.object({ taskId: z.string() }))
    .query(async ({ input, ctx }) => {
      return ctx.prisma.forecast.findMany({
        where: { taskId: input.taskId },
        include: { 
          usedData: {
            include: {
              dataItem: true,
            },
          },
          HistoricalPrice: true,
        },
        orderBy: { timestamp: 'asc' },
      });
    }),
});

export type ForecastRouter = typeof forecastRouter;
