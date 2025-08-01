import { configureStore } from '@reduxjs/toolkit';
import { polymarketApi } from './features/polymarket/polymarketApiSlice';
import { telemetryApi } from './features/telemetry/telemetrySlice';
import uiReducer from './features/ui/uiSlice';
import adminUiReducer from './features/admin/adminUiSlice';

export const store = configureStore({
  reducer: {
    [polymarketApi.reducerPath]: polymarketApi.reducer,
    [telemetryApi.reducerPath]: telemetryApi.reducer,
    ui: uiReducer,
    adminUi: adminUiReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      polymarketApi.middleware,
      telemetryApi.middleware,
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
