// TODO: Format this into a tool compatible with BaseTool for LLMS

interface PricesHistoryParams {
  interval?: string;
  market: string;
  fidelity?: number;
}

interface TimeSeriesPoint {
    timestamp: number; // UTC timestamp
    price: number; // Should be a number between 0 and 1
}

interface PricesHistoryResponse {
  data: TimeSeriesPoint[];
  success: boolean;
}

async function fetchPolymarketPricesHistory(
  params: PricesHistoryParams
): Promise<PricesHistoryResponse> {
  const { interval = 'all', market, fidelity = 720 } = params;
  
  const url = new URL('https://clob.polymarket.com/prices-history');
  url.searchParams.append('interval', interval);
  url.searchParams.append('market', market);
  url.searchParams.append('fidelity', fidelity.toString());

  const headers: HeadersInit = {
    'accept': 'application/json, text/plain, */*',
  };

  try {
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    return {
      success: true,
      data: data.history.map((point: any) => ({
        timestamp: point.t,
        price: point.p
      }))
    };
  } catch (error) {
    console.error('Error fetching price history:', error);
    throw error;
  }
}

// Usage example
async function example() {
  try {
    const priceHistory = await fetchPolymarketPricesHistory({
      market: '104173557214744537570424345347209544585775842950109756851652855913015295701992', // Yes response to "US Recession in 2025?"
      interval: 'all',
      fidelity: 720 // In minutes
    });
    
    console.log('Price history data:', priceHistory);
    return priceHistory;
  } catch (error) {
    console.error('Failed to fetch price history:', error);
  }
}

if (require.main === module) {
  example().then((results) => {
    console.log(results);
  });
}


export { fetchPolymarketPricesHistory, type PricesHistoryParams, type PricesHistoryResponse };