
import { describe, it, expect, jest, beforeEach, afterEach } from '@jest/globals';
import PolymarketGenericSearchTool from '@server/tools/polymarket/GenericSearch';
import type {
  SearchParams,
  PolymarketSearchResponse,
  SearchEvent,
  SearchMarket
} from '@server/shared/types/PolymarketSearch.types';

// Mock the global fetch
global.fetch = jest.fn();

// Mock parseErrorMessage utility
jest.mock('@server/utils', () => ({
  parseErrorMessage: (error: any) => error.message || 'Unknown error'
}));

describe('PolymarketGenericSearchTool', () => {
  let tool: PolymarketGenericSearchTool;
  let mockConfig: any;

  beforeEach(() => {
    // Reset fetch mock
    (global.fetch as jest.Mock).mockReset();
    
    // Create mock config
    mockConfig = {
      get: jest.fn((key: string) => {
        if (key === 'polymarket_baseUrl') {
          return 'https://polymarket.com/api';
        }
        return undefined;
      })
    };

    // Create new tool instance
    tool = new PolymarketGenericSearchTool(mockConfig);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with correct properties', () => {
      expect(tool.name).toBe('PolymarketGenericSearchTool');
      expect(tool.description).toBe('Search for a Polymarket event using a query string. Returns top 6 events matching the query. Supports filtering by event status (active, resolved).');
      expect(tool.baseUrl).toBe('https://polymarket.com/api');
    });

    it('should use default baseUrl when config does not provide one', () => {
      const emptyConfig = {
        get: jest.fn(() => undefined)
      };
      const toolWithDefaultUrl = new PolymarketGenericSearchTool(emptyConfig);
      expect(toolWithDefaultUrl.baseUrl).toBe('https://polymarket.com/api');
    });
  });

  describe('getParameterSchema', () => {
    it('should return correct parameter schema', () => {
      const schema = tool.getParameterSchema();
      
      expect(schema).toEqual({
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description: 'Search query for finding events',
            required: true
          },
          eventsStatus: {
            type: 'string',
            description: 'Filter by event status',
            enum: ['active', 'resolved'],
            default: 'active'
          },
        },
        required: ['query']
      });
    });
  });

  describe('execute', () => {
    const mockMarket: SearchMarket = {
      slug: 'test-market',
      question: 'Will this test pass?',
      groupItemTitle: '',
      outcomes: ['Yes', 'No'],
      outcomePrices: ['0.8', '0.2'],
      lastTradePrice: 0.8,
      bestAsk: 0.81,
      bestBid: 0.79,
      spread: 0.02,
      closed: false,
      archived: false
    };

    const mockEvent: SearchEvent = {
      id: '1',
      image: 'https://example.com/image.jpg',
      title: 'Test Event',
      slug: 'test-event',
      negRisk: false,
      active: true,
      closed: false,
      archived: false,
      startDate: '2024-01-01T00:00:00Z',
      endDate: '2024-12-31T23:59:59Z',
      markets: [mockMarket],
      ended: false
    };

    const mockResponse: PolymarketSearchResponse = {
      events: [mockEvent],
      hasMore: false
    };

    it('should successfully search with query only', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const params: SearchParams = { query: 'bitcoin' };
      const result = await tool.execute(params);

      expect(global.fetch).toHaveBeenCalledWith(
        'https://polymarket.com/api/events/global?q=bitcoin&events_status=active',
        {
          method: 'GET',
          headers: {
            'Accept': 'application/json, text/plain, */*',
            'Accept-Language': 'en-US,en;q=0.9',
          }
        }
      );

      expect(result).toEqual(mockResponse);
    });

    it('should search with custom eventsStatus', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const params: SearchParams = { query: 'election', eventsStatus: 'resolved' };
      const result = await tool.execute(params);

      expect(global.fetch).toHaveBeenCalledWith(
        'https://polymarket.com/api/events/global?q=election&events_status=resolved',
        expect.any(Object)
      );

      expect(result).toEqual(mockResponse);
    });

    it('should throw error when query is missing', async () => {
      const params = {} as SearchParams;
      
      await expect(tool.execute(params)).rejects.toThrow('Query parameter is required');
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it('should handle API error responses', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 404
      });

      const params: SearchParams = { query: 'test' };
      const result = await tool.execute(params);

      expect(result).toEqual({
        error: 'API request failed with status 404 -- file: PolymarketSearchTool.execute',
        query: 'test'
      });
    });

    it('should handle network errors', async () => {
      (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      const params: SearchParams = { query: 'test' };
      const result = await tool.execute(params);

      expect(result).toEqual({
        error: 'Network error -- file: PolymarketSearchTool.execute',
        query: 'test'
      });
    });

    it('should handle empty response', async () => {
      const emptyResponse: PolymarketSearchResponse = {
        events: [],
        hasMore: false
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => emptyResponse
      });

      const params: SearchParams = { query: 'nonexistent' };
      const result = await tool.execute(params);

      expect(result).toEqual(emptyResponse);
    });

    it('should handle response without events property', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ hasMore: false })
      });

      const params: SearchParams = { query: 'test' };
      const result = await tool.execute(params);

      expect(result).toEqual({
        events: [],
        hasMore: false
      });
    });

    it('should handle response without hasMore property', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ events: [mockEvent] })
      });

      const params: SearchParams = { query: 'test' };
      const result = await tool.execute(params);

      expect(result).toEqual({
        events: [mockEvent],
        hasMore: false
      });
    });

    it('should properly encode query parameters', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const params: SearchParams = { query: 'test query with spaces & special chars' };
      await tool.execute(params);

      const calledUrl = (global.fetch as jest.Mock).mock.calls[0][0];
      const parsedUrl = new URL(calledUrl as string | URL);
      expect(parsedUrl.searchParams.get('q')).toBe('test query with spaces & special chars');

    });
  });

  describe('metadata methods', () => {
    it('should return correct metadata', () => {
      const metadata = tool.getMetadata();
      
      expect(metadata).toEqual({
        name: 'PolymarketGenericSearchTool',
        description: 'Search for a Polymarket event using a query string. Returns top 6 events matching the query. Supports filtering by event status (active, resolved).',
        parameters: tool.getParameterSchema()
      });
    });
  });
});

