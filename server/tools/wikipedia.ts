/**
 * Wikipedia Search Tool
 * Searches Wikipedia for information on a given topic
 */
import axios from 'axios';
import BaseTool from './base';
import { ToolsConfig } from '../config/default';

type WikipediaToolConfig = ToolsConfig['wikipedia'];

export default class WikipediaTool extends BaseTool {
  protected baseUrl: string;

  constructor(config: WikipediaToolConfig = {} as WikipediaToolConfig) {
    super(config);
    this.name = 'wikipedia';
    this.description = 'Search Wikipedia for information on a given topic';
    this.baseUrl = 'https://en.wikipedia.org/w/api.php';
  }

  /**
   * Get the parameter schema for the tool
   * @returns The parameter schema
   */
  getParameterSchema(): Record<string, any> {
    return {
      query: {
        type: 'string',
        description: 'The search query',
        required: true,
      },
      limit: {
        type: 'number',
        description: 'The maximum number of results to return',
        required: false,
        default: 1,
      },
    };
  }

  /**
   * Execute the Wikipedia search with the given parameters
   * @param params - Parameters for the Wikipedia search
   * @param params.query - The search query
   * @param params.limit - The maximum number of results to return
   * @returns The search results
   */
  async execute(params: { query: string; limit?: number }): Promise<any> {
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
        srlimit: limit,
      };

      const searchResponse = await axios.get(this.baseUrl, { params: searchParams });
      const searchResults = searchResponse.data.query.search;

      if (searchResults.length === 0) {
        return {
          query,
          results: [],
        };
      }

      // Then, get the content for each page
      const pageIds = searchResults.map((result: { pageid: number }) => result.pageid).join('|');
      const contentParams = {
        action: 'query',
        prop: 'extracts|info',
        explaintext: true,
        inprop: 'url',
        pageids: pageIds,
        format: 'json',
      };

      const contentResponse = await axios.get(this.baseUrl, { params: contentParams });
      const pages = contentResponse.data.query.pages;

      // Format the results
      const results = Object.values(pages).map((page: any) => ({
        title: page.title,
        extract: page.extract,
        url: page.canonicalurl || `https://en.wikipedia.org/wiki/${encodeURIComponent(page.title.replace(/ /g, '_'))}`,
      }));

      return {
        query,
        results,
      };
    } catch (error: unknown) {
      console.error('Error calling Wikipedia API:', error);

      if (axios.isAxiosError(error) && error.response) {
        console.error(`Status: ${error.response.status}`);
        console.error(`Data: ${error.response.data}`);
        throw new Error(`Wikipedia API error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
      } else if (error instanceof Error) {
        throw new Error(`Wikipedia API error: ${error.message}`);
      }
      throw new Error('An unknown Wikipedia API error occurred');
    }
  }
}
