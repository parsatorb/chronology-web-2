import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { PolymarketEvent, PolymarketEventSearchParams } from '@/shared/types/PolymarketEventSearch.types';

export const polymarketApi = createApi({
  reducerPath: 'polymarketApi',
  baseQuery: fetchBaseQuery({ baseUrl: 'http://localhost:5174/api/polymarket' }),
  endpoints: (builder) => ({
    getNewestPolymarketEvents: builder.query<PolymarketEvent[], PolymarketEventSearchParams>({
      query: (params) => ({
        url: '/newest',
        params,
      }),
    }),
    getTrendingPolymarketEvents: builder.query<PolymarketEvent[], PolymarketEventSearchParams>({
      query: (params) => ({
        url: '/trending',
        params,
      }),
    }),
  }),
});

export const { useGetNewestPolymarketEventsQuery, useGetTrendingPolymarketEventsQuery } = polymarketApi;
