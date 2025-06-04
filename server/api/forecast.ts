import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { router, procedure } from '../trpc/core';          // ← see “core.ts”
import { fetchPolymarketPricesHistory } from '../tools/polymarket/PriceHistories.js';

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
  tokenId: z.string().trim().min(1),
  limit  : z.number().int().positive().optional(),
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
    const { question, tokenId, limit } = input;

    /* 1. Pull price history */
    const histResp = await fetchPolymarketPricesHistory({ market: tokenId });
    if (!histResp?.success || !histResp.data)
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Failed to fetch price history' });

    let history = histResp.data ;
    if (limit && history.length > limit) history = history.slice(-limit);
    if (history.length === 0) return { question, tokenId, forecasts: [] };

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
        forecasts.push({
          historicalDataPoint: point,
          forecast: r.forecast,
          search_results: { results: r.articles ?? [] },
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

    return { question, tokenId, forecasts };
  }),
});

export type ForecastRouter = typeof forecastRouter;
