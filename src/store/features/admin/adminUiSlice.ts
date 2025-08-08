import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface AdminUiState {
  metricType: string;
  range: [string, string];
  activePage: string;
  rangeSetDate: string | null;
  selectedAgentId: string | null;
}

const getInitialState = (): AdminUiState => {
  const storedMetricType = localStorage.getItem('adminMetricType');
  const storedRange = localStorage.getItem('adminRange');
  const storedActivePage = localStorage.getItem('adminActivePage');
  const storedRangeSetDate = localStorage.getItem('adminRangeSetDate');
  const storedSelectedAgentId = localStorage.getItem('adminSelectedAgentId');

  const defaultRange: [string, string] = [
    new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    new Date().toISOString(),
  ];

  let range: [string, string] = defaultRange;
  if (storedRange && storedRangeSetDate) {
    const today = new Date().toISOString().split('T')[0];
    if (storedRangeSetDate === today) {
      range = JSON.parse(storedRange);
    }
  }

  return {
    metricType: storedMetricType || 'Absolute Difference',
    range,
    activePage: storedActivePage || 'Multi-Agent Comparison',
    rangeSetDate: storedRangeSetDate,
    selectedAgentId: storedSelectedAgentId || null,
  };
};

const initialState: AdminUiState = getInitialState();

const adminUiSlice = createSlice({
  name: 'adminUi',
  initialState,
  reducers: {
    setMetricType: (state, action: PayloadAction<string>) => {
      state.metricType = action.payload;
      localStorage.setItem('adminMetricType', action.payload);
    },
    setRange: (state, action: PayloadAction<[Date, Date]>) => {
      const newRange: [string, string] = [
        action.payload[0].toISOString(),
        action.payload[1].toISOString(),
      ];
      state.range = newRange;
      state.rangeSetDate = new Date().toISOString().split('T')[0];
      localStorage.setItem('adminRange', JSON.stringify(newRange));
      localStorage.setItem('adminRangeSetDate', state.rangeSetDate);
    },
    setActivePage: (state, action: PayloadAction<string>) => {
      state.activePage = action.payload;
      localStorage.setItem('adminActivePage', action.payload);
    },
    setSelectedAgentId: (state, action: PayloadAction<string>) => {
      state.selectedAgentId = action.payload;
      localStorage.setItem('adminSelectedAgentId', action.payload);
    },
  },
});

export const {
  setMetricType,
  setRange,
  setActivePage,
  setSelectedAgentId,
} = adminUiSlice.actions;
export default adminUiSlice.reducer;
