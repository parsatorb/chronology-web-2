import { Forecast, HistoricalPrice } from '../../../generated/prisma';
import { AlignedData } from './metrics/types';

type AlignmentGranularity = 'daily';

function getDay(date: Date): string {
  return date.toISOString().split('T')[0];
}

// TODO: pretty sloppy, make more robust
export function alignData(
  forecasts: Forecast[],
  prices: HistoricalPrice[],
  granularity: AlignmentGranularity = 'daily'
): AlignedData[] {
  if (granularity !== 'daily') {
    throw new Error(`Unsupported alignment granularity: ${granularity}`); // TODO: Support other granularities in the future
  }

  const pricesByDay = new Map<string, HistoricalPrice>();
  for (const price of prices) {
    pricesByDay.set(getDay(price.timestamp), price);
  }

  const alignedData: AlignedData[] = [];
  for (const forecast of forecasts) {
    const day = getDay(forecast.timestamp);
    const price = pricesByDay.get(day);
    if (price) {
      alignedData.push({ forecast, price });
    }
  }

  return alignedData;
}
