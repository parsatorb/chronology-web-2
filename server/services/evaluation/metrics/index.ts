import { BaseMetric } from './types';
import { absoluteDifferenceMetric } from './difference';
import { squaredErrorMetric, binarizedSquareErrorMetric } from './brier';
import { calibrationECE } from './ece';

export const allMetrics: BaseMetric<any>[] = [
  absoluteDifferenceMetric,
  // squaredErrorMetric,
  // binarizedSquareErrorMetric,
  // calibrationECE,
  // accuracyMetric,
  // averagePrecisionMetric,
  // bettingProfitMetric,
  // brierScoreMetric,
  // eceScoreMetric,
];
