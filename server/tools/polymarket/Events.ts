import BaseTool from '../base';
import { PolymarketEventSearchParams, PolymarketEvent, PolymarketApiResponse } from '@server/shared/types/PolymarketEventSearch.types';
import { parseErrorMessage } from '@server/utils';

/**
 * Tool for searching events using the Polymarket Gamma API
 */
class PolymarketEventSearchTool extends BaseTool {
  private readonly baseUrl: string = 'https://gamma-api.polymarket.com';

  constructor(config = {}) {
    super(config);
    this.name = 'PolymarketEventSearchTool';
    this.description = 'Filter events from Polymarket using the Gamma API';
  }

  /**
   * Execute the event search with the given parameters
   * @param params - Search parameters for filtering events
   * @returns Promise containing the search results
   */
  async execute(params: PolymarketEventSearchParams = {}): Promise<PolymarketApiResponse> {
    try {
      const url = this.buildSearchUrl(params);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status} - ${response.statusText}`);
      }
      console.log(`PolymarketEventSearchTool: Fetched events from ${url}`);
      const data: PolymarketEvent[] = await response.json();
      console.log(`PolymarketEventSearchTool: Received `, data);
      
      return {
        success: true,
        data,
        total: data.length,
        params: params
      };
    } catch (error) {
      return {
        success: false,
        error: parseErrorMessage(error) + ' -- at PolymarketEventSearchTool.execute',
        data: [],
        total: 0,
        params: params
      };
    }
  }

  /**
   * Build the search URL with query parameters
   * @param params - Search parameters
   * @returns Complete URL with query string
   */
  private buildSearchUrl(params: PolymarketEventSearchParams): string {
    const url = new URL('/events', this.baseUrl);
    
    // Add query parameters
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        if (Array.isArray(value)) {
          // Handle array parameters (like multiple IDs or slugs)
          value.forEach(item => url.searchParams.append(key, String(item)));
        } else {
          url.searchParams.append(key, String(value));
        }
      }
    });

    return url.toString();
  }

  /**
   * Get the parameter schema for the tool
   * @returns JSON schema describing the available parameters
   */
  getParameterSchema(): object {
    return {
      type: 'object',
      properties: {
        limit: {
          type: 'integer',
          description: 'Limit query results',
          minimum: 1,
          maximum: 1000
        },
        offset: {
          type: 'integer',
          description: 'Pagination offset',
          minimum: 0
        },
        order: {
          type: 'string',
          description: 'Key to sort by',
          enum: ['volume', 'liquidity', 'startDate', 'endDate', 'createdAt', 'updatedAt']
        },
        ascending: {
          type: 'boolean',
          description: 'Sort direction, defaults to true, requires the order parameter'
        },
        id: {
          oneOf: [
            { type: 'integer' },
            { type: 'array', items: { type: 'integer' } }
          ],
          description: 'ID of a single event to query, can be used multiple times to fetch multiple events'
        },
        slug: {
          oneOf: [
            { type: 'string' },
            { type: 'array', items: { type: 'string' } }
          ],
          description: 'Slug of a single event to query, can be used multiple times to fetch multiple events'
        },
        archived: {
          type: 'boolean',
          description: 'Filter by archived status'
        },
        active: {
          type: 'boolean',
          description: 'Filter by active status'
        },
        closed: {
          type: 'boolean',
          description: 'Filter by closed status'
        },
        liquidity_min: {
          type: 'number',
          description: 'Filter by minimum liquidity',
          minimum: 0
        },
        liquidity_max: {
          type: 'number',
          description: 'Filter by maximum liquidity',
          minimum: 0
        },
        volume_min: {
          type: 'number',
          description: 'Filter by minimum volume',
          minimum: 0
        },
        volume_max: {
          type: 'number',
          description: 'Filter by maximum volume',
          minimum: 0
        },
        start_date_min: {
          type: 'string',
          format: 'date-time',
          description: 'Filter by minimum start date (ISO 8601 format)'
        },
        start_date_max: {
          type: 'string',
          format: 'date-time',
          description: 'Filter by maximum start date (ISO 8601 format)'
        },
        end_date_min: {
          type: 'string',
          format: 'date-time',
          description: 'Filter by minimum end date (ISO 8601 format)'
        },
        end_date_max: {
          type: 'string',
          format: 'date-time',
          description: 'Filter by maximum end date (ISO 8601 format)'
        },
        tag: {
          oneOf: [
            { type: 'string' },
            { type: 'array', items: { type: 'string' } }
          ],
          description: 'Filter by tag labels'
        },
        tag_id: {
          oneOf: [
            { type: 'integer' },
            { type: 'array', items: { type: 'integer' } }
          ],
          description: 'Filter by tag ID'
        },
        related_tags: {
          type: 'boolean',
          description: 'Include events with related tags, requires the tag_id parameter'
        },
        tag_slug: {
          oneOf: [
            { type: 'string' },
            { type: 'array', items: { type: 'string' } }
          ],
          description: 'Filter by tag slug'
        }
      },
      additionalProperties: false
    };
  }

  /**
   * Helper method to search for active events with minimum volume
   * @param minVolume - Minimum volume threshold
   * @param params - Additional search parameters
   */
  async searchActiveEvents(minVolume: number = 1000, params: Omit<PolymarketEventSearchParams, 'active' | 'volume_min'> = {}) {
    return this.execute({
      ...params,
      active: true,
      closed: false,
      volume_min: minVolume
    });
  }

  /**
   * Helper method to search for events by date range
   * @param startDate - Start date for the range
   * @param endDate - End date for the range
   * @param params - Additional search parameters
   */
  async searchByDateRange(
    startDate: string, 
    endDate: string, 
    params: Omit<PolymarketEventSearchParams, 'start_date_min' | 'start_date_max'> = {}
  ) {
    return this.execute({
      ...params,
      start_date_min: startDate,
      start_date_max: endDate
    });
  }
}

export default PolymarketEventSearchTool;