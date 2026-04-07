import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { getCookie } from '../utils/cookie.js'
import { mockBaseQuery } from './mockBaseQuery.js'

// 프로덕션용 baseQuery (CSRF 헤더 + credentials 포함)
const realBaseQuery = fetchBaseQuery({
  baseUrl: import.meta.env.VITE_API_URL,
  prepareHeaders: (headers) => {
    // XSRF-TOKEN 만 JS에서 읽을 수 있음 (HttpOnly: false)
    // access_token / refresh_token 은 HttpOnly: true → JS 접근 불가
    const csrfToken = getCookie('XSRF-TOKEN')
    if (csrfToken) headers.set('X-XSRF-TOKEN', csrfToken)
    return headers
  },
  credentials: 'include', // HttpOnly 쿠키 자동 전송
})

/**
 * Silent Token Refresh 래퍼 (withReauth)
 * 401 응답 감지 → /auth/refresh 요청 → 원본 요청 재시도
 * /auth/refresh 자체가 401이면 순환 방지 후 로그아웃
 */
function withReauth(rawQuery) {
  return async (args, api, extraOptions) => {
    // 순환 방지: /auth/refresh 요청 자체가 401이면 루프 차단
    const requestUrl = typeof args === 'string' ? args : args?.url ?? ''
    if (requestUrl === '/auth/refresh') {
      const result = await rawQuery(args, api, extraOptions)
      if (result.error?.status === 401) {
        api.dispatch({ type: 'auth/clearCredentials' })
      }
      return result
    }

    let result = await rawQuery(args, api, extraOptions)

    if (result.error?.status === 401) {
      // 액세스 토큰 만료 → 리프레시 시도
      const refreshResult = await rawQuery(
        { url: '/auth/refresh', method: 'POST' },
        api,
        extraOptions,
      )
      if (refreshResult.data) {
        // 리프레시 성공 → 원본 요청 재시도
        result = await rawQuery(args, api, extraOptions)
      } else {
        // 리프레시 실패 → 로그아웃
        api.dispatch({ type: 'auth/clearCredentials' })
      }
    }

    return result
  }
}

// 개발/프로덕션 분기
const IS_MOCK = import.meta.env.VITE_OAUTH2_ENABLED !== 'true'
const baseQueryFn = IS_MOCK ? withReauth(mockBaseQuery) : withReauth(realBaseQuery)

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryFn,
  tagTypes: ['Product', 'Order', 'User', 'Review'],
  endpoints: () => ({}),
})
