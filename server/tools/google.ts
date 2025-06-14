/**
 * Google Search Tool
 * Searches Google for information on a given topic
 */
import axios from 'axios';
import BaseTool from './base';
import { ToolsConfig } from '../config/default';

type GoogleSearchToolConfig = ToolsConfig['google_search'];

export default class GoogleSearchTool extends BaseTool {
  protected apiKey: string;
  protected apiUrl: string;
  protected cx: string;

  constructor(config: GoogleSearchToolConfig = {} as GoogleSearchToolConfig) {
    super(config);
    this.name = 'google_search';
    this.description = 'Search Google for information on a given topic';
    this.apiKey = config.apiKey || '';
    this.apiUrl = config.apiUrl || 'https://www.googleapis.com/customsearch/v1';
    this.cx = config.cx || '';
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
        default: 5,
      },
    };
  }

  /**
   * Execute the Google search with the given parameters
   * @param params - Parameters for the Google search
   * @param params.query - The search query
   * @param params.limit - The maximum number of results to return
   * @returns The search results
   */
  async execute(params: { 
    query: string; 
    limit?: number;
  }): Promise<any> {
    const { query, limit = 5 } = params;

    if (!query) {
      throw new Error('Query is required');
    }

    console.log('Executing Google search with query:', query);

    if (!this.apiKey) {
      throw new Error('Google Search API key is required');
    }

    try {
      const searchParams = {
        key: this.apiKey,
        q: query,
        num: limit,
        cx: this.cx
      };

      const response = await axios.get(this.apiUrl, { params: searchParams });
      const items = response.data.items || [];

      if (items.length === 0) {
        return {
          query,
          results: [],
        };
      }

      // Format the results
      const results = items.map((item: any, index: number) => {
        const result = {
          shortId: `G${index + 1}`,
          title: item.title,
          snippet: item.snippet,
          url: item.link,
          source: 'Google',
          source_name: item.displayLink || 'Google Search',
          date: new Date().toISOString().split('T')[0], // Current date as YYYY-MM-DD
          type: 'google',
        };

        return result;
      });

      return {
        query,
        results,
      };
    } catch (error: unknown) {
      console.error('Error calling Google Search API:', error);

      if (axios.isAxiosError(error) && error.response) {
        console.error(`Status: ${error.response.status}`);
        console.error(`Data: ${error.response.data}`);
        throw new Error(`Google Search API error: ${error.response.status} - ${JSON.stringify(error.response.data)}`);
      } else if (error instanceof Error) {
        throw new Error(`Google Search API error: ${error.message}`);
      }
      throw new Error('An unknown Google Search API error occurred');
    }
  }
}
