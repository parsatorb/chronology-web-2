/**
 * News Search Tool
 * Searches for news articles based on a query and date range
 */
const axios = require('axios');
const BaseTool = require('./base');

class NewsSearchTool extends BaseTool {
  constructor(config = {}) {
    super(config);
    this.name = 'news_search';
    this.description = 'Search for news articles based on a query and date range';
    this.apiUrl = config.apiUrl || 'http://74.235.120.93:5001/search';
  }

  /**
   * Get the parameter schema for the tool
   * @returns {Object} - The parameter schema
   */
  getParameterSchema() {
    return {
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
    };
  }

  /**
   * Execute the news search with the given parameters
   * @param {Object} params - Parameters for the news search
   * @param {string} params.query - The search query
   * @param {string} params.start_date - The start date for the search (YYYY-MM-DD)
   * @param {string} params.end_date - The end date for the search (YYYY-MM-DD)
   * @param {number} params.top_k - The number of results to return
   * @returns {Promise<Object>} - The search results
   */
  async execute(params = {}) {
    const { query, start_date, end_date, top_k = 20 } = params;

    if (!query) {
      throw new Error('Query is required');
    }

    if (!start_date) {
      throw new Error('Start date is required');
    }

    if (!end_date) {
      throw new Error('End date is required');
    }

    console.log('Executing news search with parameters:', params);

    const payload = {
      query,
      start_date,
      end_date,
      top_k
    };
    console.log('Payload for news search API:', payload);

    try {
      const response = await axios.post(this.apiUrl, payload);

      // Log the raw response for debugging
      // console.log('News search API raw response:', JSON.stringify(response.data, null, 2));

      // Ensure we have a consistent response format
      // If the response doesn't have an 'articles' property, but has a 'results' property,
      // add an 'articles' property with the same content as 'results'
      const result = response.data;
      if (!result.articles && result.results) {
        result.articles = result.results;
      }

      // If neither 'articles' nor 'results' exists, create an empty 'articles' array
      if (!result.articles && !result.results) {
        result.articles = [];
      }

      return result;
    } catch (error) {
      console.error('Error calling news search API:', error);

      if (error.response) {
        console.error(`Status: ${error.response.status}`);
        console.error(`Data: ${error.response.data}`);
        throw new Error(`News search API error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
      } else {
        throw new Error(`News search API error: ${error.message}`);
      }
    }
  }
}

module.exports = NewsSearchTool;
