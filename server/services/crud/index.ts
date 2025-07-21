import { PrismaClient, Prisma } from '../../../generated/prisma';

const prisma = new PrismaClient();

/**
 * -------------------------------------
 * Internal Helpers
 * -------------------------------------
 */
const connectOrUndefined = (id: string | undefined | null) => {
  return id ? { connect: { id } } : undefined;
};

/**
 * -------------------------------------
 * Base Cruds (Few or No Dependencies)
 * -------------------------------------
 */

export const agentCrud = {
  findOrCreate: async (data: Prisma.AgentCreateInput) => {
    const existing = await prisma.agent.findFirst({ where: { name: data.name } });
    if (existing) {
      return prisma.agent.update({ where: { id: existing.id }, data: { name: data.name, description: data.description } });
    }
    return prisma.agent.create({ data });
  },
};

export const dataItemCrud = {
  findOrCreate: async (data: Prisma.DataItemCreateInput) => {
    const existing = await prisma.dataItem.findFirst({ where: { url: data.url || 'undefined' } });
    if (existing) {
      return prisma.dataItem.update({ where: { id: existing.id }, data: { title: data.title, source: data.source } });
    }
    return prisma.dataItem.create({ data });
  },
};

export const userCrud = {
  findOrCreate: (data: Prisma.UserCreateInput) => prisma.user.upsert({
    where: { email: data.email },
    create: data,
    update: { name: data.name },
  }),
};


/**
 * -------------------------------------
 * Complex, Orchestrated Cruds
 * -------------------------------------
 */

export const historicalMarketCrud = {
  create: async (
    marketData: Prisma.HistoricalMarketCreateInput,
    tokens?: Omit<Prisma.MarketTokenCreateInput, 'historicalMarket'>[]
  ) => {
    const market = await prisma.historicalMarket.upsert({
      where: { conditionId: marketData.conditionId },
      create: marketData,
      update: marketData,
    });

    if (tokens) {
      for (const tokenData of tokens) {
        await marketTokenCrud.findOrCreate(market.id, tokenData);
      }
    }
    return prisma.historicalMarket.findUnique({ where: { id: market.id }, include: { tokens: true } });
  },
};

export const marketTokenCrud = {
  findOrCreate: async (historicalMarketId: string, data: Omit<Prisma.MarketTokenCreateInput, 'historicalMarket'>) => {
    return prisma.marketToken.upsert({
      where: { historicalMarketId_tokenId: { historicalMarketId, tokenId: data.tokenId } },
      create: { ...data, historicalMarket: { connect: { id: historicalMarketId } } },
      update: { price: data.price, winner: data.winner },
    });
  },
};

export const historicalPriceCrud = {
  findOrCreate: async (marketTokenId: string, data: Omit<Prisma.HistoricalPriceCreateInput, 'marketToken'>) => {
    return prisma.historicalPrice.upsert({
      where: { marketTokenId_timestamp: { marketTokenId, timestamp: data.timestamp } },
      create: { ...data, marketToken: { connect: { id: marketTokenId } } },
      update: { price: data.price },
    });
  },
};

export const taskCrud = {
  createOrUpdate: async (data: {
    id?: string;
    question: string;
    agent: Prisma.AgentCreateInput;
    owner: Prisma.UserCreateInput;
    market?: Prisma.HistoricalMarketCreateInput & { tokenOutcome: string };
  }) => {
    const agent = await agentCrud.findOrCreate(data.agent);
    const owner = await userCrud.findOrCreate(data.owner);

    let marketTokenId: string | undefined;
    if (data.market) {
      const { tokenOutcome, ...marketDataInput } = data.market;
      // The `tokens` property in HistoricalMarketCreateInput is complex, so we handle it manually.
      const { tokens, ...restOfMarketData } = marketDataInput as any; // Use 'as any' to bypass strict type checking on the complex Prisma type
      const market = await historicalMarketCrud.create(
        restOfMarketData,
        tokens?.create
      );
      const token = market?.tokens.find(t => t.outcome === tokenOutcome);
      if (!token) throw new Error(`Token with outcome "${tokenOutcome}" not found in market.`);
      marketTokenId = token.id;
    }

    const taskData = {
      name: data.question, // Use question as name by default
      question: data.question,
      agentId: agent.id,
      historicalMarketTokenId: marketTokenId,
    };

    const task = await prisma.task.upsert({
      where: { id: data.id || '-1' }, // Use a non-existent ID for creation
      create: taskData,
      update: taskData,
    });

    await userTaskVisibilityCrud.findOrCreate(owner.id, task.id);

    return task;
  },
};

