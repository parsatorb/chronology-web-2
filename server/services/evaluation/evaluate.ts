import { Eval } from '../../../generated/prisma';
import { allMetrics } from './metrics';
import { alignData } from './align';
import { Context } from '@server/trpc/core';

/**
 * Evaluates a task by running its forecasts against a set of metrics.
 * The source of truth data comes from the historical market if one exists that is tied to the task.
 * Otherwise, no eval needs to be done and we can return.
 *
 * @param prisma The Prisma client instance to use for database operations.
 * @param taskId The ID of the task to evaluate.
 * @param providedStartDate Optional start date for evaluation.
 * @param providedEndDate Optional end date for evaluation.
 * @returns A promise that resolves to an array of created Eval objects.
 */
export async function evaluateTask(
  ctx: Context,
  taskId: string,
  providedStartDate?: Date,
  providedEndDate?: Date
): Promise<Eval[]> {
  const prisma = ctx.prisma;
  console.log(`Starting evaluation for task ${taskId}...`);

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      forecasts: {
        orderBy: {
          timestamp: 'asc',
        },
      },
      historicalMarketToken: {
        include: {
          prices: {
            orderBy: {
              timestamp: 'asc',
            },
          },
        },
      },
    },
  });

  if (!task) {
    console.warn(`Task with ID ${taskId} not found.`);
    return [];
  }

  if (!task.historicalMarketTokenId || !task.historicalMarketToken) {
    console.log(`Task ${taskId} is not linked to a historical market. Skipping evaluation.`);
    return [];
  }

  const forecasts = task.forecasts;
  if (forecasts.length === 0) {
    console.log(`Task ${taskId} has no forecasts. Skipping evaluation.`);
    return [];
  }

  const yesToken = task.historicalMarketToken;

  if (!yesToken || yesToken.prices.length === 0) {
    console.log(`No "Yes" token or historical prices found for market linked to task ${taskId}. Skipping evaluation.`);
    return [];
  }

  const alignedData = alignData(forecasts, yesToken.prices, 'daily');

  if (alignedData.length === 0) {
    console.log(`No aligned data found for task ${taskId}. Skipping evaluation.`);
    return [];
  }

  const createdEvals: Eval[] = [];
  const startDate = providedStartDate || alignedData[0].forecast.timestamp;
  const endDate = providedEndDate || alignedData[alignedData.length - 1].forecast.timestamp;

  for (const metric of allMetrics) {
    // Check if an eval already exists for this task, metric, and date range
    const existingEval = await prisma.eval.findFirst({
      where: {
        taskId: task.id,
        metricType: metric.name,
        startDate: startDate,
        endDate: endDate,
      },
    });

    if (existingEval) {
      console.log(`Evaluation for task ${taskId}, metric ${metric.name}, with start date ${startDate.toISOString()} and end date ${endDate.toISOString()} already exists. Skipping.`);
      continue; // Skip to the next metric
    }

    const metricResult = metric.calculate(alignedData, metric.defaultParams);
    if (!metricResult) {
      console.warn(`Metric ${metric.name} returned null for task ${taskId}. Skipping.`);
      continue; // Skip to the next metric
    }

    const score = metricResult.score;

    if (score !== null && typeof score === 'number') {
      const newEval = await prisma.eval.create({
        data: {
          taskId: task.id,
          metricType: metric.name,
          score: score,
          startDate: startDate,
          endDate: endDate,
          params: metric.defaultParams ? metric.defaultParams : undefined,
        },
      });
      createdEvals.push(newEval);
      console.log(`Saved ${metric.name} score for task ${taskId}: ${score}`);
    }
  }

  console.log(`Finished evaluation for task ${taskId}. Created ${createdEvals.length} new evals.`);
  return createdEvals;
}

