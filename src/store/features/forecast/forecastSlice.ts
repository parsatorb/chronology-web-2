import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

export interface ForecastArticle {
  title: string
  date: string
  url: string
  id: string
  text: string
  source_domain?: string
  source?: string
  content?: string
  score?: number
}

// Assumed structure based on Polymarket data and usage in the API
export interface TimeSeriesPoint {
  timestamp: number; // Unix timestamp in seconds
  price: number;     // Market price at that timestamp (typically 0-1)
  // Other fields might exist but timestamp and price are key for charting
}

export interface ForecastRequest {
  question: string;
  tokenId: string; // e.g., market ID for Polymarket
  limit?: number;   // Optional limit for the number of historical points
}

export interface ForecastPoint {
  historicalDataPoint: TimeSeriesPoint;
  forecast: string; // AI's forecast of form "Yes: 85%, No: 15%". Needs to be parsed into number, assumning yes
  search_results: {
    results: ForecastArticle[];
  };
  error?: string;
  details?: string;
  forecastParams?: { startDate: string, endDate: string };
}

export interface ForecastResponse {
  question: string;
  tokenId: string;
  forecasts: ForecastPoint[];
  message?: string; // Optional message, e.g., "No recent price history found"
}

export const forecastApi = createApi({
  reducerPath: 'forecastApi',
  baseQuery: fetchBaseQuery({ baseUrl: 'http://localhost:5174/api' }), // Ensure this base URL is correct
  endpoints: (builder) => ({
    getForecast: builder.mutation<ForecastResponse, ForecastRequest>({
      query: (body) => ({
        url: '/forecast/compare', // This endpoint is correct as per user's API file
        method: 'POST',
        body,
      }),
    }),
  }),
})

export const { useGetForecastMutation } = forecastApi
export default forecastApi.reducer
