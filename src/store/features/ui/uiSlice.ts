import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Theme } from '@/themes/types';
import { RouterOutputs } from '@/shared/types/Router.types';
import { Articles } from '@/components/charts/ForecastChart';

export type PanelViewMode = 'window' | 'list' | 'grid';
type Task = RouterOutputs['tasks']['getAll'][number];

export interface WindowLayout {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface UiState {
  selectedPanelId: string | null;
  panelViewMode: PanelViewMode;
  selectedTask: Task | null; // New field for selected task
  testMode: boolean;
  theme: Theme;
  windowLayouts: Record<string, Record<string, WindowLayout>>; // panelId -> taskId -> layout
  sidebarOpen: boolean;
  hoveredArticles: Articles[];
  hoveredChartValues: { date: string; forecastValue?: number; historicalPrice?: number } | null;
}

const getInitialState = (): UiState => {
  const storedPanelViewMode = localStorage.getItem('panelViewMode');
  const storedTheme = localStorage.getItem('theme');
  const storedTestMode = localStorage.getItem('testMode');
  const storedWindowLayouts = localStorage.getItem('windowLayouts');
  const storedSidebarOpen = localStorage.getItem('sidebarOpen');

  return {
    selectedPanelId: null,
    panelViewMode: (storedPanelViewMode as PanelViewMode) || 'list', // Default to list view
    selectedTask: null, // Initialize selectedTask
    testMode: storedTestMode === 'true', // Convert string to boolean
    theme: storedTheme as Theme || 'black', // Default to light theme if not set
    windowLayouts: storedWindowLayouts ? JSON.parse(storedWindowLayouts) : {},
    sidebarOpen: storedSidebarOpen === null ? false : JSON.parse(storedSidebarOpen),
    hoveredArticles: [],
    hoveredChartValues: null,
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
      localStorage.setItem('panelViewMode', action.payload);
    },
    toggleTestMode: (state) => {
      state.testMode = !state.testMode;
      localStorage.setItem('testMode', String(state.testMode));
    },
    setTheme: (state, action: PayloadAction<Theme>) => {
      state.theme = action.payload;
      localStorage.setItem('theme', action.payload);
    },
    selectTask: (state, action: PayloadAction<Task>) => {
      state.selectedTask = action.payload;
    },
    deselectTasks: (state) => {
      state.selectedTask = null;
    },
    unselectTaskIfDeleted: (state, action: PayloadAction<string>) => {
      if (state.selectedTask?.id === action.payload) {
        state.selectedTask = null;
      }
    },
    setWindowLayout: (state, action: PayloadAction<{ panelId: string; taskId: string; layout: WindowLayout }>) => {
      const { panelId, taskId, layout } = action.payload;
      if (!state.windowLayouts[panelId]) {
        state.windowLayouts[panelId] = {};
      }
      state.windowLayouts[panelId][taskId] = layout;
      localStorage.setItem('windowLayouts', JSON.stringify(state.windowLayouts));
    },
    deleteWindowLayoutForTask: (state, action: PayloadAction<{ panelId: string; taskId: string }>) => {
      const { panelId, taskId } = action.payload;
      if (state.windowLayouts[panelId]) {
        delete state.windowLayouts[panelId][taskId];
        if (Object.keys(state.windowLayouts[panelId]).length === 0) {
          delete state.windowLayouts[panelId];
        }
        localStorage.setItem('windowLayouts', JSON.stringify(state.windowLayouts));
      }
    },
    setHoveredData: (state, action: PayloadAction<{ articles: Articles[], values: { date: string; forecastValue?: number; historicalPrice?: number } | null }>) => {
      state.hoveredArticles = action.payload.articles;
      state.hoveredChartValues = action.payload.values;
    },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.sidebarOpen = action.payload;
    },
  },
});

export const { selectPanel, setPanelViewMode, toggleTestMode, setTheme, selectTask, deselectTasks, unselectTaskIfDeleted, setWindowLayout, deleteWindowLayoutForTask, setHoveredData, setSidebarOpen } = uiSlice.actions;
export default uiSlice.reducer;
