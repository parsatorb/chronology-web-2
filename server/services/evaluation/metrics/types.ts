import type { Forecast, HistoricalPrice } from '@/../generated/prisma/client';

export interface AlignedData {
  forecast: Forecast;
  price: HistoricalPrice;
}

export interface BaseMetric<TParams = Record<string, any>> {
  name: string;
  description: string;
  calculate: (
    alignedData: AlignedData[],
    params?: TParams
  ) => number | null;
  defaultParams?: TParams;
}
