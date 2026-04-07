/**
 * 개발용 목 API — 백엔드 없이 실행 가능
 * OAuth2 + /auth/refresh + 주문 취소 시뮬레이션 포함
 */
import { mockProducts, mockOrders, mockUser, mockProductReviews } from '../mocks/data.js'

// 목 세션 상태 (메모리에만 유지, JS 스토리지 저장 금지)
let mockSession = {
  isLoggedIn: false,
  user: null,
  refreshToken: null,
  orders: [...mockOrders],
  reviews: [],
}

// 딜레이 시뮬레이션
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export const mockBaseQuery = async (args) => {
  const url = typeof args === 'string' ? args : args?.url ?? ''
  const method = args?.method ?? 'GET'
  const body = args?.body ?? null

  await delay(300) // 네트워크 딜레이 시뮬레이션

  // ─── 인증 ───────────────────────────────────────────────
  // POST /auth/login
  if (url === '/auth/login' && method === 'POST') {
    const { email, password } = body ?? {}
    if (email === 'test@test.com' && password === 'test1234') {
      mockSession.isLoggedIn = true
      mockSession.user = { ...mockUser, email }
      mockSession.refreshToken = 'mock_refresh_token'
      return { data: { user: mockSession.user } }
    }
    return { error: { status: 401, data: { message: '이메일 또는 비밀번호가 올바르지 않습니다.' } } }
  }

  // POST /auth/logout
  if (url === '/auth/logout' && method === 'POST') {
    mockSession.isLoggedIn = false
    mockSession.user = null
    mockSession.refreshToken = null
    return { data: { message: '로그아웃 되었습니다.' } }
  }

  // GET /auth/me
  if (url === '/auth/me' && method === 'GET') {
    if (mockSession.isLoggedIn && mockSession.user) {
      return { data: mockSession.user }
    }
    return { error: { status: 401, data: { message: '인증이 필요합니다.' } } }
  }

  // POST /auth/refresh
  if (url === '/auth/refresh' && method === 'POST') {
    if (mockSession.refreshToken) {
      mockSession.isLoggedIn = true
      return { data: { message: '토큰이 갱신되었습니다.' } }
    }
    return { error: { status: 401, data: { message: '리프레시 토큰이 만료되었습니다.' } } }
  }

  // OAuth2 목업 처리 (mock 전용)
  if (url.startsWith('/oauth2/mock') && method === 'POST') {
    const { provider, code } = body ?? {}
    if (code && code.startsWith('mock_')) {
      mockSession.isLoggedIn = true
      mockSession.user = {
        ...mockUser,
        name: `${provider} 사용자`,
        email: `${provider}_user@example.com`,
        provider,
      }
      mockSession.refreshToken = 'mock_refresh_token'
      return { data: { user: mockSession.user } }
    }
    return { error: { status: 400, data: { message: 'OAuth2 인증 실패' } } }
  }

  // ─── 상품 리뷰 목록 (반드시 /products 일반 핸들러보다 먼저 위치) ──────
  // GET /products/:id/reviews
  if (url.match(/^\/products\/\d+\/reviews/) && method === 'GET') {
    const productId = parseInt(url.split('/products/')[1].split('/reviews')[0])
    const urlObj = new URL(url, 'http://localhost')
    const sort = urlObj.searchParams.get('sort') || 'best'
    const page = parseInt(urlObj.searchParams.get('page') || '1')
    const limit = parseInt(urlObj.searchParams.get('limit') || '5')

    let reviews = [...(mockProductReviews[productId] || [])]

    if (sort === 'best') {
      reviews.sort((a, b) => b.helpCount - a.helpCount)
    } else if (sort === 'newest') {
      reviews.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    } else if (sort === 'rating_desc') {
      reviews.sort((a, b) => b.rating - a.rating || new Date(b.createdAt) - new Date(a.createdAt))
    } else if (sort === 'rating_asc') {
      reviews.sort((a, b) => a.rating - b.rating || new Date(b.createdAt) - new Date(a.createdAt))
    }

    const total = reviews.length
    const start = (page - 1) * limit
    const paged = reviews.slice(start, start + limit)

    return { data: { reviews: paged, total, page, limit, hasMore: start + limit < total } }
  }

  // ─── 상품 ───────────────────────────────────────────────
  // GET /products
  if (url.startsWith('/products') && method === 'GET') {
    const urlObj = new URL(url, 'http://localhost')
    const id = urlObj.pathname.split('/products/')[1]

    if (id) {
      const product = mockProducts.find((p) => p.id === parseInt(id))
      if (product) return { data: product }
      return { error: { status: 404, data: { message: '상품을 찾을 수 없습니다.' } } }
    }

    const category = urlObj.searchParams.get('category') || 'all'
    const search = urlObj.searchParams.get('search') || ''
    const sort = urlObj.searchParams.get('sort') || 'default'

    let filtered = [...mockProducts]

    if (category && category !== 'all') {
      filtered = filtered.filter((p) => p.category === category)
    }

    if (search) {
      const q = search.toLowerCase()
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q),
      )
    }

    if (sort === 'price_asc') {
      filtered.sort((a, b) => a.price - b.price)
    } else if (sort === 'price_desc') {
      filtered.sort((a, b) => b.price - a.price)
    } else if (sort === 'rating') {
      filtered.sort((a, b) => b.rating - a.rating)
    } else if (sort === 'review') {
      filtered.sort((a, b) => b.reviewCount - a.reviewCount)
    }

    return { data: { products: filtered, total: filtered.length } }
  }

  // ─── 주문 ───────────────────────────────────────────────
  // GET /orders
  if (url === '/orders' && method === 'GET') {
    if (!mockSession.isLoggedIn) {
      return { error: { status: 401, data: { message: '인증이 필요합니다.' } } }
    }
    return { data: { orders: mockSession.orders } }
  }

  // GET /orders/:id
  if (url.startsWith('/orders/') && method === 'GET') {
    if (!mockSession.isLoggedIn) {
      return { error: { status: 401, data: { message: '인증이 필요합니다.' } } }
    }
    const orderId = url.split('/orders/')[1]
    const order = mockSession.orders.find((o) => o.id === orderId)
    if (order) return { data: order }
    return { error: { status: 404, data: { message: '주문을 찾을 수 없습니다.' } } }
  }

  // POST /orders
  if (url === '/orders' && method === 'POST') {
    if (!mockSession.isLoggedIn) {
      return { error: { status: 401, data: { message: '인증이 필요합니다.' } } }
    }
    const { items, address, paymentMethod } = body ?? {}
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
    const deliveryFee = subtotal >= 30000 ? 0 : 3000
    const newOrder = {
      id: `ORD-${Date.now()}`,
      createdAt: new Date().toISOString(),
      status: '결제완료',
      items,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      address,
      paymentMethod,
      trackingNumber: null,
      deliverySteps: ['주문접수', '결제완료', '상품준비중', '배송중', '배송완료'],
      currentStep: 1,
    }
    mockSession.orders = [newOrder, ...mockSession.orders]
    return { data: newOrder }
  }

  // DELETE /orders/:id (주문 취소)
  if (url.startsWith('/orders/') && method === 'DELETE') {
    if (!mockSession.isLoggedIn) {
      return { error: { status: 401, data: { message: '인증이 필요합니다.' } } }
    }
    const orderId = url.split('/orders/')[1]
    const order = mockSession.orders.find((o) => o.id === orderId)
    if (!order) {
      return { error: { status: 404, data: { message: '주문을 찾을 수 없습니다.' } } }
    }
    // 주문 취소는 '결제완료' 상태에서만 허용
    if (order.status !== '결제완료') {
      return { error: { status: 400, data: { message: '결제완료 상태의 주문만 취소할 수 있습니다.' } } }
    }
    mockSession.orders = mockSession.orders.map((o) =>
      o.id === orderId ? { ...o, status: '주문취소' } : o,
    )
    return { data: { message: '주문이 취소되었습니다.' } }
  }

  // ─── 리뷰 ───────────────────────────────────────────────
  // GET /reviews/me
  if (url === '/reviews/me' && method === 'GET') {
    if (!mockSession.isLoggedIn) {
      return { error: { status: 401, data: { message: '인증이 필요합니다.' } } }
    }
    return { data: { reviews: mockSession.reviews } }
  }

  // POST /reviews
  if (url === '/reviews' && method === 'POST') {
    if (!mockSession.isLoggedIn) {
      return { error: { status: 401, data: { message: '인증이 필요합니다.' } } }
    }
    const { productId, rating, survey, serviceRating, reviewText, photos, summary } = body ?? {}
    if (!rating || rating < 1 || rating > 5) {
      return { error: { status: 400, data: { message: '별점은 필수 입력입니다.' } } }
    }
    const newReview = {
      id: `REV-${Date.now()}`,
      createdAt: new Date().toISOString(),
      productId,
      rating,
      survey: survey ?? {},
      serviceRating: serviceRating ?? null,
      reviewText: reviewText ?? '',
      photos: photos ?? [],
      summary: summary ?? '',
      helpCount: 0,
    }
    mockSession.reviews = [newReview, ...mockSession.reviews]
    return { data: newReview }
  }

  // PUT /reviews/:id
  if (url.startsWith('/reviews/') && method === 'PUT') {
    if (!mockSession.isLoggedIn) {
      return { error: { status: 401, data: { message: '인증이 필요합니다.' } } }
    }
    const reviewId = url.split('/reviews/')[1]
    mockSession.reviews = mockSession.reviews.map((r) =>
      r.id === reviewId ? { ...r, ...body, updatedAt: new Date().toISOString() } : r,
    )
    const updated = mockSession.reviews.find((r) => r.id === reviewId)
    return updated
      ? { data: updated }
      : { error: { status: 404, data: { message: '리뷰를 찾을 수 없습니다.' } } }
  }

  // DELETE /reviews/:id
  if (url.startsWith('/reviews/') && method === 'DELETE') {
    if (!mockSession.isLoggedIn) {
      return { error: { status: 401, data: { message: '인증이 필요합니다.' } } }
    }
    const reviewId = url.split('/reviews/')[1]
    mockSession.reviews = mockSession.reviews.filter((r) => r.id !== reviewId)
    return { data: { message: '리뷰가 삭제되었습니다.' } }
  }

  return { error: { status: 404, data: { message: '요청한 API를 찾을 수 없습니다.' } } }
}
