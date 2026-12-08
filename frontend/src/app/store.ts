import { configureStore } from '@reduxjs/toolkit'

function appReducer(state: Record<string, never> = {}) {
  return state
}

export const store = configureStore({
  reducer: {
    app: appReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
