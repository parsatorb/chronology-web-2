import PolymarketEventSearchTool from '@server/tools/polymarket/Events';
import { PolymarketEventSearchParams, PolymarketEvent } from '@server/shared/types/PolymarketEventSearch.types';

// Mock the global fetch
global.fetch = jest.fn();

describe('PolymarketEventSearchTool', () => {
  let tool: PolymarketEventSearchTool;
  
  beforeEach(() => {
    tool = new PolymarketEventSearchTool();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('execute', () => {
    const mockEvents: PolymarketEvent[] = [
      {
        id: "1",
        slug: 'test-event-1',
        title: 'Test Event 1',
        volume: 5000,
        liquidity: 10000,
        active: true,
        closed: false,
        archived: false,
        startDate: '2024-01-01T00:00:00Z',
        endDate: '2024-12-31T23:59:59Z',
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-02T00:00:00Z'
      } as PolymarketEvent
    ];

    it('should successfully fetch events without parameters', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvents,
      });

      const result = await tool.execute();

      expect(fetch).toHaveBeenCalledWith(
        'https://gamma-api.polymarket.com/events',
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          }
        }
      );

      expect(result).toEqual({
        success: true,
        data: mockEvents,
        total: 1,
        params: {}
      });
    });

    it('should build URL with single value parameters', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvents,
      });

      const params: PolymarketEventSearchParams = {
        limit: 10,
        offset: 5,
        order: 'volume',
        ascending: false,
        active: true,
        volume_min: 1000
      };

      await tool.execute(params);

      expect(fetch).toHaveBeenCalledWith(
        'https://gamma-api.polymarket.com/events?limit=10&offset=5&order=volume&ascending=false&active=true&volume_min=1000',
        expect.any(Object)
      );
    });

    it('should handle array parameters correctly', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvents,
      });

      const params: PolymarketEventSearchParams = {
        id: [1, 2, 3],
        slug: ['event-1', 'event-2'],
        tag: ['sports', 'politics']
      };

      await tool.execute(params);

      const calledUrl = (fetch as jest.Mock).mock.calls[0][0];
      expect(calledUrl).toContain('id=1&id=2&id=3');
      expect(calledUrl).toContain('slug=event-1&slug=event-2');
      expect(calledUrl).toContain('tag=sports&tag=politics');
    });

    it('should handle null and undefined values', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockEvents,
      });

      const params: PolymarketEventSearchParams = {
        limit: 10,
        offset: undefined,
        order: null as any,
        active: true
      };

      await tool.execute(params);

      const calledUrl = (fetch as jest.Mock).mock.calls[0][0];
      expect(calledUrl).toContain('limit=10');
      expect(calledUrl).toContain('active=true');
      expect(calledUrl).not.toContain('offset');
      expect(calledUrl).not.toContain('order');
    });

    it('should handle HTTP errors gracefully', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found'
      });

      const result = await tool.execute();

      expect(result).toEqual({
        success: false,
        error: 'HTTP error! status: 404 - Not Found -- at PolymarketEventSearchTool.execute',
        data: [],
        total: 0,
        params: {}
      });
    });

    it('should handle network errors gracefully', async () => {
      (global.fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      const result = await tool.execute();

      expect(result).toEqual({
        success: false,
        error: 'Network error -- at PolymarketEventSearchTool.execute',
        data: [],
        total: 0,
        params: {}
      });
    });

    it('should handle JSON parsing errors', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => { throw new Error('Invalid JSON'); }
      });

      const result = await tool.execute();

      expect(result).toEqual({
        success: false,
        error: 'Invalid JSON -- at PolymarketEventSearchTool.execute',
        data: [],
        total: 0,
        params: {}
      });
    });
  });

  describe('searchActiveEvents', () => {
    it('should search with default minimum volume', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

      await tool.searchActiveEvents();

      const calledUrl = (fetch as jest.Mock).mock.calls[0][0];
      expect(calledUrl).toContain('active=true');
      expect(calledUrl).toContain('volume_min=1000');
    });

    it('should search with custom minimum volume', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

      await tool.searchActiveEvents(5000);

      const calledUrl = (fetch as jest.Mock).mock.calls[0][0];
      expect(calledUrl).toContain('active=true');
      expect(calledUrl).toContain('volume_min=5000');
    });

    it('should merge additional parameters', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

      await tool.searchActiveEvents(2000, { limit: 20, order: 'liquidity' });

      const calledUrl = (fetch as jest.Mock).mock.calls[0][0];
      expect(calledUrl).toContain('active=true');
      expect(calledUrl).toContain('volume_min=2000');
      expect(calledUrl).toContain('limit=20');
      expect(calledUrl).toContain('order=liquidity');
    });
  });

  describe('searchByDateRange', () => {
    it('should search within date range', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

      const startDate = '2024-01-01T00:00:00Z';
      const endDate = '2024-12-31T23:59:59Z';

      await tool.searchByDateRange(startDate, endDate);

      const calledUrl = (fetch as jest.Mock).mock.calls[0][0];
      expect(calledUrl).toContain(`start_date_min=${encodeURIComponent(startDate)}`);
      expect(calledUrl).toContain(`start_date_max=${encodeURIComponent(endDate)}`);
    });

    it('should merge additional parameters with date range', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => [],
      });

      const startDate = '2024-01-01T00:00:00Z';
      const endDate = '2024-12-31T23:59:59Z';

      await tool.searchByDateRange(startDate, endDate, { 
        active: true, 
        limit: 50,
        tag: 'sports' 
      });

      const calledUrl = (fetch as jest.Mock).mock.calls[0][0];
      expect(calledUrl).toContain(`start_date_min=${encodeURIComponent(startDate)}`);
      expect(calledUrl).toContain(`start_date_max=${encodeURIComponent(endDate)}`);
      expect(calledUrl).toContain('active=true');
      expect(calledUrl).toContain('limit=50');
      expect(calledUrl).toContain('tag=sports');
    });
  });

  describe('getParameterSchema', () => {
    it('should return valid parameter schema', () => {
      const schema = tool.getParameterSchema();

      expect(schema).toHaveProperty('type', 'object');
      expect(schema).toHaveProperty('properties');
      expect(schema).toHaveProperty('additionalProperties', false);

      const properties = (schema as any).properties;
      
      // Check some key properties
      expect(properties.limit).toEqual({
        type: 'integer',
        description: 'Limit query results',
        minimum: 1,
        maximum: 1000
      });

      expect(properties.order).toEqual({
        type: 'string',
        description: 'Key to sort by',
        enum: ['volume', 'liquidity', 'startDate', 'endDate', 'createdAt', 'updatedAt']
      });

      expect(properties.id).toEqual({
        oneOf: [
          { type: 'integer' },
          { type: 'array', items: { type: 'integer' } }
        ],
        description: 'ID of a single event to query, can be used multiple times to fetch multiple events'
      });
    });
  });

    // Run with: INTEGRATION_TESTS=true npm test
    describe('Integration Tests - Real API Calls', () => {
        beforeAll(() => {
        // Remove fetch mock for real API calls
        (global.fetch as jest.Mock).mockRestore();
        global.fetch = jest.requireActual('node-fetch');
        jest.setTimeout(30000); // Increase timeout for real API calls
        });

        afterAll(() => {
        // Restore mock after integration tests
        global.fetch = jest.fn();
        jest.setTimeout(5000); // Reset to default timeout
        });

        const itif = process.env.INTEGRATION_TESTS === 'true' ? it : it.skip;

        itif('should fetch real events from Polymarket API', async () => {
        const result = await tool.execute({ limit: 5 });

        expect(result.success).toBe(true);
        expect(result.data).toBeDefined();
        expect(Array.isArray(result.data)).toBe(true);
        expect(result.data.length).toBeLessThanOrEqual(5);
        expect(result.total).toBe(result.data.length);

        // Validate event structure if we got events
        if (result.data.length > 0) {
            const event = result.data[0];
            expect(event).toHaveProperty('id');
            expect(event).toHaveProperty('slug');
            expect(event).toHaveProperty('title');
            expect(event).toHaveProperty('volume');
            expect(event).toHaveProperty('liquidity');
            expect(typeof event.id).toBe('string');
            expect(typeof event.slug).toBe('string');
            expect(typeof event.title).toBe('string');
            expect(typeof event.volume).toBe('number');
            expect(typeof event.liquidity).toBe('number');
        }
        });

        itif('should filter active events with minimum volume', async () => {
        const result = await tool.searchActiveEvents(10000, { limit: 10 });

        expect(result.success).toBe(true);
        
        result.data.forEach(event => {
            expect(event.active).toBe(true);
            expect(event.volume).toBeGreaterThanOrEqual(10000);
        });
        });

        itif('should handle pagination correctly', async () => {
        // Get first page
        const page1 = await tool.execute({ limit: 5, offset: 0 });
        expect(page1.success).toBe(true);

        // Get second page
        const page2 = await tool.execute({ limit: 5, offset: 5 });
        expect(page2.success).toBe(true);

        // If we have events on both pages, they should be different
        if (page1.data.length > 0 && page2.data.length > 0) {
            const page1Ids = page1.data.map(e => e.id);
            const page2Ids = page2.data.map(e => e.id);
            const overlap = page1Ids.filter(id => page2Ids.includes(id));
            expect(overlap.length).toBe(0);
        }
        });

        itif('should sort events by volume descending', async () => {
        const result = await tool.execute({ 
            order: 'volume', 
            ascending: false, 
            limit: 10 
        });

        expect(result.success).toBe(true);

        // Verify sorting
        for (let i = 1; i < result.data.length; i++) {
            expect(result.data[i-1].volume).toBeGreaterThanOrEqual(result.data[i].volume);
        }
        });

        itif('should filter by liquidity range', async () => {
        const result = await tool.execute({
            liquidity_min: 5000,
            liquidity_max: 100000,
            limit: 10
        });

        expect(result.success).toBe(true);

        result.data.forEach(event => {
            expect(event.liquidity).toBeGreaterThanOrEqual(5000);
            expect(event.liquidity).toBeLessThanOrEqual(100000);
        });
        });

        itif('should fetch specific event by ID', async () => {
        // First get any event to have a valid ID
        const anyEvent = await tool.execute({ limit: 1 });
        
        if (anyEvent.success && anyEvent.data.length > 0) {
            const eventId = anyEvent.data[0].id;
            
            // Fetch specific event
            const result = await tool.execute({ id: parseInt(eventId) });
            
            expect(result.success).toBe(true);
            expect(result.data.length).toBe(1);
            expect(result.data[0].id).toBe(eventId);
        }
        });

        itif('should handle multiple IDs in array', async () => {
        // Get a few events first
        const someEvents = await tool.execute({ limit: 3 });
        
        if (someEvents.success && someEvents.data.length >= 2) {
            const ids = someEvents.data.slice(0, 2).map(e => parseInt(e.id));
            
            const result = await tool.execute({ id: ids });
            
            expect(result.success).toBe(true);
            expect(result.data.length).toBe(ids.length);
            
            const returnedIds = result.data.map(e => e.id);
            ids.forEach(id => {
            expect(returnedIds).toContain(id);
            });
        }
        });

        itif('should return empty array for non-existent event ID', async () => {
        const result = await tool.execute({ id: 999999999 });
        
        expect(result.success).toBe(true);
        expect(result.data).toEqual([]);
        expect(result.total).toBe(0);
        });

        itif('should handle concurrent requests', async () => {
        const promises = [
            tool.execute({ limit: 3, order: 'volume' }),
            tool.execute({ limit: 3, order: 'liquidity' }),
            tool.execute({ limit: 3, active: true })
        ];

        const results = await Promise.all(promises);

        results.forEach(result => {
            expect(result.success).toBe(true);
            expect(result.data).toBeDefined();
            expect(Array.isArray(result.data)).toBe(true);
        });
        });

        itif('should complete requests within reasonable time', async () => {
        const startTime = Date.now();
        const result = await tool.execute({ limit: 20 });
        const duration = Date.now() - startTime;

        expect(result.success).toBe(true);
        expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
        });
    });
});


