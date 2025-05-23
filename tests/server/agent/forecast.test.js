/**
 * Unit tests for the ForecastAgent
 */
const ForecastAgent = require('../../../server/agent/forecast');

// Mock the dependencies
jest.mock('../../../server/llm', () => ({
  createLLMProvider: jest.fn().mockResolvedValue({
    generateCompletion: jest.fn().mockResolvedValue('Test forecast')
  })
}));

describe('ForecastAgent', () => {
  let forecastAgent;
  let mockTools;
  let mockLLMProvider;

  beforeEach(() => {
    // Create mock tools
    mockTools = {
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
    mockLLMProvider = {
      generateCompletion: jest.fn().mockResolvedValue('Test forecast')
    };

    // Create a new instance of ForecastAgent before each test
    forecastAgent = new ForecastAgent({}, mockLLMProvider, mockTools);
    forecastAgent.addMemory = jest.fn();
    forecastAgent.formatPrompt = jest.fn().mockReturnValue({
      systemPrompt: 'System prompt',
      userPrompt: 'User prompt'
    });
    forecastAgent.executeTool = jest.fn().mockImplementation((toolName, params) => {
      if (toolName === 'news_search') {
        return mockTools.news_search.execute(params);
      }
      return Promise.resolve({});
    });
  });

  describe('constructor', () => {
    it('should initialize with the correct properties', () => {
      expect(forecastAgent.name).toBe('forecast');
      expect(forecastAgent.description).toBe('Agent for making forecasts based on user queries');
    });
  });

  describe('process', () => {
    it('should process a question without news search', async () => {
      const result = await forecastAgent.process('Will it rain tomorrow?', { useNews: false });

      expect(result.forecast).toBe('Test forecast');
      expect(result.articles).toBeNull();
      expect(result.question).toBe('Will it rain tomorrow?');
      expect(forecastAgent.llmProvider.generateCompletion).toHaveBeenCalled();
      expect(forecastAgent.addMemory).toHaveBeenCalled();
    });

    it('should process a question with news search', async () => {
      const result = await forecastAgent.process('Will it rain tomorrow?', {
        useNews: true,
        startDate: '2025-01-01',
        endDate: '2025-12-31'
      });

      expect(result.forecast).toBe('Test forecast');
      expect(result.articles).toHaveLength(2);
      expect(result.question).toBe('Will it rain tomorrow?');
      expect(forecastAgent.executeTool).toHaveBeenCalledWith('news_search', expect.objectContaining({
        query: 'Will it rain tomorrow?',
        start_date: '2025-01-01',
        end_date: '2025-12-31'
      }));
      expect(forecastAgent.llmProvider.generateCompletion).toHaveBeenCalled();
      expect(forecastAgent.addMemory).toHaveBeenCalled();
    });

    it('should handle errors in the news search process', async () => {
      forecastAgent.executeTool.mockRejectedValueOnce(new Error('Search error'));

      const result = await forecastAgent.process('Will it rain tomorrow?', {
        useNews: true,
        startDate: '2025-01-01',
        endDate: '2025-12-31'
      });

      expect(result.forecast).toBe('Test forecast');
      expect(result.articles).toBeNull();
      expect(result.question).toBe('Will it rain tomorrow?');
      expect(forecastAgent.llmProvider.generateCompletion).toHaveBeenCalled();
      expect(forecastAgent.addMemory).toHaveBeenCalled();
    });

    it('should handle errors in the forecast generation process', async () => {
      forecastAgent.llmProvider.generateCompletion.mockRejectedValueOnce(new Error('LLM error'));

      await expect(forecastAgent.process('Will it rain tomorrow?')).rejects.toThrow('LLM error');
    });
  });
});
