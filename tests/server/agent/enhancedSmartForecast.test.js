/**
 * Enhanced Smart Forecast Agent Tests
 */
const { EnhancedSmartForecastAgent } = require('../../../server/agent/enhancedSmartForecast');

// Mock LLM Provider
class MockLLMProvider {
  constructor() {
    this.callCount = 0;
    this.responses = [];
  }

  setResponses(responses) {
    this.responses = responses;
    this.callCount = 0;
  }

  // eslint-disable-next-line no-unused-vars
  async generateCompletion(systemPrompt, userPrompt, options = {}) {
    const response = this.responses[this.callCount] || '{"Yes": 50, "No": 50}';
    this.callCount++;
    return response;
  }
}

// Mock News Tool
class MockNewsTool {
  constructor(articles = []) {
    this.articles = articles;
  }

  // eslint-disable-next-line no-unused-vars
  async execute(params) {
    return {
      articles: this.articles
    };
  }

  getMetadata() {
    return {
      name: 'mock_news',
      description: 'Mock news tool'
    };
  }
}

// Mock News Ranker Tool
class MockNewsRankerTool extends MockNewsTool {
  getMetadata() {
    return {
      name: 'mock_news_ranker',
      description: 'Mock news ranker tool'
    };
  }
}

// Mock Wikipedia Tool
class MockWikipediaTool {
  constructor(results = []) {
    this.results = results;
  }

  async execute(params) {
    return {
      results: this.results
    };
  }

  getMetadata() {
    return {
      name: 'wikipedia',
      description: 'Mock Wikipedia tool'
    };
  }
}

