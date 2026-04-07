/**
 * 쿠키 값을 읽는 유틸리티 함수
 * XSRF-TOKEN 전용 (HttpOnly가 아닌 쿠키만 읽을 수 있음)
 * access_token / refresh_token 은 HttpOnly: true → JS 접근 불가
 */
export function getCookie(name) {
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length === 2) return parts.pop().split(';').shift()
  return null
}
