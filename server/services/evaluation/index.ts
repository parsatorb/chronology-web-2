import { Task, Forecast } from '../../../generated/prisma';
import { evaluateTask } from './evaluate';
import { forecastCrud } from '@server/services/crud';
import { Context } from '@server/trpc/core';
import { AgentType, createAgent, ForecastAgent } from '@server/agent';
import { parseForecastString } from '@server/utils';
import { prev } from 'cheerio/dist/commonjs/api/traversing';
import { AppConfig } from '@server/config/default';

/**
 * Main service function that runs both forecast generation and evaluation creation
 * for all active tasks.
 */
export async function runEvaluationService(ctx: Context): Promise<void> {
  const prisma = ctx.prisma;
  
  try {
    // Fetch all active tasks with their historical market token
    const activeTasks = await prisma.task.findMany({
      where: { 
        active: true,
        deletedAt: null,
        historicalMarketTokenId: { not: null }
      },
      include: {
        historicalMarketToken: true
      }
    });

    console.log(`Found ${activeTasks.length} active tasks to process`);

    for (const task of activeTasks) {
      try {
        // Generate forecasts if needed
        // await generateForecastsForTask(ctx, task);
        
        // Create evaluations for missing days
        await createEvaluationsForTask(ctx, task);
      } catch (error) {
        console.error(`Error processing task ${task.id}:`, error);
        // Continue with next task
      }
    }
    
    console.log('Evaluation service completed');
  } catch (error) {
    console.error('Fatal error in evaluation service:', error);
    throw error;
  }
}

/**
 * Generates forecasts for a task based on its fidelity parameter.
 * Creates one forecast per fidelity period that has elapsed since the last forecast.
 */
async function generateForecastsForTask(
  ctx: Context, 
  task: Task & { historicalMarketToken: any | null }
): Promise<void> {
  const prisma = ctx.prisma;
  // Skip if task doesn't have fidelity set
  if (!task.fidelity) {
    console.log(`Task ${task.id} has no fidelity set, skipping forecast generation`);
    return;
  }

  if (!task.active) {
    console.log(`Task ${task.id} is not active, skipping forecast generation`);
    return;
  }

  // Skip if task doesn't have a historical market token
  if (!task.historicalMarketTokenId) {
    console.log(`Task ${task.id} has no historical market token, skipping forecast generation`);
    return;
  }

  try {
    // Get the most recent forecast
    const lastForecast = await prisma.forecast.findFirst({
      where: { taskId: task.id },
      orderBy: { timestamp: 'desc' }
    });

    if (!lastForecast) {
      console.log(`No previous forecasts found for task ${task.id}, cannot generate new forecasts`);
      return;
    }

    // Fetch agent that was used for the last forecast
    const agentRecord = await prisma.agent.findUnique({
      where: { id: task.agentId },
    });

    if (!agentRecord) {
      throw new Error(`Agent with ID ${task.agentId} not found for task ${task.id}`);
    }

    const agentParams = agentRecord.hyperparameters as AppConfig || {};
    const agent = await createAgent(agentRecord.name as AgentType, agentParams) as ForecastAgent;

    let prevStartDate: Date;
    const prevForecastParams = (lastForecast.reasoningTrace as any).forecastParams || {};
    if (prevForecastParams.startDate) {
      prevStartDate = new Date(prevForecastParams.startDate);
    } else {
      // Default to start of the day of the last forecast
      prevStartDate = startOfDay(lastForecast.timestamp);
    }
    
    const now = new Date();
    if (!lastForecast) {
      throw new Error(`No forecasts found for task ${task.id}. This function is not meant to create forecasts for the first time, merely keep them up to date`);
    }
    const lastEndDate = lastForecast.timestamp;
    const timeSinceLastForecast = now.getTime() - lastEndDate.getTime();
    const fidelityMs = task.fidelity * 60 * 1000; // Convert minutes to milliseconds
    
    const periodsElapsed = Math.floor(timeSinceLastForecast / fidelityMs);
    
    if (periodsElapsed <= 0) {
      console.log(`Task ${task.id} does not need new forecasts yet`);
      return;
    }

    console.log(`Generating ${periodsElapsed} forecasts for task ${task.id}`);
    
    const forecastService = forecastCrud(ctx);
    
    // Fetch agent that was used for the last forecast
    // Generate forecasts for each elapsed period
    for (let i = 1; i <= periodsElapsed; i++) {
      const forecastTime = new Date(lastEndDate.getTime() + (i * fidelityMs));
      const startDate = new Date(prevStartDate.getTime() + (i * fidelityMs));

      try {
        
        
        const r = await agent.process(task.question, {
          ...prevForecastParams,
          startDate: startDate.toISOString(),
          endDate: forecastTime.toDateString(),
        });

        await forecastService.create({
          taskId: task.id,
          marketTokenId: task.historicalMarketTokenId,
          prediction: parseForecastString(r.forecast) || -1,
          timestamp: forecastTime,
           usedDataItems: r.articles?.map((article: any) => ({
            title: article.title,
            url: article.url || '',
            source: article.source_name || '',
            relevanceScore: article.score,
          })) || [],
        });
        
        console.log(`Created forecast for task ${task.id} at ${forecastTime.toISOString()}`);
      } catch (error) {
        console.error(`Failed to create forecast for task ${task.id}:`, error);
        // Continue with next forecast
      }
    }
  } catch (error) {
    console.error(`Error generating forecasts for task ${task.id}:`, error);
    throw error;
  }
}

