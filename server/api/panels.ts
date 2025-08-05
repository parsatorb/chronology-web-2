import { z } from 'zod/v4';
import { TRPCError } from '@trpc/server';
import { router, protectedProcedure as procedure } from '../trpc/core';

export const panelsRouter = router({
  create: procedure
    .input(
      z.object({
        name: z.string(),
        defaultAgentId: z.uuid().optional()
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { name, defaultAgentId } = input;
      const newPanel = await ctx.prisma.panel.create({
        data: {
          name,
          defaultAgentId
        },
      });
      return newPanel;
    }),

  getAll: procedure
    .query(async ({ ctx }) => {
      const panels = await ctx.prisma.panel.findMany({
        include: {
          tasks: {
            where: {
              task: {
                deletedAt: null,
              },
            },
            include: {
              task: true,
            },
          },
        },
      });
      return panels;
    }),

  getById: procedure
    .input(z.object({ id: z.string() }))
    .query(async ({ input, ctx }) => {
      const { id } = input;
      const panel = await ctx.prisma.panel.findUnique({
        where: { id },
        include: {
          tasks: {
            where: {
              task: {
                deletedAt: null,
              },
            },
            include: {
              task: true
            },
          },
        },
      });

      if (!panel) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: `Panel with ID ${id} not found.`,
        });
      }
      return panel;
    }),

  delete: procedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ input, ctx }) => {
      const { id } = input;
      await ctx.prisma.panel.delete({
        where: { id },
      });
      return { id };
    }),

  addTask: procedure
    .input(
      z.object({
        panelId: z.string(),
        taskId: z.string(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { panelId, taskId } = input;
      const panelTask = await ctx.prisma.panelTask.create({
        data: {
          panelId,
          taskId,
        },
      });
      return panelTask;
    }),

  update: procedure
    .input(
      z.object({
        id: z.string(),
        name: z.string(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const { id, name } = input;
      const updatedPanel = await ctx.prisma.panel.update({
        where: { id },
        data: { name },
      });
      return updatedPanel;
    }),
});

export type PanelsRouter = typeof panelsRouter;
