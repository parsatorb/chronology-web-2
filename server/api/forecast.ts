import { z } from 'zod/v4';
import { TRPCError } from '@trpc/server';
import { router, procedure, Context } from '../trpc/core';
import { fetchPolymarketPricesHistory, TimeSeriesPoint } from '../tools/polymarket/PriceHistories';
import { createAgent, ForecastAgent, EnhancedSmartForecastAgent, SmartForecastAgent } from '../agent'; // Import createAgent and AgentType
import { parseForecastString } from '@server/utils';

/* ------------------------------------------------------------------ *
 *  Shared helpers & types                                             *
 * ------------------------------------------------------------------ */

const formatDate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;



async function getQuestionFromTaskId(ctx: Context, taskId: string): Promise<string> {
  const task = await ctx.prisma.task.findUnique({ where: { id: taskId } });
  if (!task) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: `Task with ID ${taskId} not found.`,
    });
  }
  if (task.question === null) {
    throw new TRPCError({
      code: 'NOT_FOUND',
      message: `Question for Task ID ${taskId} not found.`,
    });
  }
  return task.question;
}

const baseInput  = z.object({
  taskId: z.uuid()
});
const v2Input = baseInput.extend({
  start_date: z.string().optional(),
  end_date  : z.string().optional(),
});
const smartInput     = v2Input; // same fields
const enhancedInput  = v2Input.extend({
  maxRounds: z.number().int().positive().optional(),
  temperature: z.number().optional(),
  max_tokens: z.number().int().positive().optional(),
});
const compareInput   = baseInput.extend({
  polymarketTokenId: z.string().trim().min(1).optional(), // Changed to polymarketTokenId
  limit  : z.number().int().positive().optional(),
  question: z.string().trim().min(1).optional() // Question may be sent here for the first time (UI)
});

/* ------------------------------------------------------------------ *
 *  The tRPC router                                                    *
 * ------------------------------------------------------------------ */

