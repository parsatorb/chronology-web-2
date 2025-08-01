import { sanitizeAndSortJSON } from '@server/utils';
import { Context } from '@server/trpc/core';

export async function findOrCreateAgent(
  ctx: Context,
  name: string,
  hyperparameters: any,
  description?: string,
) {
    const prisma = ctx.prisma;
    const sortedHyperparameters = sanitizeAndSortJSON(hyperparameters);
    const existingAgent = await prisma.agent.findFirst({
        where: {
        name,
        hyperparameters: { equals: sortedHyperparameters },
        },
    });

    if (existingAgent) {
        return existingAgent;
    }

    return prisma.agent.create({
        data: {
        name,
        hyperparameters: sortedHyperparameters,
        description,
        },
    });
}
