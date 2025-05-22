/**
 * Wikipedia Search Tool
 * Searches Wikipedia for information on a given topic
 */
const axios = require('axios');
const BaseTool = require('./base');

class WikipediaTool extends BaseTool {
  constructor(config = {}) {
    super(config);
    this.name = 'wikipedia';
    this.description = 'Search Wikipedia for information on a given topic';
    this.baseUrl = 'https://en.wikipedia.org/w/api.php';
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
      limit: {
        type: 'number',
        description: 'The maximum number of results to return',
        required: false,
        default: 1
      }
    };
  }

  /**
   * Execute the Wikipedia search with the given parameters
   * @param {Object} params - Parameters for the Wikipedia search
   * @param {string} params.query - The search query
   * @param {number} params.limit - The maximum number of results to return
   * @returns {Promise<Object>} - The search results
   */
  async execute(params = {}) {
    const { query, limit = 1 } = params;

    if (!query) {
      throw new Error('Query is required');
    }

    console.log('Executing Wikipedia search with query:', query);

    try {
      // First, search for the query to get page IDs
      const searchParams = {
        action: 'query',
        list: 'search',
        srsearch: query,
        format: 'json',
        srlimit: limit
      };

      const searchResponse = await axios.get(this.baseUrl, { params: searchParams });
      const searchResults = searchResponse.data.query.search;

      if (searchResults.length === 0) {
        return {
          query,
          results: []
        };
      }

      // Then, get the content for each page
      const pageIds = searchResults.map(result => result.pageid).join('|');
      const contentParams = {
        action: 'query',
        prop: 'extracts|info',
        exintro: true,
        explaintext: true,
        inprop: 'url',
        pageids: pageIds,
        format: 'json'
      };

      const contentResponse = await axios.get(this.baseUrl, { params: contentParams });
      const pages = contentResponse.data.query.pages;

      // Format the results
      const results = Object.values(pages).map(page => ({
        title: page.title,
        extract: page.extract,
        url: page.canonicalurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`
      }));

      return {
        query,
        results
      };
    } catch (error) {
      console.error('Error calling Wikipedia API:', error);

      if (error.response) {
        console.error(`Status: ${error.response.status}`);
        console.error(`Data: ${error.response.data}`);
        throw new Error(`Wikipedia API error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
      } else {
        throw new Error(`Wikipedia API error: ${error.message}`);
      }
    }
  }
}

module.exports = WikipediaTool;