export const forecastRouter = router({
  /* ------------  POST /api/forecast  ------------ */
  base: procedure.input(baseInput).mutation(async ({ input, ctx }) => {
    const { taskId } = input;
    const question = await getQuestionFromTaskId(ctx, taskId);
    const agent = await createAgent('forecast', ctx.config) as ForecastAgent;
    const result = await agent.process(question);
    return { question, forecast: result.forecast };
  }),

  /* ----------  POST /api/forecast/v2  ----------- */
  v2: procedure.input(v2Input).mutation(async ({ input, ctx }) => {
    const { taskId, start_date, end_date } = input;
    const question = await getQuestionFromTaskId(ctx, taskId);

    // defaults → last 10 days
    const today = new Date();
    const tenDaysAgo = new Date();
    tenDaysAgo.setDate(today.getDate() - 10);

    const startDate = start_date ?? formatDate(tenDaysAgo);
    const endDate_  = end_date   ?? formatDate(today);

    const agent = await createAgent('forecast', ctx.config) as ForecastAgent;
    const result = await agent.process(question, {
      useNews: true,
      startDate,
      endDate: endDate_,
    });

    return {
      question,
      forecast: result.forecast,
      search_result: { results: result.articles ?? [] },
    };
  }),

  /* ----------  POST /api/forecast/smart --------- */
  smart: procedure.input(smartInput).mutation(async ({ input, ctx }) => {
    const { taskId, start_date, end_date } = input;
    const question = await getQuestionFromTaskId(ctx, taskId);

    const agent = await createAgent('smart_forecast', ctx.config) as SmartForecastAgent;
    if (!agent)
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Smart forecast agent is not available',
      });

    const result = await agent.process(question, {
      startDate: start_date,
      endDate: end_date,
    });

    return {
      question: question,
      forecast: result.forecast,
      search_query: result.query,
      search_result: { results: result.articles ?? [] },
    };
  }),

  /* -------  POST /api/forecast/enhanced -------- */
  enhanced: procedure.input(enhancedInput).mutation(async ({ input, ctx }) => {
    const { taskId, start_date, end_date, maxRounds, temperature, max_tokens } = input;
    const question = await getQuestionFromTaskId(ctx, taskId);

    const agent = await createAgent('enhanced_smart_forecast', {
      ...ctx.config,
      maxRounds,
      temperature,
      max_tokens,
    }) as EnhancedSmartForecastAgent; // TODO: these shouldn't be patched in here, rather accodomated as other configs
    if (!agent)
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Enhanced smart forecast agent is not available',
      });

    const result = await agent.process(question, {
      startDate: start_date,
      endDate: end_date,
    });

    return {
      question: question,
      forecast: result.forecast,
      rounds_used: result.rounds_used,
      max_rounds: result.max_rounds,
      decision_history: result.decision_history,
      search_result: { results: result.articles ?? [] },
    };
  }),

  /* --------  POST /api/forecast/compare -------- */
  compare: procedure.input(compareInput).mutation(async ({ input, ctx }) => {
    const { polymarketTokenId, limit, taskId } = input;
    let question = input.question;
    console.log(question)
    if (!question) {
      question = await getQuestionFromTaskId(ctx, taskId); // If not supplied, say in CLI
    } else {
      // If question is supplied for the first time (e.g., from UI), save it to the task
      await ctx.prisma.task.update({
        where: { id: taskId },
        data: { question: question },
      });
    }
    

    let history: TimeSeriesPoint[]
    /* 2. Pull price history */
    if (polymarketTokenId){
      const histResp = await fetchPolymarketPricesHistory({ market: polymarketTokenId });
      if (!histResp?.success || !histResp.data)
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Failed to fetch price history' });

      history = histResp.data ;
      if (limit && history.length > limit) history = history.slice(-limit);
      if (history.length === 0) return { question, polymarketTokenId, forecasts: [] };
    } else {
      history = Array.from({ length: (limit??0) + 1 }, (_, i) => ({ // 86400000 is a day in ms
                    timestamp: Math.floor(new Date(Date.now() - i * 86400000).setHours(0, 0, 0, 0) / 1000),
                    price: null
                }));
    }

    /* 2. For each historical point, run the agent with a 30-day window */
    const forecasts = [];
    for (const point of history) {
      const histDate = new Date(point.timestamp * 1000);
      const endDate   = formatDate(histDate);
      const startDate = formatDate(new Date(histDate.getTime() - 30 * 24 * 60 * 60 * 1000));

      try {
          const agent = await createAgent('forecast', ctx.config) as ForecastAgent;
          const r = await agent.process(question, {
            useNews: true,
            startDate,
            endDate,
          });

          parseForecastString
          // Persist the forecast and its articles
          const createdForecast = await ctx.prisma.forecast.create({
            data: {
              prediction: parseForecastString(r.forecast) || -1, // Parse 'yes' value
              timestamp: new Date(point.timestamp * 1000), // Use the historical point's timestamp for the forecast
              reasoningTrace: { forecastParams: { startDate, endDate } }, // Store as JSON
              taskId: taskId, // Link to the provided taskId
              usedData: {
                create: r.articles?.map((article: any) => ({ // TODD: Explicitly type article as Article from agent output
                  dataItem: {
                    create: {
                      title: article.title,
                      url: article.url || '',
                      source: article.source_name || '', // Map source_name to source
                    },
                  },
                  relevanceScore: article.score,
                })) || [],
              },
            },
          });

          forecasts.push({
            historicalDataPoint: point,
            forecast: r.forecast,
            search_results: { results: r.articles ?? [] },
            persistedForecastId: createdForecast.id, // Return the ID for reference
          });

          // Task now has forecasts
          await ctx.prisma.task.update({
            where: { id: taskId },
            data: { hasForecasts: true },
          });
        } catch (err) {
          forecasts.push({
            historicalDataPoint: point,
            error: 'Failed to process forecast for this point',
            details: (err as Error).message,
            forecastParams: { startDate, endDate },
          });
        }
      }

      return { question, polymarketTokenId, forecasts }; // Return polymarketTokenId
  }),
  // Procedure to get forecasts for a specific task
  getByTaskId: procedure
    .input(z.object({ taskId: z.string() }))
    .query(async ({ input, ctx }) => {
      return ctx.prisma.forecast.findMany({
        where: { taskId: input.taskId },
        include: { usedData: true }, // Include related articles
        orderBy: { createdAt: 'desc' },
      });
    }),
});

export type ForecastRouter = typeof forecastRouter;
