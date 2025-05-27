import { createSlice, PayloadAction } from '@reduxjs/toolkit'

export interface Task {
  id: string
  name: string
  createdAt: string
}

interface TasksState {
  tasks: Task[]
  selectedTaskId: string | null
}

const initialState: TasksState = {
  tasks: [],
  selectedTaskId: null,
}

const tasksSlice = createSlice({
  name: 'tasks',
  initialState,
  reducers: {
    addTask: (state, action: PayloadAction<{ name: string }>) => {
      const newTask: Task = {
        id: Date.now().toString(),
        name: action.payload.name,
        createdAt: new Date().toISOString(),
      }
      state.tasks.push(newTask)
    },
    deleteTask: (state, action: PayloadAction<string>) => {
      state.tasks = state.tasks.filter(task => task.id !== action.payload)
      if (state.selectedTaskId === action.payload) {
        state.selectedTaskId = null
      }
    },
    selectTask: (state, action: PayloadAction<string | null>) => {
      state.selectedTaskId = action.payload
    },
  },
})

export const { addTask, deleteTask, selectTask } = tasksSlice.actions
export default tasksSlice.reducer
