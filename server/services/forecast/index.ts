import { TRPCError } from '@trpc/server';
import { Context } from '../../trpc/core';
import { fetchPolymarketPricesHistory, TimeSeriesPoint } from '../../tools/polymarket/PriceHistories';
import { createAgent } from '../../agent';
import { ForecastAgent } from '../../agent/forecast';
import { SmartForecastAgent } from '../../agent/smartForecast';
import { EnhancedSmartForecastAgent } from '../../agent/enhancedSmartForecast';
import { parseForecastString } from '../../utils';
import { forecastCrud } from '../crud';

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

/* ------------------------------------------------------------------ *
 *  Core Forecasting Logic                                             *
 * ------------------------------------------------------------------ */

export async function baseForecast(ctx: Context, taskId: string) {
  const question = await getQuestionFromTaskId(ctx, taskId);
  const agent = await createAgent('forecast', ctx.config) as ForecastAgent;
  const result = await agent.process(question);
  return { question, forecast: result.forecast };
}

export async function v2Forecast(ctx: Context, taskId: string, start_date?: string, end_date?: string) {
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
}

export async function smartForecast(ctx: Context, taskId: string, start_date?: string, end_date?: string) {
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
}

export async function enhancedForecast(ctx: Context, taskId: string, start_date?: string, end_date?: string, maxRounds?: number, temperature?: number, max_tokens?: number) {
  const question = await getQuestionFromTaskId(ctx, taskId);

  const agent = await createAgent('enhanced_smart_forecast', {
    ...ctx.config,
    maxRounds,
    temperature,
    max_tokens,
  }) as EnhancedSmartForecastAgent;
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
}

export async function compareForecast(ctx: Context, taskId: string, polymarketTokenId?: string, limit?: number, questionInput?: string) {
  let question = questionInput;
  if (!question) {
    question = await getQuestionFromTaskId(ctx, taskId);
  } else {
    let marketTokenIdToUse: string | undefined = undefined;
    if (polymarketTokenId) {
      const marketToken = await ctx.prisma.marketToken.findFirst({
        where: { tokenId: polymarketTokenId },
      });
      if (!marketToken) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: `MarketToken with tokenId ${polymarketTokenId} not found.`,
        });
      }
      marketTokenIdToUse = marketToken.id;
    }

    await ctx.prisma.task.update({
      where: { id: taskId },
      data: {
        question: question,
        historicalMarketTokenId: marketTokenIdToUse,
      },
    });
  }

  let history: TimeSeriesPoint[]
  if (polymarketTokenId){
    const histResp = await fetchPolymarketPricesHistory({ market: polymarketTokenId });  // TODO, replace this with the in-house HistoricaPrice object
    if (!histResp?.success || !histResp.data)
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Failed to fetch price history' });

    history = histResp.data ;
    if (limit !== undefined && limit > 0) {
      const now = new Date();
      // Calculate the cutoff date: 'limit' days ago from now
      const cutoffDate = new Date(now.getTime() - limit * 24 * 60 * 60 * 1000);
      // Filter history to include only points from the last 'limit' days
      history = history.filter(point => new Date(point.timestamp * 1000) >= cutoffDate);
    }
    if (history.length === 0) return { question, polymarketTokenId, forecasts: [] };
  } else {
    // Generates a placeholder history with null prices for the last 'limit' days.
    history = Array.from({ length: (limit??0) + 1 }, (_, i) => ({
                  timestamp: Math.floor(new Date(Date.now() - i * 86400000).setHours(0, 0, 0, 0) / 1000),
                  price: null
              }));
  }

  const forecasts = [];
  for (const point of history) {
    const histDate = new Date(point.timestamp * 1000);
    const endDate   = histDate.toISOString();
    const startDate = new Date(histDate.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString(); // Use 30 days prior for information context

    try {
        const agent = await createAgent('forecast', ctx.config) as ForecastAgent;
        const r = await agent.process(question, {
          useNews: true,
          startDate,
          endDate,
        });
        
        const createdForecast = await forecastCrud(ctx).create({
          taskId: taskId,
          marketTokenId: polymarketTokenId,
          usedDataItems: r.articles?.map((article: any) => ({
            title: article.title,
            url: article.url || '',
            source: article.source_name || '',
            relevanceScore: article.score,
          })) || [],
          prediction: parseForecastString(r.forecast) || -1,
          timestamp: histDate,
        })

        forecasts.push({
          createdForecast
        });
      } catch (err) {
        forecasts.push({
          historicalDataPoint: point,
          error: 'Failed to process forecast for this point',
          details: (err as Error).message,
          forecastParams: { startDate, endDate },
        });
        console.log(`Error processing forecast:`, (err as Error).message);
      }
    }

    return { question, polymarketTokenId, forecasts };
}