// Integration tests - these make real API calls
// Run with: INTEGRATION_TESTS=true npm test
describe('PolymarketGenericSearchTool - Integration Tests', () => {
  let tool: PolymarketGenericSearchTool;

  beforeEach(() => {
    // Use real fetch for integration tests
    global.fetch = jest.requireActual('node-fetch');

    tool = new PolymarketGenericSearchTool();
  });

  // Skip this test in CI/CD or when running unit tests only
  // Run with: INTEGRATION_TESTS=true npm test
  const itif = process.env.INTEGRATION_TESTS === 'true' ? it : it.skip;

  itif('should successfully search for real events on Polymarket', async () => {
    // Search for a common topic that should always have results
    const params: SearchParams = { 
      query: 'election',
      eventsStatus: 'active' 
    };

    const result = await tool.execute(params);

    // Validate the response structure
    expect(result).not.toHaveProperty('error');
    expect(result).toHaveProperty('events');
    expect(result).toHaveProperty('hasMore');
    
    const response = result as PolymarketSearchResponse;
    
    // Should have at least some events
    expect(Array.isArray(response.events)).toBe(true);
    
    // If there are events, validate their structure
    if (response.events.length > 0) {
      const firstEvent = response.events[0];
      
      // Check required event properties
      expect(firstEvent).toHaveProperty('id');
      expect(firstEvent).toHaveProperty('title');
      expect(firstEvent).toHaveProperty('slug');
      expect(firstEvent).toHaveProperty('markets');
      expect(firstEvent).toHaveProperty('active');
      expect(firstEvent).toHaveProperty('closed');
      expect(firstEvent).toHaveProperty('startDate');
      expect(firstEvent).toHaveProperty('endDate');
      
      // Validate markets structure if present
      if (firstEvent.markets && firstEvent.markets.length > 0) {
        const firstMarket = firstEvent.markets[0];
        
        expect(firstMarket).toHaveProperty('slug');
        expect(firstMarket).toHaveProperty('question');
        expect(firstMarket).toHaveProperty('outcomes');
        expect(firstMarket).toHaveProperty('outcomePrices');
        expect(Array.isArray(firstMarket.outcomes)).toBe(true);
        expect(Array.isArray(firstMarket.outcomePrices)).toBe(true);
        
        // Outcomes and prices should have the same length
        expect(firstMarket.outcomes.length).toBe(firstMarket.outcomePrices.length);
      }
    }
    
    // Log some info for debugging
    console.log(`Found ${response.events.length} events for query "election"`);
    if (response.events.length > 0) {
      console.log(`First event: ${response.events[0].title}`);
    }
  }, 30000); // 30 second timeout for real API call

  itif('should handle searching for non-existent topics', async () => {
    // Search for something unlikely to have results
    const params: SearchParams = { 
      query: 'xyzabc123nonexistent999',
      eventsStatus: 'active' 
    };

    const result = await tool.execute(params);

    expect(result).not.toHaveProperty('error');
    expect(result).toHaveProperty('events');
    expect(result).toHaveProperty('hasMore');
    
    const response = result as PolymarketSearchResponse;
    expect(Array.isArray(response.events)).toBe(true);
    expect(response.events.length).toBe(0);
    expect(response.hasMore).toBe(false);
  }, 30000);

  itif('should successfully search resolved events', async () => {
    const params: SearchParams = { 
      query: '2024',
      eventsStatus: 'resolved' 
    };

    const result = await tool.execute(params);

    console.log('Search results for resolved events:', result);
    expect(result).not.toHaveProperty('error');
    const response = result as PolymarketSearchResponse;
    
    // If there are closed events, they should all have closed=true
    if (response.events.length > 0) {
      const allClosed = response.events.every(event => event.closed === true);
      expect(allClosed).toBe(true);
    }
  }, 30000);
});