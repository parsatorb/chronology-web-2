/**
 * Unit tests for the NewsSearchTool
 */
const NewsSearchTool = require('../../../server/tools/news').default;
const axios = require('axios');

// Mock axios
jest.mock('axios');

describe('NewsSearchTool', () => {
  let newsSearchTool;

  beforeEach(() => {
    // Create a new instance of NewsSearchTool before each test
    newsSearchTool = new NewsSearchTool({
      apiUrl: 'http://test-api.example.com/search'
    });

    // Reset all mocks
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with the correct properties', () => {
      expect(newsSearchTool.name).toBe('news_search');
      expect(newsSearchTool.description).toBe('Search for news articles based on a query and date range');
      expect(newsSearchTool.apiUrl).toBe('http://test-api.example.com/search');
    });

    it('should use default API URL when not provided', () => {
      const tool = new NewsSearchTool({});
      expect(tool.apiUrl).toBe('http://74.235.120.93:5001/search');
    });
  });

  describe('getParameterSchema', () => {
    it('should return the correct parameter schema', () => {
      const schema = newsSearchTool.getParameterSchema();

      expect(schema).toEqual({
        query: {
          type: 'string',
          description: 'The search query',
          required: true
        },
        start_date: {
          type: 'string',
          description: 'The start date for the search (YYYY-MM-DD)',
          required: true
        },
        end_date: {
          type: 'string',
          description: 'The end date for the search (YYYY-MM-DD)',
          required: true
        },
        top_k: {
          type: 'number',
          description: 'The number of results to return',
          required: false,
          default: 20
        }
      });
    });
  });

  describe('execute', () => {
    it('should throw an error when query is not provided', async () => {
      await expect(newsSearchTool.execute({
        start_date: '2025-01-01',
        end_date: '2025-12-31'
      })).rejects.toThrow('Query is required');
    });

    it('should throw an error when start_date is not provided', async () => {
      await expect(newsSearchTool.execute({
        query: 'test query',
        end_date: '2025-12-31'
      })).rejects.toThrow('Start date is required');
    });

    it('should throw an error when end_date is not provided', async () => {
      await expect(newsSearchTool.execute({
        query: 'test query',
        start_date: '2025-01-01'
      })).rejects.toThrow('End date is required');
    });

    it('should make a POST request to the API with the correct parameters', async () => {
      // Mock successful API response
      axios.post.mockResolvedValueOnce({
        data: {
          articles: [
            { title: 'Article 1', content: 'Content 1' },
            { title: 'Article 2', content: 'Content 2' }
          ]
        }
      });

      const result = await newsSearchTool.execute({
        query: 'test query',
        start_date: '2025-01-01',
        end_date: '2025-12-31',
        top_k: 10
      });

      // Check that axios.post was called with the correct arguments
      expect(axios.post).toHaveBeenCalledWith(
        'http://test-api.example.com/search',
        {
          query: 'test query',
          start_date: '2025-01-01',
          end_date: '2025-12-31',
          top_k: 10
        }
      );

      // Check the result
      expect(result).toEqual({
        articles: [
          { title: 'Article 1', content: 'Content 1' },
          { title: 'Article 2', content: 'Content 2' }
        ]
      });
    });

    it('should use default top_k value when not provided', async () => {
      // Mock successful API response
      axios.post.mockResolvedValueOnce({
        data: {
          articles: []
        }
      });

      await newsSearchTool.execute({
        query: 'test query',
        start_date: '2025-01-01',
        end_date: '2025-12-31'
      });

      // Check that axios.post was called with the correct arguments
      expect(axios.post).toHaveBeenCalledWith(
        'http://test-api.example.com/search',
        {
          query: 'test query',
          start_date: '2025-01-01',
          end_date: '2025-12-31',
          top_k: 20 // Default value
        }
      );
    });

    it('should handle API response with results property instead of articles', async () => {
      // Mock API response with results property
      axios.post.mockResolvedValueOnce({
        data: {
          results: [
            { title: 'Article 1', content: 'Content 1' },
            { title: 'Article 2', content: 'Content 2' }
          ]
        }
      });

      const result = await newsSearchTool.execute({
        query: 'test query',
        start_date: '2025-01-01',
        end_date: '2025-12-31'
      });

      // Check that the result has both articles and results properties
      expect(result).toEqual({
        articles: [
          { title: 'Article 1', content: 'Content 1' },
          { title: 'Article 2', content: 'Content 2' }
        ],
        results: [
          { title: 'Article 1', content: 'Content 1' },
          { title: 'Article 2', content: 'Content 2' }
        ]
      });
    });

    it('should handle API response with neither articles nor results properties', async () => {
      // Mock API response with neither articles nor results
      axios.post.mockResolvedValueOnce({
        data: {
          status: 'success'
        }
      });

      const result = await newsSearchTool.execute({
        query: 'test query',
        start_date: '2025-01-01',
        end_date: '2025-12-31'
      });

      // Check that the result has an empty articles array
      expect(result).toEqual({
        status: 'success',
        articles: []
      });
    });

    it('should handle API error with response', async () => {
      // Mock API error with response
      const errorResponse = {
        status: 400,
        data: { error: 'Bad request' }
      };

      axios.post.mockRejectedValueOnce({
        response: errorResponse
      });

      await expect(newsSearchTool.execute({
        query: 'test query',
        start_date: '2025-01-01',
        end_date: '2025-12-31'
      })).rejects.toThrow(`News search API error: 400 - {"error":"Bad request"}`);
    });

    it('should handle API error without response', async () => {
      // Mock API error without response
      axios.post.mockRejectedValueOnce(new Error('Network error'));

      await expect(newsSearchTool.execute({
        query: 'test query',
        start_date: '2025-01-01',
        end_date: '2025-12-31'
      })).rejects.toThrow('News search API error: Network error');
    });
  });
});