/**
 * Creates evaluations for days that have forecasts but no evaluations.
 * Currently only handles AbsoluteDifference metric with daily ranges.
 */
// TODO: This implemmentation assumes instantaneous evaluation where start and end dates are the same.
async function createEvaluationsForTask(
  ctx: Context,
  task: Task & { historicalMarketToken: any | null }
): Promise<void> {
  const prisma = ctx.prisma;
  // Skip if task doesn't have a historical market token
  if (!task.historicalMarketTokenId) {
    console.log(`Task ${task.id} has no historical market token, skipping evaluation creation`);
    return;
  }

  try {
    // Get all forecasts for the task
    const forecasts = await prisma.forecast.findMany({
      where: { taskId: task.id },
      orderBy: { timestamp: 'asc' }
    });

    if (!forecasts || forecasts.length === 0) {
      console.log(`Task ${task.id} has no forecasts, skipping evaluation creation`);
      return;
    }

    // Get all existing evaluations for AbsoluteDifference metric
    const existingEvals = await prisma.eval.findMany({
      where: {
        taskId: task.id,
        metricType: 'AbsoluteDifference'
      }
    });

    // Group forecasts by day
    const forecastsByDay = groupForecastsByDay(forecasts);
    
    // Create evaluations for each day that doesn't have one
    for (const [dayKey, dayForecasts] of forecastsByDay.entries()) {
      const day = fetchDatePart(dayForecasts[0].timestamp);
      
      // Check if evaluation already exists for this day
      const evalExists = existingEvals.some(e => 
        fetchDatePart(e.startDate) === day && 
        fetchDatePart(e.endDate) === day
      );

      
      if (!evalExists) {
        console.log(`Creating evaluation for task ${task.id} on ${dayKey}`);
        try {
          await evaluateTask(ctx, task.id, dayForecasts[0].timestamp, dayForecasts[0].timestamp);
        } catch (error) {
          console.error(`Failed to create evaluation for task ${task.id} on ${dayKey}:`, error);
          // Continue with next day
        }
      }
    }
  } catch (error) {
    console.error(`Error creating evaluations for task ${task.id}:`, error);
    throw error;
  }
}


function fetchDatePart(date: Date): string {
 return date.toISOString().split('T')[0]
}

/**
 * Groups forecasts by day (YYYY-MM-DD format)
 */
function groupForecastsByDay(forecasts: Forecast[]): Map<string, Forecast[]> {
  const grouped = new Map<string, Forecast[]>();
  
  for (const forecast of forecasts) {
    const dayKey = forecast.timestamp.toISOString().split('T')[0];
    
    if (!grouped.has(dayKey)) {
      grouped.set(dayKey, []);
    }
    
    grouped.get(dayKey)!.push(forecast);
  }
  
  return grouped;
}

/**
 * Returns the start of the day (00:00:00.000) for a given date
 */
function startOfDay(date: Date): Date {
  const start = new Date(date);
  start.setUTCHours(0, 0, 0, 0);
  return start;
}

/**
 * Returns the end of the day (23:59:59.999) for a given date
 */
function endOfDay(date: Date): Date {
  const end = new Date(date);
  end.setUTCHours(23, 59, 59, 999);
  return end;
}

// Export for use in other modules
export {
  generateForecastsForTask,
  createEvaluationsForTask,
  groupForecastsByDay,
  startOfDay,
  endOfDay
};
