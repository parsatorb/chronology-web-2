/**
 * News Search Tool
 * Searches for news articles based on a query and date range
 */
import axios from 'axios';
import BaseTool from './base';
import { ToolsConfig } from '../config/default';

type NewsSearchToolConfig = ToolsConfig['news_search'];

export default class NewsSearchTool extends BaseTool {
  protected apiUrl: string;

  constructor(config: NewsSearchToolConfig) {
    super(config);
    this.name = 'news_search';
    this.description = 'Search for news articles based on a query and date range';
    this.apiUrl = config.apiUrl || 'http://74.235.120.93:5001/search';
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
      start_date: {
        type: 'string',
        description: 'The start date for the search (YYYY-MM-DD)',
        required: true,
      },
      end_date: {
        type: 'string',
        description: 'The end date for the search (YYYY-MM-DD)',
        required: true,
      },
      top_k: {
        type: 'number',
        description: 'The number of results to return',
        required: false,
        default: 20,
      },
    };
  }

  /**
   * Execute the news search with the given parameters
   * @param params - Parameters for the news search
   * @param params.query - The search query
   * @param params.start_date - The start date for the search (YYYY-MM-DD)
   * @param params.end_date - The end date for the search (YYYY-MM-DD)
   * @param params.top_k - The number of results to return
   * @returns The search results
   */
  async execute(params: { query: string; start_date: string; end_date: string; top_k?: number }): Promise<any> {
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
      top_k,
    };
    console.log('Payload for news search API:', payload);

    try {
      const response = await axios.post(this.apiUrl, payload);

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
    } catch (error: unknown) {
      console.error('Error calling news search API:', error);

      if (axios.isAxiosError(error) && error.response) {
        console.error(`Status: ${error.response.status}`);
        console.error(`Data: ${error.response.data}`);
        throw new Error(`News search API error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
      } else if (error instanceof Error) {
        throw new Error(`News search API error: ${error.message}`);
      }
      throw new Error('An unknown news search API error occurred');
    }
  }
}
