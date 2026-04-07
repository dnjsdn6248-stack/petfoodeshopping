import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  user: null,       // UI 렌더링용 사용자 정보만 저장 (토큰 절대 저장 금지)
  isAuthenticated: false,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setCredentials(state, action) {
      state.user = action.payload
      state.isAuthenticated = true
    },
    clearCredentials(state) {
      state.user = null
      state.isAuthenticated = false
    },
  },
})

export const { setCredentials, clearCredentials } = authSlice.actions

export const selectCurrentUser = (state) => state.auth.user
export const selectIsAuthenticated = (state) => state.auth.isAuthenticated

export default authSlice.reducer
