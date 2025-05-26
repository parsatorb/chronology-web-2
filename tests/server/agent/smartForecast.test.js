/**
 * Unit tests for the SmartForecastAgent
 */
const SmartForecastAgent = require('../../../server/agent/smartForecast');

// Mock the dependencies
jest.mock('../../../server/llm', () => ({
  createLLMProvider: jest.fn().mockResolvedValue({
    generateCompletion: jest.fn().mockResolvedValue('Test forecast')
  })
}));

describe('SmartForecastAgent', () => {
  let smartForecastAgent;
  let mockTools;

  beforeEach(() => {
    // Create mock tools
    mockTools = {
      news_ranker: {
        execute: jest.fn().mockResolvedValue({
          articles: [
            { title: 'Article 1', content: 'Content 1', relevance_score: 8 },
            { title: 'Article 2', content: 'Content 2', relevance_score: 5 }
          ]
        })
      },
      news_search: {
        execute: jest.fn().mockResolvedValue({
          articles: [
            { title: 'Article 1', content: 'Content 1' },
            { title: 'Article 2', content: 'Content 2' }
          ]
        })
      }
    };

    // Create a mock LLM provider
    const mockLLMProvider = {
      generateCompletion: jest.fn().mockImplementation((systemPrompt, userPrompt) => {
        if (userPrompt.includes('Convert the following forecasting question into an effective search query')) {
          return Promise.resolve('{"query": "generated search query", "start_date": "2025-01-01", "end_date": "2025-01-31"}');
        } else {
          return Promise.resolve('Test forecast');
        }
      })
    };

    // Create a new instance of SmartForecastAgent before each test
    smartForecastAgent = new SmartForecastAgent({}, mockLLMProvider, mockTools);
    smartForecastAgent.addMemory = jest.fn();
    smartForecastAgent.formatPrompt = jest.fn().mockReturnValue({
      systemPrompt: 'System prompt',
      userPrompt: 'User prompt'
    });
    smartForecastAgent.executeTool = jest.fn().mockImplementation((toolName, params) => {
      if (toolName === 'news_ranker') {
        return mockTools.news_ranker.execute(params);
      } else if (toolName === 'news_search') {
        return mockTools.news_search.execute(params);
      }
      return Promise.resolve({});
    });
  });

  describe('constructor', () => {
    it('should initialize with the correct properties', () => {
      expect(smartForecastAgent.name).toBe('smart_forecast');
      expect(smartForecastAgent.description).toBe('Advanced agent for making forecasts with LLM-generated search queries and ranked results');
      expect(smartForecastAgent.queryLLMProvider).toBeNull();
    });
  });

  describe('initialize', () => {
    it('should set queryLLMProvider to llmProvider if not already set', async () => {
      await smartForecastAgent.initialize();
      expect(smartForecastAgent.queryLLMProvider).toBe(smartForecastAgent.llmProvider);
    });

    it('should not change queryLLMProvider if already set', async () => {
      const mockQueryLLMProvider = { generateCompletion: jest.fn() };
      smartForecastAgent.queryLLMProvider = mockQueryLLMProvider;
      await smartForecastAgent.initialize();
      expect(smartForecastAgent.queryLLMProvider).toBe(mockQueryLLMProvider);
    });
  });
  describe('getDefaultDateRange', () => {
    // Use 'beforeEach' and 'afterEach' to manage timers for each test
    beforeEach(() => {
      // Enable fake timers
      jest.useFakeTimers();
    });

    afterEach(() => {
      // Restore real timers
      jest.useRealTimers();
    });

    it('should calculate date range based on current date when no options provided', () => {
      // Set the "current" date for the fake timers
      // NOTE: Pass the date directly to setSystemTime.
      // Ensure the date is created *before* fake timers might affect it,
      // or use a reliable string/timestamp.
      const mockNow = new Date(2025, 4, 15); // May 15, 2025
      jest.setSystemTime(mockNow);
      const { startDate, endDate } = smartForecastAgent.getDefaultDateRange();

      // One month ago from 2025-05-15 is 2025-04-15
      expect(startDate).toBe('2025-04-15');
      expect(endDate).toBe('2025-05-15');
    });

    it('should calculate date range based on custom today date', () => {
      const { startDate, endDate } = smartForecastAgent.getDefaultDateRange({ today: '2025-12-31' });

      // One month ago from 2025-12-31 is 2025-11-30 (November only has 30 days)
      expect(startDate).toBe('2025-12-01');
      expect(endDate).toBe('2025-12-31');
    });
  });

  describe('generateSearchQuery', () => {
    it('should generate a search query using the LLM provider', async () => {
      const result = await smartForecastAgent.generateSearchQuery('Will SpaceX launch a rocket this month?');
      expect(result.query).toBe('generated search query');
      expect(result.startDate).toBe('2025-01-01');
      expect(result.endDate).toBe('2025-01-31');
      expect(smartForecastAgent.llmProvider.generateCompletion).toHaveBeenCalled();
    });

    it('should fall back to the original question if LLM generation fails', async () => {
      smartForecastAgent.llmProvider.generateCompletion.mockRejectedValueOnce(new Error('LLM error'));
      const result = await smartForecastAgent.generateSearchQuery('Will SpaceX launch a rocket this month?');
      expect(result.query).toBe('Will SpaceX launch a rocket this month?');
      expect(result.startDate).toBeDefined();
      expect(result.endDate).toBeDefined();
    });
  });

  describe('process', () => {
    it('should process a query without news search', async () => {
      const result = await smartForecastAgent.process('Will it rain tomorrow?', { useNews: false });
      expect(result.forecast).toBe('Test forecast');
      expect(result.articles).toBeNull();
      expect(result.question).toBe('Will it rain tomorrow?');
      expect(result.query).toBe('Will it rain tomorrow?');
      expect(smartForecastAgent.addMemory).toHaveBeenCalled();
    });

    it('should process a query with news search using news_ranker', async () => {
      // Mock generateSearchQuery to return fixed query and dates for testing
      smartForecastAgent.generateSearchQuery = jest.fn().mockResolvedValue({
        query: 'generated search query',
        startDate: '2025-01-01',
        endDate: '2025-01-31'
      });

      const result = await smartForecastAgent.process('Will SpaceX launch a rocket this month?', {
        useNews: true,
        today: '2025-01-31' // Set custom today date
      });

      expect(result.forecast).toBe('Test forecast');
      expect(result.question).toBe('Will SpaceX launch a rocket this month?');
      expect(result.query).toBe('generated search query');
      expect(result.articles).toHaveLength(2);
      expect(smartForecastAgent.generateSearchQuery).toHaveBeenCalledWith(
        'Will SpaceX launch a rocket this month?',
        expect.objectContaining({ today: '2025-01-31' })
      );
      expect(smartForecastAgent.executeTool).toHaveBeenCalledWith('news_ranker', expect.objectContaining({
        query: 'generated search query',
        start_date: '2025-01-01',
        end_date: '2025-01-31'
      }));
      expect(smartForecastAgent.addMemory).toHaveBeenCalled();
    });

    it('should pass the removeDuplicates option to the news_ranker tool', async () => {
      // Mock generateSearchQuery to return fixed query and dates for testing
      smartForecastAgent.generateSearchQuery = jest.fn().mockResolvedValue({
        query: 'generated search query',
        startDate: '2025-01-01',
        endDate: '2025-01-31'
      });

      await smartForecastAgent.process('Will SpaceX launch a rocket this month?', {
        useNews: true,
        today: '2025-01-31',
        removeDuplicates: false
      });

      expect(smartForecastAgent.executeTool).toHaveBeenCalledWith('news_ranker', expect.objectContaining({
        remove_duplicates: false
      }));
    });

    it('should default removeDuplicates to true when not specified', async () => {
      // Mock generateSearchQuery to return fixed query and dates for testing
      smartForecastAgent.generateSearchQuery = jest.fn().mockResolvedValue({
        query: 'generated search query',
        startDate: '2025-01-01',
        endDate: '2025-01-31'
      });

      await smartForecastAgent.process('Will SpaceX launch a rocket this month?', {
        useNews: true,
        today: '2025-01-31'
        // removeDuplicates not specified
      });

      expect(smartForecastAgent.executeTool).toHaveBeenCalledWith('news_ranker', expect.objectContaining({
        remove_duplicates: true
      }));
    });

    it('should fall back to news_search if news_ranker is not available', async () => {
      // Remove the news_ranker tool
      delete mockTools.news_ranker;

      // Mock generateSearchQuery to return fixed query and dates for testing
      smartForecastAgent.generateSearchQuery = jest.fn().mockResolvedValue({
        query: 'generated search query',
        startDate: '2025-01-01',
        endDate: '2025-01-31'
      });

      const result = await smartForecastAgent.process('Will SpaceX launch a rocket this month?', {
        useNews: true,
        today: '2025-01-31'
      });

      expect(result.forecast).toBe('Test forecast');
      expect(result.question).toBe('Will SpaceX launch a rocket this month?');
      expect(result.query).toBe('generated search query');
      expect(result.articles).toHaveLength(2);
      expect(smartForecastAgent.executeTool).toHaveBeenCalledWith('news_search', expect.objectContaining({
        query: 'generated search query',
        start_date: '2025-01-01',
        end_date: '2025-01-31'
      }));
    });

    it('should handle errors in the news search process', async () => {
      smartForecastAgent.executeTool.mockRejectedValueOnce(new Error('Search error'));

      // Mock generateSearchQuery to return fixed query and dates for testing
      smartForecastAgent.generateSearchQuery = jest.fn().mockResolvedValue({
        query: 'generated search query',
        startDate: '2025-01-01',
        endDate: '2025-01-31'
      });

      const result = await smartForecastAgent.process('Will SpaceX launch a rocket this month?', {
        useNews: true,
        today: '2025-01-31'
      });

      expect(result.forecast).toBe('Test forecast');
      expect(result.articles).toBeNull();
    });
  });
});
