import { configureStore } from '@reduxjs/toolkit'
import tasksReducer from './features/tasks/tasksSlice'
import { forecastApi } from './features/forecast/forecastSlice'
import appReducer from './features/app/appSlice'

export const store = configureStore({
  reducer: {
    tasks: tasksReducer,
    [forecastApi.reducerPath]: forecastApi.reducer,
    app: appReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(forecastApi.middleware),
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