describe('EnhancedSmartForecastAgent', () => {
  let agent;
  let mockLLM;
  let mockNewsTool;
  let mockNewsRankerTool;
  let mockWikipediaTool;

  beforeEach(() => {
    mockLLM = new MockLLMProvider();
    mockNewsTool = new MockNewsTool([
      {
        title: 'Test Article 1',
        date: '2024-01-01',
        content: 'This is the full content of test article 1.',
        relevance_score: 8
      },
      {
        title: 'Test Article 2',
        date: '2024-01-02',
        content: 'This is the full content of test article 2.',
        relevance_score: 6
      }
    ]);

    mockNewsRankerTool = new MockNewsRankerTool([
      {
        title: 'Ranked Article 1',
        date: '2024-01-01',
        content: 'This is the full content of ranked article 1.',
        relevance_score: 9
      },
      {
        title: 'Ranked Article 2',
        date: '2024-01-02',
        content: 'This is the full content of ranked article 2.',
        relevance_score: 7
      }
    ]);

    mockWikipediaTool = new MockWikipediaTool([
      {
        title: 'Wikipedia Article 1',
        extract: 'This is the content of Wikipedia article 1.',
        url: 'https://en.wikipedia.org/wiki/Article1'
      },
      {
        title: 'Wikipedia Article 2',
        extract: 'This is the content of Wikipedia article 2.',
        url: 'https://en.wikipedia.org/wiki/Article2'
      }
    ]);

    const tools = {
      news_search: mockNewsTool
    };

    agent = new EnhancedSmartForecastAgent({}, mockLLM, tools);
  });

  test('should initialize with correct properties', () => {
    expect(agent.name).toBe('enhanced_smart_forecast');
    expect(agent.maxRounds).toBe(5);
    expect(agent.currentRound).toBe(0);
    // These properties are now in the parent class
    expect(agent.articleDatabase).toBeInstanceOf(Map);
    expect(agent.nextArticleId).toBe(1);
  });

  test('should initialize with custom maxRounds from config', () => {
    const customAgent = new EnhancedSmartForecastAgent({ maxRounds: 10 }, mockLLM, {});
    expect(customAgent.maxRounds).toBe(10);
  });

  // generateShortArticleId and getArticlesByShortIds tests removed as these methods are now in the parent class

  // formatArticleDate tests removed as this method is now in the parent class

  describe('formatArticlesWithShortIds', () => {
    test('should format articles with short IDs', () => {
      const articles = [
        { title: 'Article 1', date: '2024-01-01', relevance_score: 8 },
        { title: 'Article 2', date: '2024-01-02', relevance_score: 6 }
      ];

      const formatted = agent.formatArticlesWithShortIds(articles);

      expect(formatted).toContain('Article 1');
      expect(formatted).toContain('Article 2');
      expect(formatted).toContain('Relevance: 8/10');
      expect(formatted).toContain('Relevance: 6/10');
      expect(formatted).toContain('[A1]');
      expect(formatted).toContain('[A2]');
    });

    test('should handle empty articles list', () => {
      const formatted = agent.formatArticlesWithShortIds([]);
      expect(formatted).toBe('No articles available.');
    });

    test('should format articles with existing shortIds', () => {
      const articles = [
        { title: 'Article 1', date: '2024-01-01', relevance_score: 8, shortId: 'X1' },
        { title: 'Article 2', date: '2024-01-02', relevance_score: 6, shortId: 'X2' }
      ];

      const formatted = agent.formatArticlesWithShortIds(articles);

      expect(formatted).toContain('[X1]');
      expect(formatted).toContain('[X2]');
    });
  });

  // formatArticlesWithFullText and formatArticlesWithTitlesOnly tests removed as these methods are now in the parent class

  test('should format articles for LLM display', () => {
    const articles = [
      { title: 'Article 1', date: '2024-01-01', relevance_score: 8 },
      { title: 'Article 2', date: '2024-01-02', relevance_score: 6 }
    ];

    const formatted = agent.formatArticlesForLLM(articles);

    expect(formatted).toContain('Article 1');
    expect(formatted).toContain('Article 2');
    expect(formatted).toContain('Relevance: 8/10');
    expect(formatted).toContain('Relevance: 6/10');
    expect(formatted).toContain('[A1]');
    expect(formatted).toContain('[A2]');
  });

  test('should handle empty articles list', () => {
    const formatted = agent.formatArticlesForLLM([]);
    expect(formatted).toBe('No articles available.');
  });

  test('should format articles with existing shortIds', () => {
    const articles = [
      { title: 'Article 1', date: '2024-01-01', relevance_score: 8, shortId: 'X1' },
      { title: 'Article 2', date: '2024-01-02', relevance_score: 6, shortId: 'X2' }
    ];

    const formatted = agent.formatArticlesForLLM(articles);

    expect(formatted).toContain('[X1]');
    expect(formatted).toContain('[X2]');
  });

  describe('formatPrompt', () => {
    test('should format prompt with no articles', () => {
      const { systemPrompt, userPrompt } = agent.formatPrompt('Will it rain tomorrow?');

      expect(systemPrompt).toContain('You are an expert forecasting agent');
      expect(systemPrompt).toContain('TODAY\'S DATE AND TIME IS:');
      expect(systemPrompt).toContain('When setting date ranges for QUERY_NEWS');
      expect(systemPrompt).toContain('ALWAYS set both start_date and end_date parameters yourself');
      expect(userPrompt).toContain('Question: Will it rain tomorrow?');
      expect(userPrompt).not.toContain('news article');
    });

    test('should format prompt with title-only articles', () => {
      const articles = [
        { title: 'Weather Report 1', date: '2024-01-01' },
        { title: 'Weather Report 2', date: '2024-01-02' }
      ];

      const { systemPrompt, userPrompt } = agent.formatPrompt('Will it rain tomorrow?', articles);

      expect(systemPrompt).toContain('You are an expert forecasting agent');
      expect(systemPrompt).toContain('TODAY\'S DATE AND TIME IS:');
      expect(userPrompt).toContain('Currently Available Articles:');
      expect(userPrompt).toContain('Weather Report 1');
      expect(userPrompt).toContain('Weather Report 2');
    });

    test('should include current date in system prompt', () => {
      const { systemPrompt } = agent.formatPrompt('Will it rain tomorrow?');

      // Get current date for comparison
      const currentDate = new Date();
      const formattedCurrentDate = agent.formatDateYYYYMMDD(currentDate);
      expect(systemPrompt).toContain(`TODAY'S DATE AND TIME IS: ${formattedCurrentDate}`);
      expect(systemPrompt).toContain(`The end_date must not be after today's date (${formattedCurrentDate})`);
    });

    test('should format prompt with expanded articles containing full text', () => {
      const articles = [
        {
          title: 'Weather Report 1',
          date: '2024-01-01',
          expanded: true,
          content: 'Detailed weather forecast showing rain tomorrow.',
          shortId: 'A1'
        },
        {
          title: 'Weather Report 2',
          date: '2024-01-02',
          expanded: true,
          content: 'Another detailed report predicting precipitation.',
          shortId: 'A2'
        }
      ];

      const { systemPrompt, userPrompt } = agent.formatPrompt('Will it rain tomorrow?', articles);

      expect(systemPrompt).toContain('You are an expert forecasting agent');
      expect(userPrompt).toContain('Already Expanded Articles:');
      expect(userPrompt).toContain('Detailed weather forecast showing rain tomorrow');
      expect(userPrompt).toContain('Another detailed report predicting precipitation');
    });

    test('should format prompt with decision history', () => {
      const articles = [
        { title: 'Weather Report 1', date: '2024-01-01', shortId: 'A1' }
      ];

      const decisionHistory = [
        {
          round: 1,
          action: 'QUERY_NEWS',
          reasoning: 'Need to search for weather information',
          parameters: { query: 'weather forecast' }
        }
      ];

      const { userPrompt } = agent.formatPrompt('Will it rain tomorrow?', articles, {
        round: 2,
        decisionHistory
      });

      expect(userPrompt).toContain('Previous Actions:');
      expect(userPrompt).toContain('Round 1: QUERY_NEWS (query: "weather forecast") - Need to search for weather information');
      expect(userPrompt).toContain('Current Round: 2/5');
    });
  });

  describe('chooseNextAction', () => {
    test('should choose QUERY_NEWS when no articles are available', async () => {
      mockLLM.setResponses([JSON.stringify({
        action: 'QUERY_NEWS',
        reasoning: 'Need to search for relevant articles',
        parameters: { query: 'weather forecast rain tomorrow' }
      })]);

      const action = await agent.chooseNextAction('Will it rain tomorrow?', [], 1);

      expect(action.action).toBe('QUERY_NEWS');
      expect(action.parameters.query).toBe('weather forecast rain tomorrow');
    });

    test('should choose EXPAND_ARTICLES when articles are available', async () => {
      const articles = [
        { title: 'Article 1', date: '2024-01-01', shortId: 'A1' },
        { title: 'Article 2', date: '2024-01-02', shortId: 'A2' }
      ];

      mockLLM.setResponses([JSON.stringify({
        action: 'EXPAND_ARTICLES',
        reasoning: 'Need more details from these articles',
        parameters: { article_ids: ['A1', 'A2'] }
      })]);

      const action = await agent.chooseNextAction('Will it rain tomorrow?', articles, 2);

      expect(action.action).toBe('EXPAND_ARTICLES');
      expect(action.parameters.article_ids).toEqual(['A1', 'A2']);
    });

    test('should choose MAKE_FORECAST with forecast parameters', async () => {
      const articles = [
        { title: 'Article 1', date: '2024-01-01', shortId: 'A1', expanded: true, content: 'Content 1' },
        { title: 'Article 2', date: '2024-01-02', shortId: 'A2', expanded: true, content: 'Content 2' }
      ];

      mockLLM.setResponses([JSON.stringify({
        action: 'MAKE_FORECAST',
        reasoning: 'Based on the articles, it seems likely to rain tomorrow',
        parameters: { Yes: 0.7, No: 0.3 }
      })]);

      const action = await agent.chooseNextAction('Will it rain tomorrow?', articles, 3);

      expect(action.action).toBe('MAKE_FORECAST');
      expect(action.reasoning).toBe('Based on the articles, it seems likely to rain tomorrow');
      expect(action.parameters).toEqual({ Yes: 0.7, No: 0.3 });
    });

    test('should force MAKE_FORECAST on final round', async () => {
      mockLLM.setResponses([JSON.stringify({
        action: 'QUERY_NEWS',  // This should be overridden
        reasoning: 'Need more articles',
        parameters: { query: 'more weather data' }
      })]);

      const action = await agent.chooseNextAction('Will it rain tomorrow?', [], 5);

      expect(action.action).toBe('MAKE_FORECAST');
    });

    test('should handle invalid JSON response', async () => {
      mockLLM.setResponses(['Not a valid JSON response']);

      const action = await agent.chooseNextAction('Will it rain tomorrow?', [], 1);

      // Should fall back to default action
      expect(action.action).toBe('QUERY_NEWS');
      expect(action.reasoning).toContain('No articles available');
    });

    test('should handle invalid action type', async () => {
      mockLLM.setResponses([JSON.stringify({
        action: 'INVALID_ACTION',
        reasoning: 'This action doesn\'t exist',
        parameters: {}
      })]);

      // Mock console.error to avoid cluttering test output
      const originalConsoleError = console.error;
      console.error = jest.fn();

      const action = await agent.chooseNextAction('Will it rain tomorrow?', [], 1);

      // Should fall back to default action
      expect(action.action).toBe('QUERY_NEWS');

      // Restore console.error
      console.error = originalConsoleError;
    });
  });

  describe('executeQueryWikipedia', () => {
    test('should execute Wikipedia search when tool is available', async () => {
      // Add Wikipedia tool
      agent.tools.wikipedia = mockWikipediaTool;

      // Mock executeTool method
      agent.executeTool = jest.fn().mockResolvedValue({
        results: mockWikipediaTool.results
      });

      const articles = await agent.executeQueryWikipedia(
        { query: 'test topic', limit: 2 },
        { today: '2024-01-31' }
      );

      expect(agent.executeTool).toHaveBeenCalledWith('wikipedia', {
        query: 'test topic',
        limit: 2
      });

      expect(articles).toHaveLength(2);
      expect(articles[0].title).toBe('Wikipedia Article 1');
      expect(articles[0].shortId).toBe('W1');
      expect(articles[0].source).toBe('Wikipedia');
      expect(articles[0].content).toBe('This is the content of Wikipedia article 1.');
    });

    test('should return empty array when Wikipedia tool is not available', async () => {
      // Ensure Wikipedia tool is not available
      agent.tools.wikipedia = null;

      const articles = await agent.executeQueryWikipedia(
        { query: 'test topic' },
        {}
      );

      expect(articles).toEqual([]);
    });

    test('should handle errors gracefully', async () => {
      // Add Wikipedia tool
      agent.tools.wikipedia = mockWikipediaTool;

      // Mock executeTool method to throw an error
      agent.executeTool = jest.fn().mockRejectedValue(new Error('API error'));

      // Mock console.error to avoid cluttering test output
      const originalConsoleError = console.error;
      console.error = jest.fn();

      const articles = await agent.executeQueryWikipedia(
        { query: 'test topic' },
        {}
      );

      expect(articles).toEqual([]);

      // Restore console.error
      console.error = originalConsoleError;
    });
  });

  describe('getAvailableActions', () => {
    test('should include Wikipedia action when tool is available', () => {
      // Add Wikipedia tool
      agent.tools.wikipedia = mockWikipediaTool;
      
      const { actions, descriptions, parameterExamples } = agent.getAvailableActions();
      
      expect(actions).toContain('QUERY_WIKIPEDIA');
      expect(descriptions['QUERY_WIKIPEDIA']).toBeDefined();
      expect(parameterExamples['QUERY_WIKIPEDIA']).toBeDefined();
      expect(descriptions['EXPAND_ARTICLES']).toContain('including Wikipedia articles');
    });
    
    test('should exclude Wikipedia action when tool is not available', () => {
      // Ensure Wikipedia tool is not available
      agent.tools.wikipedia = null;
      
      const { actions, descriptions } = agent.getAvailableActions();
      
      expect(actions).not.toContain('QUERY_WIKIPEDIA');
      expect(descriptions['QUERY_WIKIPEDIA']).toBeUndefined();
      expect(descriptions['EXPAND_ARTICLES']).not.toContain('including Wikipedia articles');
    });
  });

  describe('executeQueryNews', () => {
    test('should use news_ranker tool if available', async () => {
      // Add news_ranker tool
      agent.tools.news_ranker = mockNewsRankerTool;

      // Mock executeTool method
      agent.executeTool = jest.fn().mockResolvedValue({
        articles: mockNewsRankerTool.articles
      });

      const articles = await agent.executeQueryNews(
        { query: 'weather forecast', start_date: '2024-01-01', end_date: '2024-01-31' },
        { originalQuestion: 'Will it rain tomorrow?' }
      );

      expect(agent.executeTool).toHaveBeenCalledWith('news_ranker', expect.objectContaining({
        query: 'weather forecast',
        start_date: '2024-01-01',
        end_date: '2024-01-31',
        remove_duplicates: true
      }));

      expect(articles).toEqual(mockNewsRankerTool.articles);
    });

    test('should fall back to news_search if news_ranker is not available', async () => {
      // Mock executeTool method
      agent.executeTool = jest.fn().mockResolvedValue({
        articles: mockNewsTool.articles
      });

      const articles = await agent.executeQueryNews(
        { query: 'weather forecast', start_date: '2024-01-01', end_date: '2024-01-31' },
        {}
      );

      expect(agent.executeTool).toHaveBeenCalledWith('news_search', expect.objectContaining({
        query: 'weather forecast',
        start_date: '2024-01-01',
        end_date: '2024-01-31'
      }));

      expect(articles).toEqual(mockNewsTool.articles);
    });

    test('should handle errors gracefully', async () => {
      agent.executeTool = jest.fn().mockRejectedValue(new Error('API error'));

      // Mock console.error to avoid cluttering test output
      const originalConsoleError = console.error;
      console.error = jest.fn();

      const articles = await agent.executeQueryNews(
        { query: 'weather forecast' },
        {}
      );

      expect(articles).toEqual([]);

      // Restore console.error
      console.error = originalConsoleError;
    });

    test('should use default date range if not provided', async () => {
      // Mock executeTool method
      agent.executeTool = jest.fn().mockResolvedValue({
        articles: mockNewsTool.articles
      });

      const articles = await agent.executeQueryNews(
        { query: 'weather forecast' },
        {}
      );

      // Should use default date range (1 month ago to today)
      expect(agent.executeTool).toHaveBeenCalledWith('news_search', expect.objectContaining({
        query: 'weather forecast',
        start_date: expect.any(String),
        end_date: expect.any(String)
      }));

      expect(articles).toEqual(mockNewsTool.articles);
    });

    test('should ensure end_date is not after today', async () => {
      // Mock executeTool method
      agent.executeTool = jest.fn().mockResolvedValue({
        articles: mockNewsTool.articles
      });

      // Mock console.log to verify the warning message
      const originalConsoleLog = console.log;
      console.log = jest.fn();

      // Create a fixed "today" date
      const today = '2025-01-15';

      // Create a future date (after the fixed "today")
      const futureDate = '2025-02-15'; // 1 month in the future

      const articles = await agent.executeQueryNews(
        { query: 'weather forecast', start_date: '2025-01-01', end_date: futureDate },
        { today: today }
      );

      // Should have logged a warning about the future date
      expect(console.log).toHaveBeenCalledWith(expect.stringContaining('End date'));
      expect(console.log).toHaveBeenCalledWith(expect.stringContaining('is after today'));

      // Should have used today's date instead (or a formatted version of it)
      expect(agent.executeTool).toHaveBeenCalledWith('news_search', expect.objectContaining({
        query: 'weather forecast',
        end_date: expect.stringMatching(/^2025-01-\d+$/)
      }));

      // Restore console.log
      console.log = originalConsoleLog;

      expect(articles).toEqual(mockNewsTool.articles);
    });

    test('should set date range parameters when executing QUERY_NEWS action', async () => {
      // Create a new agent with a fixed today date of May 15, 2025
      const testAgent = new EnhancedSmartForecastAgent({}, mockLLM, {
        news_search: mockNewsTool
      });

      // Mock the executeTool method to capture the parameters
      testAgent.executeTool = jest.fn().mockResolvedValue({
        articles: [{ title: 'Test Article', date: '2025-05-01' }]
      });

      // Call executeQueryNews directly with the query parameter
      await testAgent.executeQueryNews(
        { query: 'weather forecast' },
        { today: '2025-05-15' }
      );

      // Verify executeTool was called with the fixed date range for May 15, 2025
      expect(testAgent.executeTool).toHaveBeenCalledWith(
        'news_search',
        expect.objectContaining({
          query: 'weather forecast',
          start_date: '2025-04-15',
          end_date: '2025-05-15'
        })
      );
    });
  });

  describe('executeExpandArticles', () => {
    test('should expand articles by their short IDs', async () => {
      const article1 = { title: 'Article 1', date: '2024-01-01' };
      const article2 = { title: 'Article 2', date: '2024-01-02' };

      const id1 = agent.generateShortArticleId(article1);
      const id2 = agent.generateShortArticleId(article2);

      const expandedArticles = await agent.executeExpandArticles({
        article_ids: [id1, id2]
      });

      expect(expandedArticles).toHaveLength(2);
      expect(expandedArticles[0].title).toBe('Article 1');
      expect(expandedArticles[1].title).toBe('Article 2');
      expect(expandedArticles[0].expanded).toBe(true);
      expect(expandedArticles[1].expanded).toBe(true);
    });

    test('should skip already expanded articles', async () => {
      const article1 = { title: 'Article 1', date: '2024-01-01' };
      const article2 = { title: 'Article 2', date: '2024-01-02' };

      const id1 = agent.generateShortArticleId(article1);
      const id2 = agent.generateShortArticleId(article2);

      // Mark id1 as already expanded
      agent.expandedArticleIds.add(id1);

      const expandedArticles = await agent.executeExpandArticles({
        article_ids: [id1, id2]
      });

      expect(expandedArticles).toHaveLength(1);
      expect(expandedArticles[0].title).toBe('Article 2');
    });

    test('should return empty array if all articles are already expanded', async () => {
      const article1 = { title: 'Article 1', date: '2024-01-01' };
      const id1 = agent.generateShortArticleId(article1);

      // Mark id1 as already expanded
      agent.expandedArticleIds.add(id1);

      const expandedArticles = await agent.executeExpandArticles({
        article_ids: [id1]
      });

      expect(expandedArticles).toHaveLength(0);
    });
  });

  describe('executeMakeForecast', () => {
    test('should use action data with valid forecast parameters', async () => {
      const articles = [
        { title: 'Test Article', date: '2024-01-01', expanded: true, content: 'Content' }
      ];

      const actionData = {
        action: 'MAKE_FORECAST',
        reasoning: 'Based on the articles, it will likely rain tomorrow',
        parameters: { Yes: 70, No: 30 }
      };

      const forecast = await agent.executeMakeForecast('Will it rain?', articles, actionData);

      expect(forecast).toEqual({
        reasoning: 'Based on the articles, it will likely rain tomorrow',
        forecast: { Yes: 70, No: 30 }
      });
    });

    test('should fall back to LLM completion if parameters are invalid', async () => {
      mockLLM.setResponses(['{"Yes": 60, "No": 40}']);

      const articles = [
        { title: 'Test Article', date: '2024-01-01', expanded: true, content: 'Content' }
      ];

      const actionData = {
        action: 'MAKE_FORECAST',
        reasoning: 'Based on the articles, it will likely rain tomorrow',
        parameters: {} // Empty parameters
      };

      const forecast = await agent.executeMakeForecast('Will it rain?', articles, actionData);

      expect(forecast).toBe('{"Yes": 60, "No": 40}');
    });

    test('should fall back to LLM completion if action data is null', async () => {
      mockLLM.setResponses(['{"Yes": 55, "No": 45}']);

      const articles = [
        { title: 'Test Article', date: '2024-01-01', expanded: true, content: 'Content' }
      ];

      const forecast = await agent.executeMakeForecast('Will it rain?', articles, null);

      expect(forecast).toBe('{"Yes": 55, "No": 45}');
    });
  });

  describe('process with Wikipedia', () => {
    test('should handle Wikipedia query action when tool is available', async () => {
      // Add Wikipedia tool
      agent.tools.wikipedia = mockWikipediaTool;
      
      // Mock the necessary methods
      agent.chooseNextAction = jest.fn()
        .mockResolvedValueOnce({
          action: 'QUERY_WIKIPEDIA',
          reasoning: 'Need to search Wikipedia for information',
          parameters: { query: 'test topic' }
        })
        .mockResolvedValueOnce({
          action: 'MAKE_FORECAST',
          reasoning: 'Ready to make forecast',
          parameters: { Yes: 60, No: 40 }
        });

      agent.executeQueryWikipedia = jest.fn().mockResolvedValue([
        { 
          title: 'Wikipedia Article', 
          date: '2024-01-01',
          content: 'Wikipedia content',
          source: 'Wikipedia',
          shortId: 'W1'
        }
      ]);

      agent.executeMakeForecast = jest.fn().mockResolvedValue({
        reasoning: 'Based on Wikipedia information',
        forecast: { Yes: 60, No: 40 }
      });

      agent.addMemory = jest.fn();

      const result = await agent.process('Will it happen?', {});

      expect(result.forecast).toEqual({
        reasoning: 'Based on Wikipedia information',
        forecast: { Yes: 60, No: 40 }
      });
      expect(result.decision_history).toHaveLength(2);
      expect(result.decision_history[0].action).toBe('QUERY_WIKIPEDIA');
      expect(agent.executeQueryWikipedia).toHaveBeenCalled();
    });

    test('should skip Wikipedia query action when tool is not available', async () => {
      // Ensure Wikipedia tool is not available
      agent.tools.wikipedia = null;
      
      // Mock the necessary methods
      agent.chooseNextAction = jest.fn()
        .mockResolvedValueOnce({
          action: 'QUERY_WIKIPEDIA', // This should be skipped
          reasoning: 'Need to search Wikipedia for information',
          parameters: { query: 'test topic' }
        })
        .mockResolvedValueOnce({
          action: 'QUERY_NEWS', // Fallback to news
          reasoning: 'Need to search news instead',
          parameters: { query: 'test topic' }
        })
        .mockResolvedValueOnce({
          action: 'MAKE_FORECAST',
          reasoning: 'Ready to make forecast',
          parameters: { Yes: 50, No: 50 }
        });

      agent.executeQueryWikipedia = jest.fn();
      
      agent.executeQueryNews = jest.fn().mockResolvedValue([
        { title: 'News Article', date: '2024-01-01' }
      ]);

      agent.executeMakeForecast = jest.fn().mockResolvedValue({
        reasoning: 'Based on news information',
        forecast: { Yes: 50, No: 50 }
      });

      agent.addMemory = jest.fn();

      const result = await agent.process('Will it happen?', {});

      expect(result.forecast).toEqual({
        reasoning: 'Based on news information',
        forecast: { Yes: 50, No: 50 }
      });
      expect(agent.executeQueryWikipedia).not.toHaveBeenCalled();
    });
  });

  describe('process', () => {
    test('should handle JSON parsing errors gracefully', async () => {
      mockLLM.setResponses([
        'Invalid JSON response',
        '{"Yes": 50, "No": 50}'
      ]);

      const result = await agent.process('Test question?', {});

      expect(result.forecast).toBe('{"Yes": 50, "No": 50}');
      expect(result.decision_history[0].action).toBe('QUERY_NEWS');
      expect(result.decision_history[0].reasoning).toBe('No articles available - need to search');
    });

    test('should process a complete multi-round forecast', async () => {
      // Mock the necessary methods
      agent.chooseNextAction = jest.fn()
        .mockResolvedValueOnce({
          action: 'QUERY_NEWS',
          reasoning: 'Need to search for articles',
          parameters: { query: 'weather forecast' }
        })
        .mockResolvedValueOnce({
          action: 'EXPAND_ARTICLES',
          reasoning: 'Need more details',
          parameters: { article_ids: ['A1', 'A2'] }
        })
        .mockResolvedValueOnce({
          action: 'MAKE_FORECAST',
          reasoning: 'Ready to make forecast',
          parameters: { Yes: 0.75, No: 0.25 }
        });

      agent.executeQueryNews = jest.fn().mockResolvedValue([
        { title: 'Article 1', date: '2024-01-01' },
        { title: 'Article 2', date: '2024-01-02' }
      ]);

      agent.executeExpandArticles = jest.fn().mockResolvedValue([
        { title: 'Article 1', date: '2024-01-01', expanded: true, content: 'Full content 1' },
        { title: 'Article 2', date: '2024-01-02', expanded: true, content: 'Full content 2' }
      ]);

      agent.executeMakeForecast = jest.fn().mockResolvedValue({
        reasoning: 'Ready to make forecast',
        forecast: { Yes: 75, No: 25 }
      });

      agent.addMemory = jest.fn();

      const result = await agent.process('Will it rain tomorrow?', {
        today: '2024-01-31'
      });

      expect(result.forecast).toEqual({
        reasoning: 'Ready to make forecast',
        forecast: { Yes: 75, No: 25 }
      });
      expect(result.rounds_used).toBe(3);
      expect(result.decision_history).toHaveLength(3);
      expect(result.decision_history[0].action).toBe('QUERY_NEWS');
      expect(result.decision_history[1].action).toBe('EXPAND_ARTICLES');
      expect(result.decision_history[2].action).toBe('MAKE_FORECAST');
      expect(agent.addMemory).toHaveBeenCalled();
    });

    test('should make forecast after reaching max rounds', async () => {
      // Create agent with only 1 max round
      const singleRoundAgent = new EnhancedSmartForecastAgent({ maxRounds: 1 }, mockLLM, {
        news_search: mockNewsTool
      });

      // Mock methods
      singleRoundAgent.chooseNextAction = jest.fn().mockResolvedValue({
        action: 'QUERY_NEWS',
        reasoning: 'Need to search for articles',
        parameters: { query: 'weather forecast' }
      });

      singleRoundAgent.executeQueryNews = jest.fn().mockResolvedValue([
        { title: 'Article 1', date: '2024-01-01' }
      ]);

      singleRoundAgent.executeMakeForecast = jest.fn().mockResolvedValue('Yes: 60%, No: 40%');
      singleRoundAgent.addMemory = jest.fn();

      const result = await singleRoundAgent.process('Will it rain tomorrow?', {});

      expect(result.forecast).toBe('Yes: 60%, No: 40%');
      expect(result.rounds_used).toBe(1);
      expect(singleRoundAgent.executeMakeForecast).toHaveBeenCalled();
    });

    test('should process a forecast with direct forecast parameters', async () => {
      // Mock the necessary methods
      agent.chooseNextAction = jest.fn()
        .mockResolvedValueOnce({
          action: 'QUERY_NEWS',
          reasoning: 'Need to search for articles',
          parameters: { query: 'weather forecast' }
        })
        .mockResolvedValueOnce({
          action: 'MAKE_FORECAST',
          reasoning: 'Based on the articles, it will likely rain tomorrow',
          parameters: { Yes: 80, No: 20 }
        });

      agent.executeQueryNews = jest.fn().mockResolvedValue([
        { title: 'Article 1', date: '2024-01-01', content: 'Rain is expected tomorrow.' }
      ]);

      agent.executeMakeForecast = jest.fn().mockImplementation((question, articles, actionData) => {
        return Promise.resolve({
          reasoning: actionData.reasoning,
          forecast: actionData.parameters
        });
      });

      agent.addMemory = jest.fn();

      const result = await agent.process('Will it rain tomorrow?', {});

      expect(result.forecast).toEqual({
        reasoning: 'Based on the articles, it will likely rain tomorrow',
        forecast: { Yes: 80, No: 20 }
      });
      expect(result.rounds_used).toBe(2);
      expect(result.decision_history).toHaveLength(2);
      expect(result.decision_history[0].action).toBe('QUERY_NEWS');
      expect(result.decision_history[1].action).toBe('MAKE_FORECAST');
      expect(agent.executeMakeForecast).toHaveBeenCalledWith(
        'Will it rain tomorrow?',
        expect.any(Array),
        expect.objectContaining({
          action: 'MAKE_FORECAST',
          parameters: { Yes: 80, No: 20 }
        }),
        expect.any(Object) // The options parameter
      );
    });
  });
});
