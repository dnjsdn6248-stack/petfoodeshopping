import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useLoginWithOAuth2Mutation, useGetMeQuery } from '../features/auth/authApiSlice.js'
import { verifyOAuth2State } from '../utils/oauth2.js'

const IS_MOCK =
  !import.meta.env.VITE_OAUTH2_ENABLED ||
  import.meta.env.VITE_OAUTH2_ENABLED === 'false'

/**
 * OAuth2CallbackPage
 * [6] state 검증 → /auth/me 호출 (프로덕션) 또는 목업 처리 → Redux 업데이트 → 홈으로
 * loginWithOAuth2는 목업 전용 — 프로덕션에서는 getMe만 호출
 */
function OAuth2CallbackPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const processed = useRef(false)

  const [loginWithOAuth2] = useLoginWithOAuth2Mutation()

  useEffect(() => {
    if (processed.current) return
    processed.current = true

    const state = searchParams.get('state')
    const provider = searchParams.get('provider')
    const code = searchParams.get('code')

    // state 검증 (CSRF 방지) — verifyOAuth2State() 내부에서 즉시 삭제
    if (!verifyOAuth2State(state)) {
      console.error('OAuth2 state mismatch — possible CSRF attack')
      navigate('/login')
      return
    }

    const handleCallback = async () => {
      try {
        if (IS_MOCK) {
          // 목업 모드: loginWithOAuth2로 처리
          await loginWithOAuth2({ provider, code }).unwrap()
        }
        // 프로덕션 모드: 백엔드가 이미 쿠키 설정 완료
        // → getMe는 AuthInitializer에서 이미 호출됨
        // → 여기서는 별도 처리 불필요
        navigate('/', { replace: true })
      } catch {
        navigate('/login')
      }
    }

    handleCallback()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="min-h-screen flex items-center justify-center bg-base-200">
      <div className="flex flex-col items-center gap-4">
        <span className="loading loading-spinner loading-lg text-primary"></span>
        <p className="text-base-content/60">소셜 로그인 처리 중...</p>
      </div>
    </div>
  )
}

export default OAuth2CallbackPage
