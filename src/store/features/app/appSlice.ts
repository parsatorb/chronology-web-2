import { createSlice } from '@reduxjs/toolkit'

interface AppState {
  testMode: boolean
  theme: 'light' | 'dark'
}

const initialState: AppState = {
  testMode: false,
  theme: window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
}

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    toggleTestMode: (state) => {
      state.testMode = !state.testMode
    },
    toggleTheme: (state) => {
      state.theme = state.theme === 'light' ? 'dark' : 'light'
    },
  },
})

export const { toggleTestMode, toggleTheme } = appSlice.actions
export default appSlice.reducer
