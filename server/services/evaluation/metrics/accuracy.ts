import type { AlignedData, BaseMetric } from './types';

export interface AccuracyParams {
  threshold: number; // Confidence threshold for making predictions (e.g., 0.5)
}

/**
 * Calculate accuracy metrics:
 * - Simple accuracy: percentage of correct predictions above threshold
 * - Average precision: ranking-sensitive accuracy for top K predictions
 */
export const accuracyMetric: BaseMetric<AccuracyParams> = {
  name: 'accuracy',
  description: 'Percentage of correct predictions above a confidence threshold.',
  calculate: (
    alignedData: AlignedData[],
    params?: AccuracyParams
  ): number | null => {
    if (alignedData.length === 0) {
      return null;
    }

    const forecasts = alignedData.map(d => d.forecast);
    const prices = alignedData.map(d => d.price);

    // Get the final outcome (last price in the series)
    const finalPrice = prices[prices.length - 1].price;
    const outcome = finalPrice > 0.5 ? 1 : 0; // Binary outcome

    // Calculate simple accuracy
    let correctPredictions = 0;
    let totalPredictions = 0;

    const threshold = params?.threshold ?? 0.5; // Default threshold

    forecasts.forEach(forecast => {
      const prediction = forecast.prediction;
      
      // Only count predictions that meet the confidence threshold
      if (Math.abs(prediction - 0.5) >= Math.abs(threshold - 0.5)) {
        totalPredictions++;
        
        const predictedOutcome = prediction > 0.5 ? 1 : 0;
        if (predictedOutcome === outcome) {
          correctPredictions++;
        }
      }
    });

    if (totalPredictions === 0) {
      return null; // No predictions met the threshold
    }

    return correctPredictions / totalPredictions;
  },
  defaultParams: {
    threshold: 0.5,
  },
};

export interface AveragePrecisionParams {
  k?: number; // Top K predictions to consider
}

export const averagePrecisionMetric: BaseMetric<AveragePrecisionParams> = {
  name: 'averagePrecision',
  description: 'Ranking-sensitive accuracy for top K predictions.',
  calculate: (
    alignedData: AlignedData[],
    params?: AveragePrecisionParams
  ): number | null => {
    if (alignedData.length === 0) {
      return null;
    }

    const forecasts = alignedData.map(d => d.forecast);
    const prices = alignedData.map(d => d.price);

    // Get the final outcome
    const finalPrice = prices[prices.length - 1].price;
    const outcome = finalPrice > 0.5 ? 1 : 0;

    // Sort forecasts by confidence (descending)
    const sortedForecasts = [...forecasts].sort((a, b) => {
      const aConfidence = Math.abs(a.prediction - 0.5);
      const bConfidence = Math.abs(b.prediction - 0.5);
      return bConfidence - aConfidence;
    });

    // Take top K predictions (or all if k not specified)
    const topK = params?.k ? sortedForecasts.slice(0, params.k) : sortedForecasts;
    
    let correctCount = 0;
    let precisionSum = 0;

    topK.forEach((forecast, index) => {
      const predictedOutcome = forecast.prediction > 0.5 ? 1 : 0;
      
      if (predictedOutcome === outcome) {
        correctCount++;
        precisionSum += correctCount / (index + 1);
      }
    });

    return correctCount > 0 ? precisionSum / correctCount : 0;
  },
  defaultParams: {
    k: undefined,
  },
};
