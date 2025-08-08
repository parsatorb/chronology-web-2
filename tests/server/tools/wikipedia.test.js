/**
 * Unit tests for the Wikipedia Tool
 */
const axios = require('axios');
const WikipediaTool = require('../../../server/tools/wikipedia').default;

// Mock axios
jest.mock('axios');

describe('WikipediaTool', () => {
  let wikipedia;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Create a new instance
    wikipedia = new WikipediaTool();
  });

  describe('constructor', () => {
    it('should initialize with the correct name and description', () => {
      expect(wikipedia.name).toBe('wikipedia');
      expect(wikipedia.description).toBe('Search Wikipedia for information on a given topic');
      expect(wikipedia.baseUrl).toBe('https://en.wikipedia.org/w/api.php');
    });

    it('should initialize with the provided configuration', () => {
      const config = { testConfig: true };
      const customWikipedia = new WikipediaTool(config);
      expect(customWikipedia.config).toEqual(config);
    });
  });

  describe('getParameterSchema', () => {
    it('should return the correct parameter schema', () => {
      const schema = wikipedia.getParameterSchema();

      expect(schema).toHaveProperty('query');
      expect(schema.query).toHaveProperty('type', 'string');
      expect(schema.query).toHaveProperty('required', true);

      expect(schema).toHaveProperty('limit');
      expect(schema.limit).toHaveProperty('type', 'number');
      expect(schema.limit).toHaveProperty('required', false);
      expect(schema.limit).toHaveProperty('default', 1);
    });
  });

  describe('execute', () => {
    it('should throw an error if query is not provided', async () => {
      await expect(wikipedia.execute({})).rejects.toThrow('Query is required');
      await expect(wikipedia.execute({ query: '' })).rejects.toThrow('Query is required');
    });

    it('should return empty results if no search results are found', async () => {
      // Mock the search response with no results
      axios.get.mockResolvedValueOnce({
        data: {
          query: {
            search: []
          }
        }
      });

      const result = await wikipedia.execute({ query: 'nonexistent topic' });

      expect(result).toEqual({
        query: 'nonexistent topic',
        results: []
      });

      expect(axios.get).toHaveBeenCalledTimes(1);
      expect(axios.get).toHaveBeenCalledWith(
        'https://en.wikipedia.org/w/api.php',
        {
          params: {
            action: 'query',
            list: 'search',
            srsearch: 'nonexistent topic',
            format: 'json',
            srlimit: 1
          }
        }
      );
    });

    it('should fetch and format Wikipedia search results', async () => {
      // Mock the search response
      axios.get.mockResolvedValueOnce({
        data: {
          query: {
            search: [
              { pageid: 12345, title: 'Test Article' }
            ]
          }
        }
      });

      // Mock the content response
      axios.get.mockResolvedValueOnce({
        data: {
          query: {
            pages: {
              '12345': {
                pageid: 12345,
                title: 'Test Article',
                extract: 'This is a test article about testing.',
                canonicalurl: 'https://en.wikipedia.org/wiki/Test_Article'
              }
            }
          }
        }
      });

      const result = await wikipedia.execute({ query: 'test' });

      expect(result).toEqual({
        query: 'test',
        results: [
          {
            title: 'Test Article',
            extract: 'This is a test article about testing.',
            url: 'https://en.wikipedia.org/wiki/Test_Article'
          }
        ]
      });

      // Check that axios was called twice (once for search, once for content)
      expect(axios.get).toHaveBeenCalledTimes(2);
    });

    it('should handle multiple search results', async () => {
      // Mock the search response with multiple results
      axios.get.mockResolvedValueOnce({
        data: {
          query: {
            search: [
              { pageid: 12345, title: 'Test Article 1' },
              { pageid: 67890, title: 'Test Article 2' }
            ]
          }
        }
      });

      // Mock the content response
      axios.get.mockResolvedValueOnce({
        data: {
          query: {
            pages: {
              '12345': {
                pageid: 12345,
                title: 'Test Article 1',
                extract: 'This is the first test article.',
                canonicalurl: 'https://en.wikipedia.org/wiki/Test_Article_1'
              },
              '67890': {
                pageid: 67890,
                title: 'Test Article 2',
                extract: 'This is the second test article.',
                canonicalurl: 'https://en.wikipedia.org/wiki/Test_Article_2'
              }
            }
          }
        }
      });

      const result = await wikipedia.execute({ query: 'test', limit: 2 });

      expect(result.results.length).toBe(2);
      expect(result.results[0].title).toBe('Test Article 1');
      expect(result.results[1].title).toBe('Test Article 2');

      // Verify the search request used the correct limit
      expect(axios.get.mock.calls[0][1].params.srlimit).toBe(2);
    });

    it('should generate a URL if canonicalurl is not provided', async () => {
      // Mock the search response
      axios.get.mockResolvedValueOnce({
        data: {
          query: {
            search: [
              { pageid: 12345, title: 'Test Article' }
            ]
          }
        }
      });

      // Mock the content response without canonicalurl
      axios.get.mockResolvedValueOnce({
        data: {
          query: {
            pages: {
              '12345': {
                pageid: 12345,
                title: 'Test Article',
                extract: 'This is a test article about testing.'
                // No canonicalurl
              }
            }
          }
        }
      });

      const result = await wikipedia.execute({ query: 'test' });

      expect(result.results[0].url).toBe('https://en.wikipedia.org/wiki/Test_Article');
    });

    it('should handle API errors with response', async () => {
      // Mock an API error with response
      axios.get.mockRejectedValueOnce({
        response: {
          status: 400,
          data: { error: 'Bad request' }
        }
      });

      await expect(wikipedia.execute({ query: 'test' }))
        .rejects.toThrow('Wikipedia API error: 400 - {"error":"Bad request"}');
    });

    it('should handle API errors without response', async () => {
      // Mock a network error
      axios.get.mockRejectedValueOnce(new Error('Network error'));

      await expect(wikipedia.execute({ query: 'test' }))
        .rejects.toThrow('Wikipedia API error: Network error');
    });
  });
});
