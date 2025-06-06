import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, procedure } from '../trpc/core';
import { fetchPolymarketPricesHistory, TimeSeriesPoint } from '../tools/polymarket/PriceHistories';

import { observable } from '@trpc/server/observable';
import { EventEmitter } from 'events';
import { timeStamp } from 'console';

const forecastEvents = new EventEmitter();

/* ------------------------------------------------------------------ *
 *  Shared helpers & types                                             *
 * ------------------------------------------------------------------ */

const formatDate = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;

const baseInput  = z.object({ question: z.string().trim().min(1) });
const v2Input    = baseInput.extend({
  start_date: z.string().optional(),
  end_date  : z.string().optional(),
});
const smartInput     = baseInput.extend({ today: z.string().optional() });
const enhancedInput  = smartInput; // same fields
const compareInput   = baseInput.extend({
  polymarketTokenId: z.string().trim().min(1).optional(), // Changed to polymarketTokenId
  limit  : z.number().int().positive().optional(),
  taskId : z.string(),
});

/* ------------------------------------------------------------------ *
 *  The tRPC router                                                    *
 * ------------------------------------------------------------------ */

export const forecastRouter = router({
  /* ------------  POST /api/forecast  ------------ */
  base: procedure.input(baseInput).mutation(async ({ input, ctx }) => {
    const { question } = input;
    const result = await ctx.agents.forecast.process(question);
    return { question, forecast: result.forecast };
  }),

  /* ----------  POST /api/forecast/v2  ----------- */
  v2: procedure.input(v2Input).mutation(async ({ input, ctx }) => {
    const { question, start_date, end_date } = input;

    // defaults → last 10 days
    const today = new Date();
    const tenDaysAgo = new Date();
    tenDaysAgo.setDate(today.getDate() - 10);

    const startDate = start_date ?? formatDate(tenDaysAgo);
    const endDate_  = end_date   ?? formatDate(today);

    const result = await ctx.agents.forecast.process(question, {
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
    const agent = ctx.agents.smart_forecast;
    if (!agent)
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Smart forecast agent is not available',
      });

    const today = input.today ?? formatDate(new Date());
    const result = await agent.process(input.question, { today });

    return {
      question: input.question,
      forecast: result.forecast,
      search_query: result.query,
      search_result: { results: result.articles ?? [] },
    };
  }),

  /* -------  POST /api/forecast/enhanced -------- */
  enhanced: procedure.input(enhancedInput).mutation(async ({ input, ctx }) => {
    const agent = ctx.agents.enhanced_smart_forecast;
    if (!agent)
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Enhanced smart forecast agent is not available',
      });

    const today = input.today ?? formatDate(new Date());
    const result = await agent.process(input.question, { today });

    return {
      question: input.question,
      forecast: result.forecast,
      rounds_used: result.rounds_used,
      max_rounds: result.max_rounds,
      decision_history: result.decision_history,
      search_result: { results: result.articles ?? [] },
    };
  }),

  /* --------  POST /api/forecast/compare -------- */
  compare: procedure.input(compareInput).mutation(async ({ input, ctx }) => {
    const { question, polymarketTokenId, limit, taskId } = input;

    let history: TimeSeriesPoint[]
    /* 1. Pull price history */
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
          const r = await ctx.agents.forecast.process(question, {
            useNews: true,
            startDate,
            endDate,
          });

          // Persist the forecast and its articles
          const createdForecast = await ctx.prisma.forecast.create({
            data: {
              question: question,
              polymarketTokenId: polymarketTokenId,
              limit: limit,
              forecastResult: r.forecast,
              historicalTimestamp: point.timestamp,
              historicalPrice: point.price,
              forecastParams: { startDate, endDate }, // Store as JSON
              taskId: taskId, // Link to the provided taskId
              articles: {
                create: r.articles?.map((article: any) => ({ // TODD: Explicitly type article as Article from agent output
                  title: article.title,
                  date: article.date ? new Date(article.date) : null,
                  url: article.url || '',
                  text: article.description || '', // Map description to text
                  sourceDomain: article.source_name || '', // Map source_name to sourceDomain
                  source: article.source || '',
                  content: article.content || '', // Map content to content
                  score: article.score,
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
        include: { articles: true }, // Include related articles
        orderBy: { createdAt: 'desc' },
      });
    }),
});

export type ForecastRouter = typeof forecastRouter;
