import { useGetMeQuery } from '../features/auth/authApiSlice.js'

/**
 * AuthInitializer
 * 앱 최초 로드 시 /auth/me 호출 → 유효한 HttpOnly 쿠키가 있으면 Redux 인증 상태 복원
 * 인증 상태 확정 전 FOUC(Flash of Unauthenticated Content) 방지
 */
function AuthInitializer({ children }) {
  const { isLoading } = useGetMeQuery()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-base-200">
        <div className="flex flex-col items-center gap-4">
          <span className="loading loading-spinner loading-lg text-primary"></span>
          <p className="text-base-content/60">잠시만 기다려 주세요...</p>
        </div>
      </div>
    )
  }

  return children
}

export default AuthInitializer
