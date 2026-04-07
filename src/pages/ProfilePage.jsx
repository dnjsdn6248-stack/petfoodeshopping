import { Link, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { selectCurrentUser, selectIsAuthenticated } from '../features/auth/authSlice.js'
import { useGetOrdersQuery } from '../features/orders/ordersApiSlice.js'
import { useLogoutMutation } from '../features/auth/authApiSlice.js'
import { formatDate, formatPrice } from '../utils/format.js'
import { useNavigate } from 'react-router-dom'

function ProfilePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const user = useSelector(selectCurrentUser)
  const { data: ordersData } = useGetOrdersQuery(undefined, { skip: !isAuthenticated })
  const [logout] = useLogoutMutation()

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

  const orders = ordersData?.orders ?? []
  const recentOrders = orders.slice(0, 3)

  const orderStats = {
    total: orders.length,
    completed: orders.filter(o => o.status === '배송완료').length,
    canceled: orders.filter(o => o.status === '주문취소').length,
    totalSpent: orders
      .filter(o => o.status !== '주문취소')
      .reduce((sum, o) => sum + o.total, 0),
  }

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">마이페이지</h1>

      {/* 프로필 카드 */}
      <div className="card bg-base-100 shadow mb-6">
        <div className="card-body">
          <div className="flex items-center gap-4">
            <div className="avatar placeholder">
              <div className="bg-primary text-primary-content rounded-full w-16">
                <span className="text-2xl">{user?.name?.[0] ?? 'U'}</span>
              </div>
            </div>
            <div>
              <h2 className="text-xl font-bold">{user?.name}</h2>
              <p className="text-base-content/60 text-sm">{user?.email}</p>
              {user?.provider && (
                <span className="badge badge-sm badge-outline mt-1">
                  {user.provider} 로그인
                </span>
              )}
              <p className="text-xs text-base-content/40 mt-1">
                가입일: {user?.createdAt ? formatDate(user.createdAt) : '-'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 주문 통계 */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: '총 주문', value: `${orderStats.total}건`, color: 'text-primary' },
          { label: '배송완료', value: `${orderStats.completed}건`, color: 'text-success' },
          { label: '주문취소', value: `${orderStats.canceled}건`, color: 'text-error' },
          { label: '총 구매금액', value: formatPrice(orderStats.totalSpent), color: 'text-primary' },
        ].map((stat) => (
          <div key={stat.label} className="card bg-base-200 text-center">
            <div className="card-body p-4">
              <p className={`text-lg font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-xs text-base-content/60">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* 최근 주문 */}
      <div className="card bg-base-100 shadow mb-6">
        <div className="card-body">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold">최근 주문</h3>
            <Link to="/orders" className="btn btn-ghost btn-xs">전체 보기</Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-base-content/50 text-sm py-4 text-center">주문 내역이 없습니다.</p>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((order) => (
                <Link key={order.id} to={`/orders/${order.id}`} className="flex justify-between items-center p-2 rounded-lg hover:bg-base-200 transition-colors">
                  <div>
                    <p className="text-sm font-mono">{order.id}</p>
                    <p className="text-xs text-base-content/50">{formatDate(order.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-primary">{formatPrice(order.total)}</p>
                    <p className="text-xs text-base-content/60">{order.status}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 로그아웃 */}
      <button
        className="btn btn-outline btn-error w-full"
        onClick={handleLogout}
      >
        로그아웃
      </button>
    </div>
  )
}

export default ProfilePage
