import { AlignedData, BaseMetric, MetricResult } from './types'; // Adjust path as needed


export const binarizedSquareErrorMetric: BaseMetric = {
  name: 'Binarized Squared Error',
  description: 'Mean squared error between forecast probability and outcome binarized to 0 or 1. Lower is better.',

  calculate: (
    alignedData: AlignedData[],
  ): MetricResult | null => {
    if (alignedData.length === 0) return null;

    const scores: number[] = [];

    for (const { forecast, price } of alignedData) {
      const p = forecast.prediction;
      const actual = price.price >= 0.5 ? 1 : 0; // binary outcome
      const brier = Math.pow(p - actual, 2);
      scores.push(brier);
    }

    const mean = scores.reduce((sum, s) => sum + s, 0) / scores.length;

    return {
      score: mean
    };
  }
};


export const squaredErrorMetric: BaseMetric = {
  name: 'Binarized Squared Error',
  description: 'Mean squared error between forecast probability and outcome. Lower is better.',

  calculate: (
    alignedData: AlignedData[],
  ): MetricResult | null => {
    if (alignedData.length === 0) return null;

    const scores: number[] = [];

    for (const { forecast, price } of alignedData) {
      const brier = Math.pow(forecast.prediction - price.price, 2);
      scores.push(brier);
    }

    const mean = scores.reduce((sum, s) => sum + s, 0) / scores.length;

    return {
      score: mean
    };
  }
};

export const BrierScore: BaseMetric = {
  name: 'Brier Score',
  description: 'Exponentially time weighted mean squared error between forecast probability and outcome.',

  calculate: (
    alignedData: AlignedData[],
  ): MetricResult | null => {
    return {score: 0}; // TODO
  }
};


