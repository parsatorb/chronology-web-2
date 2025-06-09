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
        question: z.string().optional(), // Add question field
        agentId: z.uuid().optional(), // Make agentId optional
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { name, question, agentId } = input;
      let finalAgentId = agentId;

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
        },
      });
      return newTask;
    }),

  getAll: procedure.query(async ({ ctx }) => {
    return ctx.prisma.task.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }),

  delete: procedure
    .input(z.object({taskId: z.uuid()}))
    .mutation(async ({ input, ctx }) => {
      await ctx.prisma.task.delete({
        where: { id: input.taskId },
      });
      return { success: true };
    }),
});
