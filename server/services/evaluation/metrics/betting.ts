import type { HistoricalPrice } from '@/../generated/prisma/client';
import type { AlignedData, BaseMetric } from './types';

export interface BettingParams {
  threshold: number; // Minimum confidence threshold above market price
  budget: number;    // Total budget available
  betSize: number;   // Size of each bet
}

/**
 * Calculate betting profit based on a simple strategy:
 * - Bet when our prediction is X% higher than market price
 * - Fixed bet size per prediction
 * - Calculate total profit/loss
 */
export const bettingProfitMetric: BaseMetric<BettingParams> = {
  name: 'bettingProfit',
  description: 'Calculates profit based on a simple betting strategy.',
  calculate: (
    alignedData: AlignedData[],
    params?: BettingParams
  ): number | null => {
    if (alignedData.length === 0) {
      return null;
    }

    const forecasts = alignedData.map(d => d.forecast);
    const prices = alignedData.map(d => d.price);

    // Get the final outcome (last price in the series)
    const finalPrice = prices[prices.length - 1].price;
    const outcome = finalPrice > 0.5 ? 1 : 0; // Binary outcome

    let totalProfit = 0;
    const budget = params?.budget ?? 1000; // Default budget
    const betSize = params?.betSize ?? 10; // Default bet size
    const threshold = params?.threshold ?? 0.05; // Default threshold

    let remainingBudget = budget;

    // Sort forecasts by timestamp to process chronologically
    const sortedForecasts = [...forecasts].sort((a, b) => 
      a.timestamp.getTime() - b.timestamp.getTime()
    );

    for (const forecast of sortedForecasts) {
      if (remainingBudget < betSize) {
        break; // Not enough budget for more bets
      }

      // Find the market price closest to the forecast timestamp
      const marketPrice = findClosestMarketPrice(forecast.timestamp, prices);
      if (!marketPrice) continue;

      // Check if our prediction is significantly higher than market
      const confidence = forecast.prediction;
      const marketConfidence = marketPrice.price;
      
      if (confidence > marketConfidence + threshold) {
        // Place a bet
        remainingBudget -= betSize;
        
        // Calculate profit/loss
        if (outcome === 1) {
          // We win: get back our bet plus winnings based on market odds
          const odds = 1 / marketConfidence;
          const winnings = betSize * odds;
          totalProfit += winnings - betSize;
        } else {
          // We lose: lose our bet
          totalProfit -= betSize;
        }
      }
    }

    return totalProfit;
  },
  defaultParams: {
    threshold: 0.05,
    budget: 1000,
    betSize: 10,
  },
};

function findClosestMarketPrice(
  timestamp: Date,
  prices: HistoricalPrice[]
): HistoricalPrice | null {
  if (prices.length === 0) return null;

  let closest = prices[0];
  let minDiff = Math.abs(timestamp.getTime() - closest.timestamp.getTime());

  for (const price of prices) {
    const diff = Math.abs(timestamp.getTime() - price.timestamp.getTime());
    if (diff < minDiff) {
      minDiff = diff;
      closest = price;
    }
  }

  return closest;
}
