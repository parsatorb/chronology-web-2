import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Theme } from '@/themes/types';
import { RouterOutputs } from '@/shared/types/Router.types';

export type PanelViewMode = 'window' | 'list' | 'grid';
export type MainViewType = 'panels' | 'taskEvaluation' | 'agentEvaluation';
type PanelTask = RouterOutputs['panels']['getAll'][number]['tasks'][number];

export interface WindowLayout {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface UiState {
  selectedPanelId: string | null;
  panelViewMode: PanelViewMode;
  selectedTask: string | null; // New field for selected task
  testMode: boolean;
  theme: Theme;
  activeMainView: MainViewType; // New field for active main view
  windowLayouts: Record<string, Record<string, WindowLayout>>; // panelId -> taskId -> layout
}

const getInitialState = (): UiState => {
  const storedPanelViewMode = localStorage.getItem('panelViewMode');
  const storedTheme = localStorage.getItem('theme');
  const storedTestMode = localStorage.getItem('testMode');
  const storedWindowLayouts = localStorage.getItem('windowLayouts');

  return {
    selectedPanelId: null,
    panelViewMode: (storedPanelViewMode as PanelViewMode) || 'list', // Default to list view
    selectedTask: null, // Initialize selectedTask
    testMode: storedTestMode === 'true', // Convert string to boolean
    theme: storedTheme as Theme || 'black', // Default to light theme if not set
    activeMainView: 'panels', // Default to panels view
    windowLayouts: storedWindowLayouts ? JSON.parse(storedWindowLayouts) : {},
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
      state.activeMainView = 'panels'; // When a panel is selected, show panels view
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
    selectTask: (state, action: PayloadAction<PanelTask>) => {
      state.selectedTask = action.payload.task.id;
      state.selectedPanelId = action.payload.panelId
      state.activeMainView = 'panels'; // When a task is selected, show panels view
    },
    deselectTasks: (state) => {
      state.selectedTask = null;
      state.selectedPanelId = null;
    },
    setActiveMainView: (state, action: PayloadAction<MainViewType>) => {
      state.activeMainView = action.payload;
    },
    unselectTaskIfDeleted: (state, action: PayloadAction<string>) => {
      if (state.selectedTask === action.payload) {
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
  },
});

export const { selectPanel, setPanelViewMode, toggleTestMode, setTheme, selectTask, deselectTasks, setActiveMainView, unselectTaskIfDeleted, setWindowLayout, deleteWindowLayoutForTask } = uiSlice.actions;
export default uiSlice.reducer;
