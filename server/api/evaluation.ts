import { router, protectedProcedure as procedure } from '@server/trpc/core';
import { z } from 'zod';
import { Prisma } from '@prisma/client';

async function getMultiAgentStats(
  ctx: { prisma: Prisma.TransactionClient },
  input: {
    dateRange?: { from?: string; to?: string };
    metricType: string;
  },
) {
  const dateRange = input.dateRange
    ? {
        from: input.dateRange.from ? new Date(input.dateRange.from) : undefined,
        to: input.dateRange.to ? new Date(input.dateRange.to) : undefined,
      }
    : undefined;

  const where: any = {
    metricType: input.metricType,
  };

  if (dateRange?.from) {
    where.endDate = { ...where.endDate, gte: dateRange.from };
  }
  if (dateRange?.to) {
    where.endDate = { ...where.endDate, lte: dateRange.to };
  }

  const evals = await ctx.prisma.eval.findMany({
    where,
    include: {
      task: {
        include: {
          agent: true,
        },
      },
    },
  });

  const agentEvals: {
    [agentId: string]: {
      name: string;
      scores: number[];
      dailyData: { [date: string]: number[] };
    };
  } = {};

  for (const e of evals) {
    if (e.task && e.score !== null) {
      const agentId = e.task.agentId;
      if (!agentEvals[agentId]) {
        agentEvals[agentId] = {
          name: e.task.agent.name,
          scores: [],
          dailyData: {},
        };
      }
      agentEvals[agentId].scores.push(e.score);
      const date = e.endDate.toISOString().split('T')[0];
      if (!agentEvals[agentId].dailyData[date]) {
        agentEvals[agentId].dailyData[date] = [];
      }
      agentEvals[agentId].dailyData[date].push(e.score);
    }
  }

  const agentStats = Object.entries(agentEvals).map(([agentId, data]) => {
    const sum = data.scores.reduce((a, b) => a + b, 0);
    const avg = sum / data.scores.length || 0;
    const stdDev =
      Math.sqrt(
        data.scores
          .map((x) => Math.pow(x - avg, 2))
          .reduce((a, b) => a + b, 0) / data.scores.length,
      ) || 0;

    const timeSeries = Object.entries(data.dailyData)
      .map(([date, scores]) => {
        const dailySum = scores.reduce((a, b) => a + b, 0);
        const dailyAvg = dailySum / scores.length || 0;
        const dailyStdDev =
          Math.sqrt(
            scores
              .map((x) => Math.pow(x - dailyAvg, 2))
              .reduce((a, b) => a + b, 0) / scores.length,
          ) || 0;
        return {
          timestamp: date,
          mean: dailyAvg,
          sd: dailyStdDev,
        };
      })
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));

    return {
      agentId,
      name: data.name,
      averageScore: avg,
      stdDev,
      timeSeries,
    };
  });

  return agentStats;
}

const dateRangeSchema = z.object({
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
}).optional();

