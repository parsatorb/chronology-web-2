import { accuracyMetric, averagePrecisionMetric } from './accuracy';
import { bettingProfitMetric } from './betting';
import { brierScoreMetric } from './brier';
import { eceScoreMetric } from './ece';
import { BaseMetric } from './types';

export const allMetrics: BaseMetric<any>[] = [
  accuracyMetric,
  averagePrecisionMetric,
  bettingProfitMetric,
  brierScoreMetric,
  eceScoreMetric,
];
