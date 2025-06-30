import { PrismaClient } from '@/../generated/prisma/client';
import { brierScore } from './metrics/brier';
import { eceScore } from './metrics/ece';
import { bettingProfit } from './metrics/betting';
import { accuracyScore } from './metrics/accuracy';

export interface DateRange {
  from?: Date;
  to?: Date;
}

export interface EvaluationResult {
  metricType: string;
  score: number;
  filters: any;
}

export interface AgentEvaluationResult {
  date: Date;
  metrics: {
    [metricType: string]: {
      score: number;
      taskCount: number;
      stdDev: number;
    };
  };
}

const prisma = new PrismaClient();

export async function evaluateTask(
  taskId: string,
  dateRange?: DateRange
): Promise<EvaluationResult[]> {
  // Get task with forecasts and historical market data
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      forecasts: {
        where: {
          timestamp: {
            gte: dateRange?.from,
            lte: dateRange?.to,
          },
        },
        orderBy: { timestamp: 'asc' },
      },
      historicalMarket: {
        include: {
          prices: {
            where: {
              timestamp: {
                gte: dateRange?.from,
                lte: dateRange?.to,
              },
            },
            orderBy: { timestamp: 'asc' },
          },
        },
      },
    },
  });

  if (!task || !task.historicalMarket) {
    return [];
  }

  const forecasts = task.forecasts;
  const prices = task.historicalMarket.prices;

  if (forecasts.length === 0 || prices.length === 0) {
    return [];
  }

  const results: EvaluationResult[] = [];

  // Calculate Brier Score
  const brierResult = brierScore(forecasts, prices);
  if (brierResult !== null) {
    results.push({
      metricType: 'brier',
      score: brierResult,
      filters: dateRange,
    });

    // Save to database
    await prisma.eval.create({
      data: {
        taskId,
        metricType: 'brier',
        score: brierResult,
        filters: dateRange as any,
      },
    });
  }

  // Calculate ECE Score
  const eceResult = eceScore(forecasts, prices);
  if (eceResult !== null) {
    results.push({
      metricType: 'ece',
      score: eceResult,
      filters: dateRange,
    });

    await prisma.eval.create({
      data: {
        taskId,
        metricType: 'ece',
        score: eceResult,
        filters: dateRange as any,
      },
    });
  }

  // Calculate Betting Profit
  const bettingResult = bettingProfit(forecasts, prices, {
    threshold: 0.05, // 5% threshold above market
    budget: 1000,
    betSize: 10,
  });
  if (bettingResult !== null) {
    results.push({
      metricType: 'betting',
      score: bettingResult,
      filters: { ...dateRange, threshold: 0.05, budget: 1000, betSize: 10 },
    });

    await prisma.eval.create({
      data: {
        taskId,
        metricType: 'betting',
        score: bettingResult,
        filters: { ...dateRange, threshold: 0.05, budget: 1000, betSize: 10 } as any,
      },
    });
  }

  // Calculate Accuracy Score
  const accuracyResult = accuracyScore(forecasts, prices, { threshold: 0.5 });
  if (accuracyResult !== null) {
    results.push({
      metricType: 'accuracy',
      score: accuracyResult,
      filters: { ...dateRange, threshold: 0.5 },
    });

    await prisma.eval.create({
      data: {
        taskId,
        metricType: 'accuracy',
        score: accuracyResult,
        filters: { ...dateRange, threshold: 0.5 } as any,
      },
    });
  }

  return results;
}

export async function evaluateAgent(
  agentId: string,
  dateRange?: DateRange
): Promise<AgentEvaluationResult[]> {
  // Get all tasks for this agent
  const tasks = await prisma.task.findMany({
    where: { agentId },
    include: {
      evals: {
        where: {
          createdAt: {
            gte: dateRange?.from,
            lte: dateRange?.to,
          },
        },
      },
    },
  });

  // Group evaluations by date and metric type
  const dailyMetrics = new Map<string, Map<string, number[]>>();

  for (const task of tasks) {
    for (const evaluation of task.evals) {
      const dateKey = evaluation.createdAt.toISOString().split('T')[0];
      
      if (!dailyMetrics.has(dateKey)) {
        dailyMetrics.set(dateKey, new Map());
      }
      
      const dayMetrics = dailyMetrics.get(dateKey)!;
      if (!dayMetrics.has(evaluation.metricType)) {
        dayMetrics.set(evaluation.metricType, []);
      }
      
      dayMetrics.get(evaluation.metricType)!.push(evaluation.score);
    }
  }

  // Calculate aggregated metrics for each day
  const results: AgentEvaluationResult[] = [];
  
  for (const [dateKey, dayMetrics] of dailyMetrics) {
    const metrics: { [metricType: string]: { score: number; taskCount: number; stdDev: number } } = {};
    
    for (const [metricType, scores] of dayMetrics) {
      const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
      const variance = scores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / scores.length;
      const stdDev = Math.sqrt(variance);
      
      metrics[metricType] = {
        score: mean,
        taskCount: scores.length,
        stdDev,
      };
    }
    
    results.push({
      date: new Date(dateKey),
      metrics,
    });
  }

  return results.sort((a, b) => a.date.getTime() - b.date.getTime());
}


export async function getHistoricalMarkets(): Promise<any[]> {
  const markets = await prisma.historicalMarket.findMany({
    include: {
      prices: true,
    },
  });

  return markets.map(market => ({
    id: market.id,
    name: market.name,
    prices: market.prices.map(price => ({
      timestamp: price.timestamp,
      value: price.value,
    })),
  }));
}