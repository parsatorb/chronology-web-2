import type { AlignedData, BaseMetric, MetricResult } from './types';

/**
 * Calculate 1 minus the absolute difference between the forecast prediction and the final outcome.
 * This metric provides a score where a higher value indicates a more accurate forecast.
 * A score of 1 means the prediction was exactly correct, and 0 means it was completely off (e.g., 0 vs 1).
 */
export const absoluteDifferenceMetric: BaseMetric<Record<string, never>> = {
  name: 'absoluteDifferenceMetric',
  description: '1 minus the absolute difference between the forecast prediction and the final outcome.',
  calculate: (
    alignedData: AlignedData[],
    // No specific parameters needed for this metric
  ): MetricResult | null => {
    if (alignedData.length === 0) {
      return null;
    }

    const results = alignedData.map(
        data => {
            const forecast = data.forecast;
            const price = data.price;

            if (!forecast || !price) {
                return null; // Skip if no forecast or price data
            }

            // Calculate the absolute difference
            const absoluteDifference = Math.abs(forecast.prediction - price.price);

            // Return 1 minus the absolute difference
            return 1 - absoluteDifference;
        }
    ).filter(value => value !== null);

    if (results.length === 0) {
        console.warn('No valid results found for absoluteDifferenceMetric.');
        return null; // No valid results to return
    }

    if (results.length > 1) {
        console.warn(`Multiple results found for absoluteDifferenceMetric, returning the last value.`);
    }

    return {
        score: results[results.length - 1], 
    }


  },
};
