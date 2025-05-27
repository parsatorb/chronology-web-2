import { createSlice } from '@reduxjs/toolkit'

interface AppState {
  testMode: boolean
}

const initialState: AppState = {
  testMode: false,
}

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    toggleTestMode: (state) => {
      state.testMode = !state.testMode
    },
  },
})

export const { toggleTestMode } = appSlice.actions
export default appSlice.reducer
