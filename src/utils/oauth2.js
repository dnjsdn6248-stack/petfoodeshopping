/**
 * OAuth2 소셜 로그인 유틸리티
 * state는 CSRF 방지용 임시 nonce (인증 토큰 아님)
 * sessionStorage 허용: 인증 흐름 중 임시 저장, 즉시 삭제
 */

/**
 * 암호학적으로 안전한 state 생성
 */
export function generateOAuth2State() {
  const array = new Uint8Array(32)
  crypto.getRandomValues(array)
  return btoa(String.fromCharCode(...array))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '')
}

/**
 * sessionStorage에 state 저장
 * ✅ state는 CSRF 방지용 임시 nonce — 인증 토큰이 아님
 */
export function saveOAuth2State(state) {
  sessionStorage.setItem('oauth2_state', state)
}

/**
 * state 검증 후 즉시 삭제 (1회용)
 * verifyOAuth2State() 호출 시 sessionStorage에서 즉시 삭제
 */
export function verifyOAuth2State(receivedState) {
  const savedState = sessionStorage.getItem('oauth2_state')
  sessionStorage.removeItem('oauth2_state') // 즉시 삭제 (재사용 금지)
  if (!savedState || savedState !== receivedState) {
    return false
  }
  return true
}

/**
 * 백엔드 OAuth2 인가 URL 생성
 * Client ID/Secret 은 백엔드 전용 — 프론트엔드에 절대 포함하지 않음
 */
export function buildOAuth2AuthorizationUrl(provider, state) {
  const apiUrl = import.meta.env.VITE_API_URL
  return `${apiUrl}/oauth2/authorization/${provider}?state=${state}`
}
