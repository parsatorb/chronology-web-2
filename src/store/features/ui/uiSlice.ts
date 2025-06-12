import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Theme } from '@/themes/types';
import { RouterOutputs } from '@/shared/types/Router.types';

export type PanelViewMode = 'window' | 'list' | 'grid';
type PanelTask = RouterOutputs['panels']['getAll'][number]['tasks'][number];


interface UiState {
  selectedPanelId: string | null;
  panelViewMode: PanelViewMode;
  selectedTask: string | null; // New field for selected task
  testMode: boolean;
  theme: Theme;
}

const getInitialState = (): UiState => {
  const storedPanelViewMode = localStorage.getItem('panelViewMode');
  const storedTheme = localStorage.getItem('theme');
  const storedTestMode = localStorage.getItem('testMode');

  return {
    selectedPanelId: null,
    panelViewMode: (storedPanelViewMode as PanelViewMode) || 'list', // Default to list view
    selectedTask: null, // Initialize selectedTask
    testMode: storedTestMode === 'true', // Convert string to boolean
    theme: (storedTheme as Theme) || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
  };
};

const initialState: UiState = getInitialState();

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    selectPanel: (
      state,
      action: PayloadAction<{
        panelId: string;
        agentId: string;
      }>
    ) => {
      state.selectedPanelId = action.payload.panelId;
    },
    setPanelViewMode: (state, action: PayloadAction<PanelViewMode>) => {
      state.panelViewMode = action.payload;
    },
    toggleTestMode: (state) => {
      state.testMode = !state.testMode;
    },
    setTheme: (state, action: PayloadAction<Theme>) => {
      state.theme = action.payload;
    },
    selectTask: (state, action: PayloadAction<PanelTask>) => {
      state.selectedTask = action.payload.task.id;
      state.selectedPanelId = action.payload.panelId
    },
  },
});

export const { selectPanel, setPanelViewMode, toggleTestMode, setTheme, selectTask } = uiSlice.actions;
export default uiSlice.reducer;