export const forecastCrud = {
  create: async (data: Omit<Prisma.ForecastCreateInput, 'task' | 'HistoricalPrice' | 'usedData'> & {
    taskId: string;
    historicalPriceId?: string;
    marketTokenId?: string;
    usedDataItems?: (Prisma.DataItemCreateInput & { relevanceScore?: number })[];
  }) => {
    const { taskId, historicalPriceId, marketTokenId, usedDataItems, ...forecastData } = data;

    let historicalPrice = null;
    if (historicalPriceId) {
      historicalPrice = await prisma.historicalPrice.findUnique({ where: { id: historicalPriceId } });
    } else if (marketTokenId) {
      const forecastTimestamp = (forecastData.timestamp instanceof Date) ? forecastData.timestamp : new Date(forecastData.timestamp || new Date());

      // First, find the MarketToken by its tokenId
      const marketToken = await prisma.marketToken.findFirst({
        where: { tokenId: marketTokenId },
      });

      if (marketToken) {
        // Then, use the found MarketToken's actual ID to query historical prices
        const prices = await prisma.historicalPrice.findMany({
          where: { marketTokenId: marketToken.id },
          orderBy: { timestamp: 'asc' },
        });

        if (prices.length > 0) {
          // Find the closest historical price to the forecast timestamp
          historicalPrice = prices.reduce((prev, curr) => {
            const prevDiff = Math.abs(prev.timestamp.getTime() - forecastTimestamp.getTime());
            const currDiff = Math.abs(curr.timestamp.getTime() - forecastTimestamp.getTime());
            return (currDiff < prevDiff) ? curr : prev;
          });
        }
      }
    }

    const forecastDataItemsToCreate: Prisma.ForecastDataItemCreateWithoutForecastInput[] = [];
    const seenDataItemIds = new Set<string>();
    if (usedDataItems) {
      for (const item of usedDataItems) {
        const { relevanceScore, ...dataItemInput } = item;
        const dataItem = await dataItemCrud.findOrCreate(dataItemInput);
        if (!seenDataItemIds.has(dataItem.id)) {
          forecastDataItemsToCreate.push({
            relevanceScore,
            dataItem: { connect: { id: dataItem.id } },
          });
          seenDataItemIds.add(dataItem.id);
        }
      }
    }

    const createdForecast = await prisma.forecast.create({
      data: {
        ...forecastData,
        task: { connect: { id: taskId } },
        HistoricalPrice: connectOrUndefined(historicalPrice?.id),
        usedData: { create: forecastDataItemsToCreate },
      },
    });

    // Set hasForecasts flag to true for the associated task
    await prisma.task.update({
      where: { id: taskId },
      data: { hasForecasts: true },
    });

    return createdForecast;
  },
};

export const panelCrud = {
  create: async (data: Prisma.PanelCreateInput & {
    taskIds?: string[];
    tasksToCreate?: Parameters<typeof taskCrud.createOrUpdate>[0][];
  }) => {
    const { taskIds = [], tasksToCreate = [], ...panelData } = data;
    const createdTaskIds: string[] = [];
    for (const taskData of tasksToCreate) {
      const task = await taskCrud.createOrUpdate(taskData);
      createdTaskIds.push(task.id);
    }

    const allTaskIds = [...new Set([...taskIds, ...createdTaskIds])];

    return prisma.panel.create({
      data: {
        ...panelData,
        tasks: {
          create: allTaskIds.map(taskId => ({ task: { connect: { id: taskId } } }))
        },
      },
    });
  },
  addTask: (panelId: string, taskId: string) => panelTaskCrud.findOrCreate(panelId, taskId),
  removeTask: (panelId: string, taskId: string) => prisma.panelTask.delete({ where: { panelId_taskId: { panelId, taskId } } }),
};

export const evalCrud = {
  create: async (data: Omit<Prisma.EvalCreateInput, 'task'> & { taskId: string }) => {
    const { taskId, ...evalData } = data;
    return prisma.eval.create({
      data: {
        ...evalData,
        task: { connect: { id: taskId } },
      },
    });
  },
};

/**
 * -------------------------------------
 * Join Table Cruds
 * -------------------------------------
 */

export const panelTaskCrud = {
  findOrCreate: (panelId: string, taskId: string) => prisma.panelTask.upsert({
    where: { panelId_taskId: { panelId, taskId } },
    create: { panelId, taskId },
    update: {},
  }),
};

export const userTaskVisibilityCrud = {
  findOrCreate: (userId: string, taskId: string) => prisma.userTaskVisibility.upsert({
    where: { userId_taskId: { userId, taskId } },
    create: { userId, taskId, level: 'OWNER' },
    update: {},
  }),
};
