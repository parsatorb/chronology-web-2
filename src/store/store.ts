import { configureStore } from '@reduxjs/toolkit'
import { polymarketApi } from './features/polymarket/polymarketApiSlice'
import { telemetryApi } from './features/telemetry/telemetrySlice' // Import telemetryApi
import uiReducer from './features/ui/uiSlice' // Import the new uiSlice

export const store = configureStore({
  reducer: {
    [polymarketApi.reducerPath]: polymarketApi.reducer,
    [telemetryApi.reducerPath]: telemetryApi.reducer, // Add telemetryApi reducer
    ui: uiReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      polymarketApi.middleware,
      telemetryApi.middleware // Add telemetryApi middleware
    ),
});

// Subscribe to store changes and save relevant UI state to localStorage
store.subscribe(() => {
  const uiState = store.getState().ui;
  localStorage.setItem('panelViewMode', uiState.panelViewMode);
  localStorage.setItem('theme', uiState.theme);
  localStorage.setItem('testMode', String(uiState.testMode)); // Convert boolean to string
  localStorage.setItem('windowLayouts', JSON.stringify(uiState.windowLayouts));
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
