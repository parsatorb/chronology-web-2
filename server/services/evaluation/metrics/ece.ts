import type { AlignedData, BaseMetric } from './types';

export interface ECEParams {
  numBins: number; // Number of bins for calibration
}

/**
 * Calculate Expected Calibration Error (ECE)
 * ECE = Σ (b_i * |p_i - c_i|)
 * where b_i is the fraction of samples in bin i,
 * p_i is the average predicted probability in bin i,
 * c_i is the average accuracy in bin i
 */
export const eceScoreMetric: BaseMetric<ECEParams> = {
  name: 'eceScore',
  description: 'Calculates the Expected Calibration Error (ECE).',
  calculate: (
    alignedData: AlignedData[],
    params?: ECEParams
  ): number | null => {
    if (alignedData.length === 0) {
      return null;
    }

    const forecasts = alignedData.map(d => d.forecast);
    const prices = alignedData.map(d => d.price);

    // Get the final outcome (last price in the series)
    const finalPrice = prices[prices.length - 1].price;
    const outcome = finalPrice > 0.5 ? 1 : 0; // Binary outcome

    const numBins = params?.numBins ?? 10; // Default number of bins

    // Create bins
    const bins: Array<{ predictions: number[]; outcomes: number[] }> = [];
    for (let i = 0; i < numBins; i++) {
      bins.push({ predictions: [], outcomes: [] });
    }

    // Assign forecasts to bins based on prediction confidence
    forecasts.forEach(forecast => {
      const prediction = forecast.prediction;
      const binIndex = Math.min(Math.floor(prediction * numBins), numBins - 1);
      bins[binIndex].predictions.push(prediction);
      bins[binIndex].outcomes.push(outcome);
    });

    // Calculate ECE
    let ece = 0;
    const totalSamples = forecasts.length;

    bins.forEach(bin => {
      if (bin.predictions.length === 0) return;

      const binSize = bin.predictions.length;
      const avgPrediction = bin.predictions.reduce((sum, p) => sum + p, 0) / binSize;
      const avgAccuracy = bin.outcomes.reduce((sum, o) => sum + o, 0) / binSize;
      
      const binWeight = binSize / totalSamples;
      ece += binWeight * Math.abs(avgPrediction - avgAccuracy);
    });

    return ece;
  },
  defaultParams: {
    numBins: 10,
  },
};
