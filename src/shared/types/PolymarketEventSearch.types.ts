/**
 * Type definitions for the Polymarket Event Search Tool
 */

export interface PolymarketEventSearchParams {
  /** Limit query results */
  limit?: number;
  
  /** Pagination offset */
  offset?: number;
  
  /** Key to sort by */
  order?: 'volume' | 'liquidity' | 'startDate' | 'endDate' | 'createdAt' | 'updatedAt';
  
  /** Sort direction, defaults to true, requires the order parameter */
  ascending?: boolean;
  
  /** ID of a single event to query, can be used multiple times to fetch multiple events */
  id?: number | number[];
  
  /** Slug of a single event to query, can be used multiple times to fetch multiple events */
  slug?: string | string[];
  
  /** Filter by archived status */
  archived?: boolean;
  
  /** Filter by active status */
  active?: boolean;
  
  /** Filter by closed status */
  closed?: boolean;
  
  /** Filter by minimum liquidity */
  liquidity_min?: number;
  
  /** Filter by maximum liquidity */
  liquidity_max?: number;
  
  /** Filter by minimum volume */
  volume_min?: number;
  
  /** Filter by maximum volume */
  volume_max?: number;
  
  /** Filter by minimum start date (ISO 8601 format) */
  start_date_min?: string;
  
  /** Filter by maximum start date (ISO 8601 format) */
  start_date_max?: string;
  
  /** Filter by minimum end date (ISO 8601 format) */
  end_date_min?: string;
  
  /** Filter by maximum end date (ISO 8601 format) */
  end_date_max?: string;
  
  /** Filter by tag labels */
  tag?: string | string[];
  
  /** Filter by tag ID */
  tag_id?: number | number[];
  
  /** Include events with related tags, requires the tag_id parameter */
  related_tags?: boolean;
  
  /** Filter by tag slug */
  tag_slug?: string | string[];
}

export interface PolymarketMarket {
  id: string;
  question: string;
  conditionId: string;
  slug: string;
  resolutionSource: string;
  endDate: string;
  category: string;
  liquidity: string;
  startDate: string;
  fee: string;
  image: string;
  icon: string;
  description: string;
  outcomes: string;
  outcomePrices: string;
  volume: string;
  active: boolean;
  marketType: string;
  closed: boolean;
  marketMakerAddress: string;
  updatedBy: number;
  createdAt: string;
  updatedAt: string;
  closedTime?: string;
  wideFormat: boolean;
  new: boolean;
  sentDiscord: boolean;
  featured: boolean;
  submitted_by: string;
  twitterCardLocation?: string;
  twitterCardLastRefreshed?: string;
  twitterCardLastValidated?: string;
  archived: boolean;
  resolvedBy?: string;
  restricted: boolean;
  volumeNum: number;
  liquidityNum: number;
  endDateIso: string;
  startDateIso: string;
  hasReviewedDates: boolean;
  readyForCron: boolean;
  volume24hr: number;
  volume1wk: number;
  volume1mo: number;
  volume1yr: number;
  clobTokenIds: string;
  fpmmLive: boolean;
  volume1wkAmm: number;
  volume1moAmm: number;
  volume1yrAmm: number;
  volume1wkClob: number;
  volume1moClob: number;
  volume1yrClob: number;
  creator: string;
  ready: boolean;
  funded: boolean;
  cyom: boolean;
  competitive: number;
  pagerDutyNotificationEnabled: boolean;
  approved: boolean;
  rewardsMinSize: number;
  rewardsMaxSpread: number;
  spread: number;
  oneDayPriceChange: number;
  oneHourPriceChange: number;
  oneWeekPriceChange: number;
  oneMonthPriceChange: number;
  oneYearPriceChange: number;
  lastTradePrice: number;
  bestBid: number;
  bestAsk: number;
  clearBookOnStart: boolean;
  manualActivation: boolean;
  negRiskOther: boolean;
  umaResolutionStatuses: string;
  pendingDeployment: boolean;
  deploying: boolean;
  rfqEnabled: boolean;
}

export interface PolymarketSeries {
  id: string;
  ticker: string;
  slug: string;
  title: string;
  seriesType: string;
  recurrence: string;
  description?: string;
  image?: string;
  icon?: string;
  layout: string;
  active: boolean;
  closed: boolean;
  archived: boolean;
  new: boolean;
  featured: boolean;
  restricted: boolean;
  publishedAt: string;
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
  commentsEnabled: boolean;
  competitive: string;
  volume24hr: number;
  volume?: number;
  liquidity?: number;
  startDate: string;
  commentCount: number;
}

export interface PolymarketTag {
  id: string;
  label: string;
  slug: string;
  forceShow: boolean;
  updatedAt: string;
}

export interface PolymarketEvent {
  id: string;
  ticker: string;
  slug: string;
  title: string;
  description: string;
  resolutionSource: string;
  startDate: string;
  creationDate: string;
  endDate: string;
  image: string;
  icon: string;
  active: boolean;
  closed: boolean;
  archived: boolean;
  new: boolean;
  featured: boolean;
  restricted: boolean;
  liquidity: number;
  volume: number;
  openInterest: number;
  sortBy: string;
  category: string;
  published_at: string;
  createdAt: string;
  updatedAt: string;
  competitive: number;
  volume24hr: number;
  volume1wk: number;
  volume1mo: number;
  volume1yr: number;
  liquidityAmm: number;
  liquidityClob: number;
  commentCount: number;
  markets: PolymarketMarket[];
  series: PolymarketSeries[];
  tags: PolymarketTag[];
  cyom: boolean;
  closedTime: string;
  showAllOutcomes: boolean;
  showMarketImages: boolean;
  enableNegRisk: boolean;
  seriesSlug: string;
  negRiskAugmented: boolean;
  pendingDeployment: boolean;
  deploying: boolean;
}

export interface PolymarketApiResponse {
  success: boolean;
  data: PolymarketEvent[];
  total: number;
  params: PolymarketEventSearchParams;
  error?: string;
}
