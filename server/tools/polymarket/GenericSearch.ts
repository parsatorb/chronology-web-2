
import BaseTool from '../base';
import { parseErrorMessage } from '@server/utils';
import type {
  SearchParams,
  PolymarketSearchResponse
} from '@server/shared/types/PolymarketSearch.types';
/**
 * Tool for searching Polymarket events using their API. Returns top 6 events matching the query.
 * Supports filtering by event status (active, resolved).
 * 
 * TODO: Find an api which returns more than 6 results, or paginate results.
 */
export default class PolymarketGenericSearchTool extends BaseTool {
    baseUrl: any;
    constructor(config: any = {}) {
        super(config);
        this.name = 'PolymarketGenericSearchTool';
        this.description = 'Search for a Polymarket event using a query string. Returns top 6 events matching the query. Supports filtering by event status (active, resolved).';
        this.baseUrl = 'https://polymarket.com/api';
    }

    /**
     * Get the parameter schema for the tool
     * @returns {Object} - The parameter schema
     */
    getParameterSchema() {
        return {
        type: 'object',
        properties: {
            query: {
            type: 'string',
            description: 'Search query for finding events',
            required: true
            },
            eventsStatus: {
            type: 'string',
            description: 'Filter by event status',
            enum: ['active', 'resolved'],
            default: 'active'
            },
        },
        required: ['query']
        };
    }

    /**
     * Execute the search query
     * @param {Object} params - Search parameters
     * @returns {Promise<Object>} - Search results
     */
    async execute(params: SearchParams): Promise<PolymarketSearchResponse | {error: string; query?: string }> {
        const { query, eventsStatus = "active" } = params;

        if (!query) {
        throw new Error('Query parameter is required');
        }

        try {
        // Build the API URL with parameters
        const url = new URL(`${this.baseUrl}/events/global`);
        url.searchParams.append('q', query);
        
        if (eventsStatus) {
            url.searchParams.append('events_status', eventsStatus);
        }else{
            url.searchParams.append('events_status', 'active');
        }

        // Make the API request
        const response = await fetch(url.toString(), {
            method: 'GET',
            headers: {
            'Accept': 'application/json, text/plain, */*',
            'Accept-Language': 'en-US,en;q=0.9',
            }
        });

        if (!response.ok) {
            throw new Error(`API request failed with status ${response.status}`);
        }

        const data: PolymarketSearchResponse = await response.json();

        // Process and limit results if needed
        const events = data.events || [];

        // Format the response
        return {
            events: events,
            hasMore: data.hasMore || false
        };

        } catch (error) {
        return {
            error: parseErrorMessage(error) +  ' -- file: PolymarketSearchTool.execute',
            query: query
        };
        }
    }
}

module.exports = PolymarketGenericSearchTool;