import { configureStore } from '@reduxjs/toolkit'
import { apiSlice } from '../api/apiSlice.js'
import authReducer from '../features/auth/authSlice.js'
import cartReducer from '../features/cart/cartSlice.js'

// localStorage에서 장바구니 상태 불러오기
function loadCartFromStorage() {
  try {
    const serialized = localStorage.getItem('cart')
    if (!serialized) return undefined
    return { items: JSON.parse(serialized) }
  } catch {
    return undefined
  }
}

export const store = configureStore({
  reducer: {
    [apiSlice.reducerPath]: apiSlice.reducer,
    auth: authReducer,
    cart: cartReducer,
  },
  preloadedState: {
    cart: loadCartFromStorage(),
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(apiSlice.middleware),
})

// 장바구니 상태 변경 시 localStorage에 영속화 (인증 토큰 절대 저장 금지)
store.subscribe(() => {
  try {
    const { cart } = store.getState()
    localStorage.setItem('cart', JSON.stringify(cart.items))
  } catch {}
})
