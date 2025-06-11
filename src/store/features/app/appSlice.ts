import { createSlice, PayloadAction } from '@reduxjs/toolkit'
import { Theme } from '@/themes/types'

interface AppState {
  testMode: boolean
  theme: Theme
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
    setTheme: (state, action: PayloadAction<Theme>) => {
      state.theme = action.payload
    },
  },
})

export const { toggleTestMode, setTheme } = appSlice.actions
export default appSlice.reducer
