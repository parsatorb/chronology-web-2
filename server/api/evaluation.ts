// import { router, procedure } from '@server/trpc/core';
// import { z } from 'zod';
// import { evaluateTask, evaluateAgent } from '@server/services/evaluation/index_old';

// const dateRangeSchema = z.object({
//   from: z.string().datetime().optional(),
//   to: z.string().datetime().optional(),
// }).optional();

// export const evaluationRouter = router({
//   // Get evaluations for a specific task
//   getTaskEvaluations: procedure
//     .input(z.object({
//       taskId: z.string(),
//       dateRange: dateRangeSchema,
//     }))
//     .query(async ({ input, ctx }) => {
//       const dateRange = input.dateRange ? {
//         from: input.dateRange.from ? new Date(input.dateRange.from) : undefined,
//         to: input.dateRange.to ? new Date(input.dateRange.to) : undefined,
//       } : undefined;

//       return await evaluateTask(input.taskId, dateRange);
//     }),

//   // Get aggregated evaluations for a specific agent
//   getAgentEvaluations: procedure
//     .input(z.object({
//       agentId: z.string(),
//       dateRange: dateRangeSchema,
//     }))
//     .query(async ({ input, ctx }) => {
//       const dateRange = input.dateRange ? {
//         from: input.dateRange.from ? new Date(input.dateRange.from) : undefined,
//         to: input.dateRange.to ? new Date(input.dateRange.to) : undefined,
//       } : undefined;

//       return await evaluateAgent(input.agentId, dateRange);
//     }),

//   // Get historical evaluations from database for a task
//   getTaskEvaluationHistory: procedure
//     .input(z.object({
//       taskId: z.string(),
//       metricType: z.string().optional(),
//       dateRange: dateRangeSchema,
//     }))
//     .query(async ({ input, ctx }) => {
//       const whereClause: any = {
//         taskId: input.taskId,
//       };

//       if (input.metricType) {
//         whereClause.metricType = input.metricType;
//       }

//       if (input.dateRange) {
//         whereClause.createdAt = {};
//         if (input.dateRange.from) {
//           whereClause.createdAt.gte = new Date(input.dateRange.from);
//         }
//         if (input.dateRange.to) {
//           whereClause.createdAt.lte = new Date(input.dateRange.to);
//         }
//       }

//       return await ctx.prisma.eval.findMany({
//         where: whereClause,
//         orderBy: { createdAt: 'desc' },
//       });
//     }),

//   // Get all evaluation metrics for an agent across all tasks
//   getAgentEvaluationHistory: procedure
//     .input(z.object({
//       agentId: z.string(),
//       metricType: z.string().optional(),
//       dateRange: dateRangeSchema,
//     }))
//     .query(async ({ input, ctx }) => {
//       const whereClause: any = {
//         task: {
//           agentId: input.agentId,
//         },
//       };

//       if (input.metricType) {
//         whereClause.metricType = input.metricType;
//       }

//       if (input.dateRange) {
//         whereClause.createdAt = {};
//         if (input.dateRange.from) {
//           whereClause.createdAt.gte = new Date(input.dateRange.from);
//         }
//         if (input.dateRange.to) {
//           whereClause.createdAt.lte = new Date(input.dateRange.to);
//         }
//       }

//       return await ctx.prisma.eval.findMany({
//         where: whereClause,
//         include: {
//           task: {
//             select: {
//               id: true,
//               name: true,
//             },
//           },
//         },
//         orderBy: { createdAt: 'desc' },
//       });
//     }),
// });
