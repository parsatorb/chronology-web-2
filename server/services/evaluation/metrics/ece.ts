import { BaseMetric } from './types'; // Adjust path as needed

/**
 * Expected Calibration Error (ECE):
 *   ECE = ∑₁ᴮ (nᵢ / N) · |pᵢ − cᵢ|
 * where:
 *  - B = number of bins
 *  - nᵢ = count of samples in bin i
 *  - N = total number of samples
 *  - pᵢ = avg forecasted probability in bin i
 *  - cᵢ = avg actual outcome in bin i
 */
export const calibrationECE: BaseMetric<{ numBins?: number }> = {
  name: 'Calibration ECE',
  description:
    'Measures calibration by binning predicted probabilities and comparing the average predicted probability (confidence) to the empirical average outcome in each bin.',
  defaultParams: { numBins: 10 },

  calculate(alignedData, params = {}) {
    const B = params.numBins ?? this.defaultParams!.numBins!;
    const N = alignedData.length;
    if (N === 0) return null;

    // initialize bins
    const bins = Array.from({ length: B }, () => ({
      count: 0,
      sumPred: 0,
      sumActual: 0,
    }));

    let skipped = 0;

    // assign each sample to a bin
    for (const { forecast, price } of alignedData) {
      const p = forecast.prediction;
      const y = price.price;
      if (p == null || y == null || isNaN(p) || isNaN(y)) {
        skipped++;
        continue;
      }
      // ensure p in [0,1]
      const clipped = Math.min(Math.max(p, 0), 1);
      const idx = Math.min(Math.floor(clipped * B), B - 1);
      bins[idx].count++;
      bins[idx].sumPred += clipped;
      bins[idx].sumActual += y;
    }

    // compute ECE
    let ece = 0;
    for (const { count, sumPred, sumActual } of bins) {
      if (count > 0) {
        const p_i = sumPred / count;
        const c_i = sumActual / count;
        ece += (count / N) * Math.abs(p_i - c_i);
      }
    }

    // collect detailed diagnostics
    const details = {
      binCounts: bins.map(b => b.count),
      binConfs: bins.map(b => (b.count > 0 ? b.sumPred / b.count : 0)),
      binAccs: bins.map(b => (b.count > 0 ? b.sumActual / b.count : 0)),
      skipped,
    };

    return { score: ece, details };
  },
};
