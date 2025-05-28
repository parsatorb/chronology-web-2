import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'

export interface ForecastArticle {
  title: string
  date: string
  url: string
  id: string
  text: string
  source_domain?: string
}

export interface ForecastRequest {
  question: string
  start_date: string
  end_date: string
  top_k: number
}

export interface ForecastResponse {
  question: string
  forecast: number[]
  search_result: {
    results: ForecastArticle[]
  }
}

export const forecastApi = createApi({
  reducerPath: 'forecastApi',
  baseQuery: fetchBaseQuery({ baseUrl: 'http://localhost:5174/api' }),
  endpoints: (builder) => ({
    getForecast: builder.mutation<ForecastResponse, ForecastRequest>({
      query: (body) => ({
        url: '/forecast/v2',
        method: 'POST',
        body,
      }),
    }),
  }),
})

export const { useGetForecastMutation } = forecastApi
export default forecastApi.reducer
