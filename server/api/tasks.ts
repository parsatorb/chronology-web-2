import { z } from 'zod/v4';
import { TRPCError } from '@trpc/server'; // Import TRPCError
import { router, procedure } from '../trpc/core';
import { AppConfig, BaseLLMConfig } from '../config/default';
import { agentsRouter } from './agents';

export const taskRouter = router({
  create: procedure
    .input(
      z.object({
        name: z.string().min(1),
        question: z.string().optional(),
        agentId: z.uuid().optional(),
        panelId: z.string().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { name, question, agentId, panelId } = input;
      let finalAgentId = agentId;

      if (panelId) {
        // Check if panel has a defaultAgentId
        const panel = await ctx.prisma.panel.findUnique({
          where: { id: panelId },
          select: { defaultAgentId: true }
        });
        
        if (panel?.defaultAgentId) {
          finalAgentId = panel.defaultAgentId;
        }
      }

      if (!finalAgentId) {

        // If agentId is not provided, find or create an agent based on current config
        const appConfig: AppConfig = ctx.config;
        const defaultProvider = appConfig.llm.defaultProvider;
        const defaultModelName = (appConfig.llm[defaultProvider as keyof typeof appConfig.llm] as BaseLLMConfig)?.model;
        if (!defaultModelName) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: `Cannot resolve Agent to assign to task`
          });
        }

        // Lol this is really bad form. TODO: Create Service layer and seperate business and API routing
        const agent = await agentsRouter.createCaller(ctx).findOrCreate({
          name: defaultModelName,
          hyperparameters: appConfig as any,
          description: `Auto-created agent for default LLM provider: ${defaultProvider} and Model:  ${defaultModelName}.`,
        });
        finalAgentId = agent.id;
      }

      const newTask = await ctx.prisma.task.create({
        data: {
          name,
          question,
          agent: {
            connect: {
              id: finalAgentId,
            },
          },
          ...(panelId && { // Conditionally add PanelTask creation
            panels: {
              create: {
                panel: {
                  connect: {
                    id: panelId,
                  },
                },
              },
            },
          }),
        },
      });
      return newTask;
    }),

  getAll: procedure.query(async ({ ctx }) => {
    return ctx.prisma.task.findMany({
      where: { deletedAt: null }, // Filter out soft-deleted tasks
      orderBy: { createdAt: 'desc' },
    });
  }),

  delete: procedure
    .input(z.object({taskId: z.uuid()}))
    .mutation(async ({ input, ctx }) => {
      await ctx.prisma.task.update({
        where: { id: input.taskId },
        data: { deletedAt: new Date() }, // Soft delete by setting deletedAt
      });
      return { success: true };
    }),

  getById: procedure
    .input(z.object({ taskId: z.uuid() }))
    .query(async ({ input, ctx }) => {
      const task = await ctx.prisma.task.findUnique({
        where: { id: input.taskId, deletedAt: null }, // Filter out soft-deleted tasks
      });

      if (!task) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Task not found',
        });
      }
      return task;
    }),

  update: procedure
    .input(
      z.object({
        id: z.uuid(),
        name: z.string().min(1),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { id, name } = input;
      const updatedTask = await ctx.prisma.task.update({
        where: { id },
        data: { name },
      });
      return updatedTask;
    }),
});
