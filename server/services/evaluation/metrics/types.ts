import type { Forecast, HistoricalPrice } from '../../../../generated/prisma/client';

export interface AlignedData {
  forecast: Forecast;
  price: HistoricalPrice;
}

export type MetricResult = {
  score: number;         // per‐forecast scores
  details?: Record<string, any>;  // bin‐counts, skip‐counts, …
}

export interface BaseMetric<TParams = Record<string, any>> {
  name: string;
  description: string;
  calculate: (
    alignedData: AlignedData[],
    params?: TParams
  ) => MetricResult | null;
  defaultParams?: TParams;
}
