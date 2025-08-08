import { Context } from '@server/trpc/core';
import { Prisma } from '../../../generated/prisma';

// Internal Helper
const connectOrUndefined = (id: string | undefined | null) => {
  return id ? { connect: { id } } : undefined;
};

export const dataItemCrud = (context: Context) => ({
  findOrCreate: async (data: Prisma.DataItemCreateInput) => {
    const prismaClient = context.prisma;
    const existing = await prismaClient.dataItem.findFirst({ where: { url: data.url || 'undefined' } });
    if (existing) {
      return existing
    }
    return prismaClient.dataItem.create({ data });
  },
});

export const forecastCrud = (context: Context) => ({
  create: async (data: Omit<Prisma.ForecastCreateInput, 'task' | 'HistoricalPrice' | 'usedData'> & {
    taskId: string;
    historicalPriceId?: string;
    marketTokenId?: string;
    usedDataItems?: (Prisma.DataItemCreateInput & { relevanceScore?: number })[];
  }) => {
    const { taskId, historicalPriceId, marketTokenId, usedDataItems, ...forecastData } = data;

    const prismaClient = context.prisma;

    let historicalPrice = null;
    if (historicalPriceId) {
      historicalPrice = await prismaClient.historicalPrice.findUnique({ where: { id: historicalPriceId } });
    } else if (marketTokenId) {
      const forecastTimestamp = (forecastData.timestamp instanceof Date) ? forecastData.timestamp : new Date(forecastData.timestamp || new Date());

      // First, find the MarketToken by its tokenId
      const marketToken = await prismaClient.marketToken.findFirst({
        where: { tokenId: marketTokenId },
      });

      if (marketToken) {
        // Then, use the found MarketToken's actual ID to query historical prices
        const prices = await prismaClient.historicalPrice.findMany({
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
        const dataItem = await dataItemCrud(context).findOrCreate(dataItemInput);
        if (!seenDataItemIds.has(dataItem.id)) {
          forecastDataItemsToCreate.push({
            relevanceScore,
            dataItem: { connect: { id: dataItem.id } },
          });
          seenDataItemIds.add(dataItem.id);
        }
      }
    }

    const createdForecast = await prismaClient.forecast.create({
      data: {
        ...forecastData,
        task: { connect: { id: taskId } },
        HistoricalPrice: connectOrUndefined(historicalPrice?.id),
        usedData: { create: forecastDataItemsToCreate },
      },
    });

    // Set hasForecasts flag to true for the associated task
    await prismaClient.task.update({
      where: { id: taskId },
      data: { hasForecasts: true },
    });

    return createdForecast;
  },
});
