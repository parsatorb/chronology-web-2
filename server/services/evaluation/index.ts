#!/usr/bin/env ts-node

import { evaluateTask } from './evaluate';
import { Context } from '@server/trpc/core';

export async function runBatchEvaluation(context: Context) {
  const prisma = context.prisma;

  console.log('Starting batch evaluation of tasks...');

  const tasks = await prisma.task.findMany({
    where: {
      historicalMarketId: {
        not: null,
      },
    },
  });

  console.log(`Found ${tasks.length} tasks with historical markets.`);

  for (const task of tasks) {
    await evaluateTask(prisma, task.id);
  }

  console.log('Batch evaluation complete.');
  await prisma.$disconnect();
}
