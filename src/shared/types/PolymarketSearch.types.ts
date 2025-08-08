/**
 * Polymarket API Type Definitions
 */

/**
 * Represents a market within an event
 */
export interface SearchMarket {
  /** Unique slug identifier for the market */
  slug: string;
  /** The question being asked in this market */
  question: string;
  /** Title for grouped items (can be empty string) */
  groupItemTitle: string;
  /** Array of possible outcomes (typically ["Yes", "No"]) */
  outcomes: string[]
  /** Current prices for each outcome (as strings, e.g., ["0.8", "0.2"]) */
  outcomePrices: string[];
  /** Last traded price */
  lastTradePrice: number;
  /** Best ask price */
  bestAsk: number;
  /** Best bid price */
  bestBid: number;
  /** Spread between best ask and best bid */
  spread: number;
  /** Whether the market is closed */
  closed: boolean;
  /** Whether the market is archived */
  archived: boolean;
}

/**
 * Represents a prediction market event
 */
export interface SearchEvent {
  /** Unique identifier for the event */
  id: string;
  /** URL to the event's image */
  image: string;
  /** Title of the event */
  title: string;
  /** URL-friendly slug for the event */
  slug: string;
  /** Whether negative risk is enabled */
  negRisk?: boolean;
  /** Whether the event is currently active */
  active: boolean;
  /** Whether the event is closed */
  closed: boolean;
  /** Whether the event is archived */
  archived: boolean;
  /** ISO timestamp when the event started */
  startDate: string;
  /** ISO timestamp when the event ends */
  endDate: string;
  /** Array of markets within this event */
  markets: SearchMarket[];
  /** Whether the event has ended */
  ended: boolean;
}

/**
 * Response from the Polymarket search API
 */
export interface PolymarketSearchResponse {
  /** Array of events matching the search */
  events: SearchEvent[];
  /** Whether there are more results available */
  hasMore: boolean;
}

/**
 * Search parameters for the Polymarket API
 */
export interface SearchParams {
  /** Search query string */
  query: string;
  /** Filter by event status */
  eventsStatus?: 'active' | 'resolved';
}
