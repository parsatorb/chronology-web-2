import type { BaseMetric, AlignedData } from './types';

/**
 * Calculate Brier Score for forecasts vs actual outcomes
 * Brier Score = mean((prediction - outcome)^2)
 * Lower scores are better, with 0 being perfect and 1 being worst possible
 */
export const brierScoreMetric: BaseMetric = {
  name: 'brierScore',
  description: 'Calculates the Brier Score for forecasts.',
  calculate: (alignedData: AlignedData[]): number | null => {
    if (alignedData.length === 0) {
      return null;
    }

    // Get the final outcome from the last price in the aligned data
    const finalPrice = alignedData[alignedData.length - 1].price.price;
    const outcome = finalPrice > 0.5 ? 1 : 0; // Binary outcome

    // Calculate Brier score for each aligned forecast
    const brierScores = alignedData.map(({ forecast }) => {
      const prediction = forecast.prediction;
      return Math.pow(prediction - outcome, 2);
    });

    // Return mean Brier score
    return (
      brierScores.reduce((sum, score) => sum + score, 0) / brierScores.length
    );
  },
};
