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
          return Promise.resolve('generated search query');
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

  describe('generateSearchQuery', () => {
    it('should generate a search query using the LLM provider', async () => {
      const query = await smartForecastAgent.generateSearchQuery('Will SpaceX launch a rocket this month?');
      expect(query).toBe('generated search query');
      expect(smartForecastAgent.llmProvider.generateCompletion).toHaveBeenCalled();
    });

    it('should fall back to the original question if LLM generation fails', async () => {
      smartForecastAgent.llmProvider.generateCompletion.mockRejectedValueOnce(new Error('LLM error'));
      const query = await smartForecastAgent.generateSearchQuery('Will SpaceX launch a rocket this month?');
      expect(query).toBe('Will SpaceX launch a rocket this month?');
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
      const result = await smartForecastAgent.process('Will SpaceX launch a rocket this month?', {
        useNews: true,
        startDate: '2025-01-01',
        endDate: '2025-12-31'
      });

      expect(result.forecast).toBe('Test forecast');
      expect(result.question).toBe('Will SpaceX launch a rocket this month?');
      expect(result.query).toBe('generated search query');
      expect(result.articles).toHaveLength(2);
      expect(smartForecastAgent.executeTool).toHaveBeenCalledWith('news_ranker', expect.objectContaining({
        question: 'Will SpaceX launch a rocket this month?',
        query: 'generated search query',
        start_date: '2025-01-01',
        end_date: '2025-12-31'
      }));
      expect(smartForecastAgent.addMemory).toHaveBeenCalled();
    });

    it('should pass the removeDuplicates option to the news_ranker tool', async () => {
      await smartForecastAgent.process('Will SpaceX launch a rocket this month?', {
        useNews: true,
        startDate: '2025-01-01',
        endDate: '2025-12-31',
        removeDuplicates: false
      });

      expect(smartForecastAgent.executeTool).toHaveBeenCalledWith('news_ranker', expect.objectContaining({
        remove_duplicates: false
      }));
    });

    it('should default removeDuplicates to true when not specified', async () => {
      await smartForecastAgent.process('Will SpaceX launch a rocket this month?', {
        useNews: true,
        startDate: '2025-01-01',
        endDate: '2025-12-31'
        // removeDuplicates not specified
      });

      expect(smartForecastAgent.executeTool).toHaveBeenCalledWith('news_ranker', expect.objectContaining({
        remove_duplicates: true
      }));
    });

    it('should fall back to news_search if news_ranker is not available', async () => {
      // Remove the news_ranker tool
      delete mockTools.news_ranker;

      const result = await smartForecastAgent.process('Will SpaceX launch a rocket this month?', {
        useNews: true,
        startDate: '2025-01-01',
        endDate: '2025-12-31'
      });

      expect(result.forecast).toBe('Test forecast');
      expect(result.question).toBe('Will SpaceX launch a rocket this month?');
      expect(result.query).toBe('generated search query');
      expect(result.articles).toHaveLength(2);
      expect(smartForecastAgent.executeTool).toHaveBeenCalledWith('news_search', expect.objectContaining({
        query: 'generated search query',
        start_date: '2025-01-01',
        end_date: '2025-12-31'
      }));
    });

    it('should handle errors in the news search process', async () => {
      smartForecastAgent.executeTool.mockRejectedValueOnce(new Error('Search error'));

      const result = await smartForecastAgent.process('Will SpaceX launch a rocket this month?', {
        useNews: true,
        startDate: '2025-01-01',
        endDate: '2025-12-31'
      });

      expect(result.forecast).toBe('Test forecast');
      expect(result.articles).toBeNull();
    });
  });
});
