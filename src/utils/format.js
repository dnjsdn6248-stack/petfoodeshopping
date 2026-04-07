/**
 * 원화 표기 포맷 유틸리티
 */
const priceFormatter = new Intl.NumberFormat('ko-KR')

export function formatPrice(price) {
  return `${priceFormatter.format(price)}원`
}

/**
 * 날짜 포맷 유틸리티
 */
export function formatDate(dateString) {
  const date = new Date(dateString)
  return new Intl.DateTimeFormat('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

/**
 * 할인율 계산 유틸리티
 */
export function calcDiscountRate(originalPrice, salePrice) {
  if (!originalPrice || originalPrice <= salePrice) return 0
  return Math.round(((originalPrice - salePrice) / originalPrice) * 100)
}

/**
 * 배송비 계산 (3만원 이상 무료, 미만 3,000원)
 */
export const FREE_DELIVERY_THRESHOLD = 30000
export const DELIVERY_FEE = 3000

export function calcDeliveryFee(subtotal) {
  return subtotal >= FREE_DELIVERY_THRESHOLD ? 0 : DELIVERY_FEE
}
