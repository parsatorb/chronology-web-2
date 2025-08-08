import { TRPCError } from '@trpc/server';
import { Context } from '@server/trpc/core';
import { AppConfig, BaseLLMConfig } from '@server/config/default';
import { findOrCreateAgent } from './agents';

export const taskCrud = (context: Context) => ({
  create: async (input: {
    name: string;
    question: string;
    agentId?: string;
    panelId?: string;
  }) => {
    const user = context.auth.user;
    if (!user) {
      throw new Error('User not authenticated');
    }

    const { name, question, agentId, panelId } = input;
    let finalAgentId = agentId;

    if (panelId) {
      const panel = await context.prisma.panel.findUnique({
        where: { id: panelId },
        select: { defaultAgentId: true },
      });

      if (panel?.defaultAgentId) {
        finalAgentId = panel.defaultAgentId;
      }
    }

    if (!finalAgentId) {
      const appConfig: AppConfig = context.config;
      const defaultProvider = appConfig.llm.defaultProvider;
      const defaultModelName = (
        appConfig.llm[defaultProvider as keyof typeof appConfig.llm] as BaseLLMConfig
      )?.model;
      if (!defaultModelName) {
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: `Cannot resolve Agent to assign to task`,
        });
      }

      const agent = await findOrCreateAgent(
        context,
        defaultModelName,
        appConfig as any,
        `Auto-created agent for default LLM provider: ${defaultProvider} and Model:  ${defaultModelName}.`,
      );
      finalAgentId = agent.id;
    }

    const newTask = await context.prisma.task.create({
      data: {
        name,
        question,
        agent: {
          connect: {
            id: finalAgentId,
          },
        },
        visibilities: {
          create: {
            userId: user.id,
            level: 'OWNER',
          },
        },
        ...(panelId && {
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
  },

  getAll: async () => {
    const user = context.auth.user;
    if (!user) {
      return [];
    }

    if (user.superuser) {
      return context.prisma.task.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: 'desc' },
      });
    }

    return context.prisma.task.findMany({
      where: {
        deletedAt: null,
        visibilities: {
          some: {
            userId: user.id,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  delete: async (input: { taskId: string }) => {
    const user = context.auth.user;
    if (!user) {
      throw new Error('User not authenticated');
    }

    if (!user.superuser) {
      const task = await context.prisma.task.findUnique({
        where: { id: input.taskId },
      });
      if (!task) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Task not found' });
      }
      const visibility = await context.prisma.userTaskVisibility.findUnique({
        where: {
          userId_taskId: {
            userId: user.id,
            taskId: input.taskId,
          },
        },
      });
      if (!visibility) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You do not have access to this task',
        });
      }
    }

    await context.prisma.task.update({
      where: { id: input.taskId },
      data: { deletedAt: new Date() },
    });
    return { success: true };
  },

  getById: async (input: { taskId: string }) => {
    const user = context.auth.user;
    if (!user) {
      throw new Error('User not authenticated');
    }

    const task = await context.prisma.task.findFirst({
      where: {
        id: input.taskId,
        deletedAt: null,
        ...(user.superuser
          ? {}
          : {
              visibilities: {
                some: {
                  userId: user.id,
                },
              },
            }),
      },
    });

    if (!task) {
      const taskExists = await context.prisma.task.count({
        where: { id: input.taskId, deletedAt: null },
      });
      if (taskExists === 0) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Task not found',
        });
      }
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'You do not have access to this task',
      });
    }
    return task;
  },

  update: async (input: { id: string; name: string }) => {
    const { id, name } = input;
    const user = context.auth.user;
    if (!user) {
      throw new Error('User not authenticated');
    }

    if (!user.superuser) {
      const task = await context.prisma.task.findUnique({ where: { id } });
      if (!task) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Task not found' });
      }
      const visibility = await context.prisma.userTaskVisibility.findUnique({
        where: {
          userId_taskId: {
            userId: user.id,
            taskId: id,
          },
        },
      });
      if (!visibility) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You do not have access to this task',
        });
      }
    }

    const updatedTask = await context.prisma.task.update({
      where: { id },
      data: { name },
    });
    return updatedTask;
  },
});
