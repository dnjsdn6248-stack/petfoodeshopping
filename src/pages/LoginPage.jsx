import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useLoginMutation, useLoginWithOAuth2Mutation } from '../features/auth/authApiSlice.js'
import { generateOAuth2State, saveOAuth2State, buildOAuth2AuthorizationUrl } from '../utils/oauth2.js'

const IS_MOCK =
  !import.meta.env.VITE_OAUTH2_ENABLED ||
  import.meta.env.VITE_OAUTH2_ENABLED === 'false'

const socialProviders = [
  { id: 'google', label: 'Google로 계속하기', bg: 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50', icon: '🔵' },
  { id: 'meta', label: 'Meta로 계속하기', bg: 'bg-blue-600 text-white hover:bg-blue-700', icon: '📘' },
  { id: 'instagram', label: 'Instagram으로 계속하기', bg: 'bg-gradient-to-r from-purple-500 to-pink-500 text-white hover:opacity-90', icon: '📷' },
]

function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from || '/'

  const [email, setEmail] = useState('test@test.com')
  const [password, setPassword] = useState('test1234')
  const [loginError, setLoginError] = useState('')

  const [login, { isLoading }] = useLoginMutation()
  const [loginWithOAuth2, { isLoading: oauthLoading }] = useLoginWithOAuth2Mutation()

  const handleEmailLogin = async (e) => {
    e.preventDefault()
    setLoginError('')
    try {
      await login({ email, password }).unwrap()
      navigate(from, { replace: true })
    } catch (err) {
      setLoginError(err?.data?.message ?? '로그인에 실패했습니다.')
    }
  }

  const handleSocialLogin = async (provider) => {
    const state = generateOAuth2State()
    saveOAuth2State(state)

    if (IS_MOCK) {
      // 개발 목업: 직접 OAuth2 콜백으로 navigate
      navigate(`/oauth2/callback?provider=${provider}&code=mock_${provider}_${Date.now()}&state=${state}`)
    } else {
      // 프로덕션: 백엔드 인가 엔드포인트로 실제 리다이렉트
      window.location.href = buildOAuth2AuthorizationUrl(provider, state)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-base-200 px-4">
      <div className="card bg-base-100 shadow-xl w-full max-w-md">
        <div className="card-body">
          <div className="text-center mb-6">
            <div className="text-4xl mb-2">🐾</div>
            <h1 className="text-2xl font-bold">펫푸드샵 로그인</h1>
            <p className="text-base-content/50 text-sm mt-1">우리 아이를 위한 최고의 먹거리</p>
          </div>

          {/* 소셜 로그인 */}
          <div className="space-y-3 mb-6">
            {socialProviders.map((provider) => (
              <button
                key={provider.id}
                className={`btn w-full ${provider.bg} border-0 text-sm`}
                onClick={() => handleSocialLogin(provider.id)}
                disabled={oauthLoading}
              >
                <span className="mr-2">{provider.icon}</span>
                {provider.label}
              </button>
            ))}
          </div>

          <div className="divider text-xs text-base-content/40">또는 이메일로 로그인</div>

          {/* 이메일 로그인 폼 */}
          <form onSubmit={handleEmailLogin} className="space-y-4">
            <div className="form-control">
              <label className="label"><span className="label-text">이메일</span></label>
              <input
                type="email"
                className="input input-bordered"
                placeholder="test@test.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div className="form-control">
              <label className="label"><span className="label-text">비밀번호</span></label>
              <input
                type="password"
                className="input input-bordered"
                placeholder="비밀번호 입력"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            {loginError && (
              <div className="alert alert-error py-2 text-sm">
                <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {loginError}
              </div>
            )}

            <button
              type="submit"
              className={`btn btn-primary w-full ${isLoading ? 'loading' : ''}`}
              disabled={isLoading}
            >
              {isLoading ? '로그인 중...' : '로그인'}
            </button>
          </form>

          {IS_MOCK && (
            <div className="alert alert-info mt-4 py-2 text-xs">
              <span>🧪 목업 모드: test@test.com / test1234</span>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default LoginPage
