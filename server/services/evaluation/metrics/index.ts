import { BaseMetric } from './types';
import { absoluteDifferenceMetric } from './difference';

export const allMetrics: BaseMetric<any>[] = [
  absoluteDifferenceMetric
  // accuracyMetric,
  // averagePrecisionMetric,
  // bettingProfitMetric,
  // brierScoreMetric,
  // eceScoreMetric,
];
