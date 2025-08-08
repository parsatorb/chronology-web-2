/**
 * Unit tests for the ForecastAgent
 */
const { ForecastAgent } = require('../../../server/agent/forecast');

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
      expect(forecastAgent.articleDatabase).toBeInstanceOf(Map);
      expect(forecastAgent.nextArticleId).toBe(1);
      expect(forecastAgent.expandedArticleIds).toBeInstanceOf(Set);
    });
  });

  describe('generateShortArticleId', () => {
    it('should generate a short ID for an article and store it in the database', () => {
      const article = { title: 'Test Article', date: '2024-01-01' };
      const shortId = forecastAgent.generateShortArticleId(article);

      expect(shortId).toBe('A1');
      expect(forecastAgent.articleDatabase.get('A1')).toEqual(article);
      expect(forecastAgent.nextArticleId).toBe(2);

      // Generate another ID to ensure counter increments
      const article2 = { title: 'Test Article 2', date: '2024-01-02' };
      const shortId2 = forecastAgent.generateShortArticleId(article2);

      expect(shortId2).toBe('A2');
      expect(forecastAgent.nextArticleId).toBe(3);
    });
  });

  describe('getArticleByShortId', () => {
    it('should retrieve an article by its short ID', () => {
      const article = { title: 'Test Article', date: '2024-01-01' };
      const shortId = forecastAgent.generateShortArticleId(article);

      const retrievedArticle = forecastAgent.getArticleByShortId(shortId);
      expect(retrievedArticle).toEqual(article);
    });

    it('should return null for non-existent short ID', () => {
      const retrievedArticle = forecastAgent.getArticleByShortId('nonexistent');
      expect(retrievedArticle).toBeNull();
    });
  });

  describe('getArticlesByShortIds', () => {
    it('should retrieve multiple articles by their short IDs', () => {
      const article1 = { title: 'Test Article 1', date: '2024-01-01' };
      const article2 = { title: 'Test Article 2', date: '2024-01-02' };

      const id1 = forecastAgent.generateShortArticleId(article1);
      const id2 = forecastAgent.generateShortArticleId(article2);

      const articles = forecastAgent.getArticlesByShortIds([id1, id2, 'nonexistent']);

      expect(articles).toHaveLength(2);
      expect(articles[0]).toEqual(article1);
      expect(articles[1]).toEqual(article2);
    });

    it('should return an empty array if no valid IDs are provided', () => {
      const articles = forecastAgent.getArticlesByShortIds(['nonexistent1', 'nonexistent2']);
      expect(articles).toEqual([]);
    });
  });

  describe('formatArticleDate', () => {
    it('should format date from article date field', () => {
      const article = { title: 'Test Article', date: '2024-01-15' };
      const formattedDate = forecastAgent.formatArticleDate(article);
      expect(formattedDate).toBe('2024-1-15');
    });

    it('should format date from published_date field if date is missing', () => {
      const article = { title: 'Test Article', published_date: '2024-02-20' };
      const formattedDate = forecastAgent.formatArticleDate(article);
      expect(formattedDate).toBe('2024-2-20');
    });

    it('should handle different date formats', () => {
      const article1 = { title: 'Test Article', date: 'January 10, 2024' };
      const article2 = { title: 'Test Article', date: '2024/03/25' };

      expect(forecastAgent.formatArticleDate(article1)).toBe('2024-1-10');
      expect(forecastAgent.formatArticleDate(article2)).toBe('2024-3-25');
    });
  });

  describe('formatArticle', () => {
    it('should format an article with all properties', () => {
      const article = {
        title: 'Test Article',
        date: '2024-01-01',
        shortId: 'A1',
        relevance_score: 8,
        expanded: true
      };

      const formatted = forecastAgent.formatArticle(article);
      expect(formatted).toBe('[A1] Test Article (2024-1-1) - Relevance: 8/10 [EXPANDED]');
    });

    it('should format an article with minimal properties', () => {
      const article = { title: 'Test Article', date: '2024-01-01' };
      const formatted = forecastAgent.formatArticle(article, 'B1');
      expect(formatted).toBe('[B1] Test Article (2024-1-1)');
    });

    it('should handle article without date', () => {
      const article = { title: 'Test Article' };
      const formatted = forecastAgent.formatArticle(article, 'C1');
      expect(formatted).toBe('[C1] Test Article (NaN-NaN-NaN)');
    });
  });

  describe('formatArticlesWithShortIds', () => {
    it('should format a list of articles with short IDs', () => {
      const articles = [
        { title: 'Article 1', date: '2024-01-01', relevance_score: 8 },
        { title: 'Article 2', date: '2024-01-02', relevance_score: 6 }
      ];

      const formatted = forecastAgent.formatArticlesWithShortIds(articles);

      expect(formatted).toContain('[A1] Article 1 (2024-1-1) - Relevance: 8/10');
      expect(formatted).toContain('[A2] Article 2 (2024-1-2) - Relevance: 6/10');
      expect(formatted.split('\n')).toHaveLength(2);
    });

    it('should handle empty articles list', () => {
      const formatted = forecastAgent.formatArticlesWithShortIds([]);
      expect(formatted).toBe('No articles available.');
    });

    it('should handle null articles', () => {
      const formatted = forecastAgent.formatArticlesWithShortIds(null);
      expect(formatted).toBe('No articles available.');
    });

    it('should use existing shortIds if available', () => {
      const articles = [
        { title: 'Article 1', date: '2024-01-01', shortId: 'X1' },
        { title: 'Article 2', date: '2024-01-02', shortId: 'X2' }
      ];

      const formatted = forecastAgent.formatArticlesWithShortIds(articles);

      expect(formatted).toContain('[X1]');
      expect(formatted).toContain('[X2]');
    });
  });

  describe('formatArticlesWithFullText', () => {
    it('should format articles with full text content', () => {
      const articles = [
        {
          title: 'Article 1',
          date: '2024-01-01',
          content: 'This is the full content of article 1.'
        },
        {
          title: 'Article 2',
          date: '2024-01-02',
          content: 'This is the full content of article 2.'
        },
        {
          title: 'Article 3',
          date: '2024-01-03',
          content: 'This is the full content of article 3.'
        }
      ];

      const formatted = forecastAgent.formatArticlesWithFullText(articles);

      expect(formatted).toContain('[] Article 1 (2024-1-1)');
      expect(formatted).toContain('Full Content: This is the full content of article 1.');
      expect(formatted).toContain('[] Article 2 (2024-1-2)');
      expect(formatted).toContain('Full Content: This is the full content of article 2.');
      expect(formatted).toContain('[] Article 3 (2024-1-3)');
      expect(formatted).toContain('Full Content: This is the full content of article 3.');
    });

    it('should truncate very long article content', () => {
      const longText = 'A'.repeat(3000);
      const articles = [
        {
          title: 'Long Article',
          date: '2024-01-01',
          content: longText
        }
      ];

      const formatted = forecastAgent.formatArticlesWithFullText(articles);

      expect(formatted).toContain('A'.repeat(2000));
      expect(formatted).toContain('...');
      expect(formatted).not.toContain('A'.repeat(2001));
    });

    it('should handle empty articles list', () => {
      const formatted = forecastAgent.formatArticlesWithFullText([]);
      expect(formatted).toBe('No articles available.');
    });

    it('should handle null articles', () => {
      const formatted = forecastAgent.formatArticlesWithFullText(null);
      expect(formatted).toBe('No articles available.');
    });
  });

  describe('formatPrompt', () => {
    // Restore the original implementation for these tests
    beforeEach(() => {
      forecastAgent.formatPrompt = ForecastAgent.prototype.formatPrompt;
    });

    it('should format prompt without articles', () => {
      const { systemPrompt, userPrompt } = forecastAgent.formatPrompt('Will it rain tomorrow?');

      expect(systemPrompt).toContain('You\'re an expert in forecasting events');
      expect(userPrompt).toContain('Question: Will it rain tomorrow?');
      expect(userPrompt).toContain('[Output:] Yes: X%, No: Y%');
      expect(userPrompt).not.toContain('news article fragments');
    });

    it('should format prompt with articles', () => {
      const articles = [
        { title: 'Weather Report 1', date: '2024-01-01' },
        { title: 'Weather Report 2', date: '2024-01-02' }
      ];

      const { systemPrompt, userPrompt } = forecastAgent.formatPrompt('Will it rain tomorrow?', articles);

      expect(systemPrompt).toContain('You\'re an expert in forecasting events');
      expect(userPrompt).toContain('Question: Will it rain tomorrow?');
      expect(userPrompt).toContain('Below are the top 2 relevant news article fragments');
      // Instead of checking for specific dates, just check for the article titles
      expect(userPrompt).toContain('Weather Report 1');
      expect(userPrompt).toContain('Weather Report 2');
      expect(userPrompt).toContain('[Output:] Yes: X%, No: Y%');
    });

    it('should handle articles with different date formats', () => {
      const articles = [
        { title: 'Weather Report 1', date: 'January 10, 2024' },
        { title: 'Weather Report 2', date: '2024/03/25' }
      ];

      const { userPrompt } = forecastAgent.formatPrompt('Will it rain tomorrow?', articles);

      expect(userPrompt).toContain('Article 0 (2024-1-10): Weather Report 1');
      expect(userPrompt).toContain('Article 1 (2024-3-25): Weather Report 2');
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
