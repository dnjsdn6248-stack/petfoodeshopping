import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useGetOrdersQuery, useCancelOrderMutation } from '../features/orders/ordersApiSlice.js'
import { selectIsAuthenticated } from '../features/auth/authSlice.js'
import { formatPrice, formatDate } from '../utils/format.js'

const STATUS_BADGE = {
  '결제완료': 'badge-info',
  '상품준비중': 'badge-warning',
  '배송중': 'badge-primary',
  '배송완료': 'badge-success',
  '주문취소': 'badge-error',
}

function OrdersPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const { data, isLoading, error } = useGetOrdersQuery(undefined, { skip: !isAuthenticated })
  const [cancelOrder, { isLoading: isCanceling }] = useCancelOrderMutation()

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-4">🔒</div>
        <h2 className="text-xl font-bold mb-2">로그인이 필요합니다</h2>
        <Link to="/login" state={{ from: location.pathname }} className="btn btn-primary mt-4">
          로그인하기
        </Link>
      </div>
    )
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6">주문 내역</h1>
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="skeleton h-32 w-full rounded-xl"></div>
          ))}
        </div>
      </div>
    )
  }

  const orders = data?.orders ?? []

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">주문 내역</h1>

      {orders.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">📦</div>
          <p className="text-base-content/50 mb-4">아직 주문 내역이 없습니다.</p>
          <Link to="/products" className="btn btn-primary">쇼핑하러 가기</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div key={order.id} className="card bg-base-100 shadow">
              <div className="card-body">
                <div className="flex flex-wrap justify-between items-start gap-2">
                  <div>
                    <p className="text-xs text-base-content/50">{formatDate(order.createdAt)}</p>
                    <p className="font-mono text-sm font-medium">{order.id}</p>
                  </div>
                  <span className={`badge ${STATUS_BADGE[order.status] ?? 'badge-neutral'}`}>
                    {order.status}
                  </span>
                </div>

                {/* 주문 상품 목록 */}
                <div className="space-y-2 mt-2">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-12 h-12 object-cover rounded-lg"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm line-clamp-1">{item.name}</p>
                        <p className="text-xs text-base-content/50">{formatPrice(item.price)} × {item.quantity}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="divider my-1"></div>

                <div className="flex flex-wrap justify-between items-center gap-3">
                  <div>
                    <span className="text-sm text-base-content/60">총 결제금액 </span>
                    <span className="font-bold text-primary">{formatPrice(order.total)}</span>
                  </div>
                  <div className="flex gap-2">
                    {order.status === '결제완료' && (
                      <button
                        className={`btn btn-sm btn-outline btn-error ${isCanceling ? 'loading' : ''}`}
                        onClick={() => cancelOrder(order.id)}
                        disabled={isCanceling}
                      >
                        주문 취소
                      </button>
                    )}
                    <Link to={`/orders/${order.id}`} className="btn btn-sm btn-outline">
                      상세 보기
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default OrdersPage
