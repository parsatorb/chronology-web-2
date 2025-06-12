import { z } from 'zod/v4';
import { TRPCError } from '@trpc/server';
import { router, procedure } from '../trpc/core';
import { sanitizeAndSortJSON } from '@server/utils';

export const agentsRouter = router({
  getById: procedure
    .input(z.object({ id: z.uuid() }))
    .query(async ({ input, ctx }) => { // query is GET
      const { id } = input;
      const agent = await ctx.prisma.agent.findUnique({
        where: { id },
      });

      if (!agent) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: `Agent with ID ${id} not found.`,
        });
      }
      return agent;
    }),

  findOrCreate: procedure
    .input(
      z.object({
        name: z.string(),
        hyperparameters: z.any(),
        description: z.string().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => { // Mutation is POST
      const { name, hyperparameters, description } = input;

      // Try to find an existing agent by name and hyperparameters
      const existingAgent = await ctx.prisma.agent.findFirst({
        where: {
          name,
          hyperparameters: {equals: sanitizeAndSortJSON(hyperparameters)},
        },
      });

      if (existingAgent) {
        return existingAgent;
      }

      // If not found, create a new agent
      const newAgent = await ctx.prisma.agent.create({
        data: {
          name: name,
          hyperparameters: sanitizeAndSortJSON(hyperparameters),
          description: description,
        },
      });
      return newAgent;
    }),

  getAll: procedure
    .query(async ({ ctx }) => {
      const agents = await ctx.prisma.agent.findMany();
      return agents;
    }),
});

export type AgentsRouter = typeof agentsRouter;
