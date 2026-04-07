import { apiSlice } from '../../api/apiSlice.js'
import { setCredentials, clearCredentials } from './authSlice.js'

export const authApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // 이메일 로그인
    login: builder.mutation({
      query: (credentials) => ({
        url: '/auth/login',
        method: 'POST',
        body: credentials,
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled
          dispatch(setCredentials(data.user))
        } catch {}
      },
      invalidatesTags: ['User'],
    }),

    // 로그아웃
    logout: builder.mutation({
      query: () => ({
        url: '/auth/logout',
        method: 'POST',
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled
          dispatch(clearCredentials())
        } catch {}
      },
      invalidatesTags: ['User', 'Order'],
    }),

    // 사용자 정보 조회 (앱 초기화 + OAuth2 콜백에서 사용)
    getMe: builder.query({
      query: () => '/auth/me',
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled
          dispatch(setCredentials(data))
        } catch {}
      },
      providesTags: ['User'],
    }),

    // OAuth2 목업 전용 (프로덕션에서는 사용 안 함, getMe만 호출)
    loginWithOAuth2: builder.mutation({
      query: ({ provider, code }) => ({
        url: '/oauth2/mock',
        method: 'POST',
        body: { provider, code },
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled
          dispatch(setCredentials(data.user))
        } catch {}
      },
      invalidatesTags: ['User'],
    }),
  }),
})

export const {
  useLoginMutation,
  useLogoutMutation,
  useGetMeQuery,
  useLoginWithOAuth2Mutation,
} = authApiSlice
