import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

// Define interfaces for LogEntry and StateSnapshot, similar to TelemetryView or server types
interface LogEntryData {
  [key: string]: any;
}

export interface LogEntry<TData = LogEntryData, TCategory = string> {
  timestamp: number;
  data: TData;
  category: TCategory;
}

export interface TaskState {
  [key: string]: any;
}

export interface StateSnapshot<TState = TaskState> {
  timestamp: number;
  state: TState;
}

export interface TelemetryDataResponse {
  logs: LogEntry[];
  stateSnapshots: StateSnapshot[];
  message?: string; // Optional message from API
}

// The argument for the query will be the task ID string
export type TelemetryRequestArgs = string;

export const telemetryApi = createApi({
  reducerPath: 'telemetryApi',
  // @ts-ignore
  baseQuery: fetchBaseQuery({ baseUrl: import.meta.env.VITE_BACKEND_URL + '/api' }), // Assuming API is served from the same origin under /api
  tagTypes: ['Telemetry'], // Define tag types for caching and invalidation
  endpoints: (builder) => ({
    getTelemetryData: builder.query<TelemetryDataResponse, TelemetryRequestArgs>({
      query: (taskId) => `telemetry/${taskId}`, // Constructs URL like /api/telemetry/some-task-id
      // Provides tags for caching and invalidation if needed later
      providesTags: (result, error, taskId) => [{ type: 'Telemetry', id: taskId }],
    }),
  }),
});

// Export hooks for usage in functional components
export const { useGetTelemetryDataQuery } = telemetryApi;

// Export the reducer to be included in the store
export default telemetryApi.reducer;
