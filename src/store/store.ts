import { configureStore } from '@reduxjs/toolkit'
import tasksReducer from './features/tasks/tasksSlice'
import { forecastApi } from './features/forecast/forecastSlice'
import appReducer from './features/app/appSlice'
import { polymarketApi } from './features/polymarket/polymarketApiSlice'
import { telemetryApi } from './features/telemetry/telemetrySlice' // Import telemetryApi

export const store = configureStore({
  reducer: {
    tasks: tasksReducer,
    [forecastApi.reducerPath]: forecastApi.reducer,
    [polymarketApi.reducerPath]: polymarketApi.reducer,
    [telemetryApi.reducerPath]: telemetryApi.reducer, // Add telemetryApi reducer
    app: appReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      forecastApi.middleware,
      polymarketApi.middleware,
      telemetryApi.middleware // Add telemetryApi middleware
    ),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