export const evaluationRouter = router({
  // Get evaluations for a specific task
  getTaskEvaluations: procedure
    .input(z.object({
      taskId: z.string(),
      dateRange: dateRangeSchema,
    }))
    .query(async ({ input, ctx }) => {
      const dateRange = input.dateRange ? {
        from: input.dateRange.from ? new Date(input.dateRange.from) : undefined,
        to: input.dateRange.to ? new Date(input.dateRange.to) : undefined,
      } : undefined;

      const where: any = {
        taskId: input.taskId,
      };

      if (dateRange?.from) {
        where.endDate = { ...where.endDate, gte: dateRange.from };
      }
      if (dateRange?.to) {
        where.endDate = { ...where.endDate, lte: dateRange.to };
      }

      return await ctx.prisma.eval.findMany({
        where,
        include: {
          task: {
            include: {
              agent: true,
            },
          },
        },
      });
    }),

  // Get aggregated evaluations for a specific agent
  getAgentEvaluations: procedure
    .input(z.object({
      agentId: z.string(),
      dateRange: dateRangeSchema,
    }))
    .query(async ({ input, ctx }) => {
      const dateRange = input.dateRange ? {
        from: input.dateRange.from ? new Date(input.dateRange.from) : undefined,
        to: input.dateRange.to ? new Date(input.dateRange.to) : undefined,
      } : undefined;

      const where: any = {
        task: {
          agentId: input.agentId,
        },
      };

      if (dateRange?.from) {
        where.endDate = { ...where.endDate, gte: dateRange.from };
      }
      if (dateRange?.to) {
        where.endDate = { ...where.endDate, lte: dateRange.to };
      }

      const evals = await ctx.prisma.eval.findMany({
        where,
        select: {
          score: true,
          taskId: true,
          metricType: true,
        },
      });

      const tasksById: { [taskId: string]: { scores: number[], metricType: string } } = {};
      for (const e of evals) {
        if (e.taskId) {
          if (!tasksById[e.taskId]) {
            tasksById[e.taskId] = { scores: [], metricType: e.metricType };
          }
          tasksById[e.taskId].scores.push(e.score);
        }
      }

      const taskEvals = Object.entries(tasksById).map(([taskId, data]) => {
        const sum = data.scores.reduce((a, b) => a + b, 0);
        const avg = sum / data.scores.length || 0;
        const stdDev = Math.sqrt(data.scores.map(x => Math.pow(x - avg, 2)).reduce((a, b) => a + b, 0) / data.scores.length) || 0;
        return {
          taskId,
          metricType: data.metricType,
          _avg: {
            score: avg,
          },
          _stdDev: {
            score: stdDev,
          },
          _count: {
            id: data.scores.length,
          },
        };
      });

      const taskIds = Object.keys(tasksById);
      const tasks = await ctx.prisma.task.findMany({
        where: {
          id: {
            in: taskIds || [],
          },
        },
        select: {
          id: true,
          name: true,
        },
      });

      return taskEvals.map((e) => ({
        ...e,
        taskName: tasks.find((t) => t.id === e.taskId)?.name || 'Unknown Task',
      }));
    }),

  // Get all evaluation metrics for an agent, grouped by tasks
  getAgentEvaluationHistory: procedure
    .input(z.object({
      agentId: z.string(),
      metricType: z.string().optional(),
      dateRange: dateRangeSchema,
    }))
    .query(async ({ input, ctx }) => {

      const whereClause: any = {
        task: {
          agentId: input.agentId,
          deletedAt: null
        }
      };

      if (input.metricType) {
        whereClause.metricType = input.metricType;
      }

      if (input.dateRange) {
        whereClause.endDate = {};
        if (input.dateRange.from) {
          whereClause.endDate.gte = new Date(input.dateRange.from);
        }
        if (input.dateRange.to) {
          whereClause.endDate.lte = new Date(input.dateRange.to);
        }
      }

      console.log(JSON.stringify(whereClause, null, 2));

      return await ctx.prisma.eval.findMany({
        where: whereClause,
        include: {
          task: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: { endDate: 'asc' },
      });
  }),

  getTaskEvaluationsByMetric: procedure
    .input(z.object({
      taskId: z.string(),
      metricType: z.string().optional(),
      dateRange: dateRangeSchema,
    }))
    .query(async ({ input, ctx }) => {
      const whereClause: any = {
        taskId: input.taskId,
      };

      if (input.metricType) {
        whereClause.metricType = input.metricType;
      }

      if (input.dateRange) {
        whereClause.endDate = {};
        if (input.dateRange.from) {
          whereClause.endDate.gte = new Date(input.dateRange.from);
        }
        if (input.dateRange.to) {
          whereClause.endDate.lte = new Date(input.dateRange.to);
        }
      }

      return await ctx.prisma.eval.findMany({
        where: whereClause,
        include: {
          task: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: { endDate: 'asc' },
      });
    }),

  getMultiAgentEvaluations: procedure
    .input(
      z.object({
        dateRange: dateRangeSchema,
        metricType: z.string(),
      }),
    )
    .query(async ({ input, ctx }) => {
      return await getMultiAgentStats(ctx, input);
    }),

  getSummaryMetrics: procedure
    .input(
      z.object({
        dateRange: dateRangeSchema,
        metricType: z.string(),
      }),
    )
    .query(async ({ input, ctx }) => {
      const agentStats = await getMultiAgentStats(ctx, input);

      if (agentStats.length === 0) {
        return {
          bestAgent: null,
          worstAgent: null,
          averageScore: 0,
        };
      }

      const bestAgent = agentStats.reduce((best, current) =>
        current.averageScore > best.averageScore ? current : best,
      );
      const worstAgent = agentStats.reduce((worst, current) =>
        current.averageScore < worst.averageScore ? current : worst,
      );
      const totalAverageScore =
        agentStats.reduce((sum, current) => sum + current.averageScore, 0) /
        agentStats.length;

      return {
        bestAgent,
        worstAgent,
        averageScore: totalAverageScore,
      };
    }),

  getAvailableMetricTypes: procedure
    .query(async ({ ctx }) => {
      const distinctMetrics = await ctx.prisma.eval.findMany({
        select: {
          metricType: true,
        },
        distinct: ['metricType'],
      });
      return distinctMetrics.map((m) => m.metricType);
    }),
});
