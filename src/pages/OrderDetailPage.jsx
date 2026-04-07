import { useState } from 'react'
import { useParams, Link, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useGetOrderByIdQuery, useCancelOrderMutation } from '../features/orders/ordersApiSlice.js'
import { selectIsAuthenticated } from '../features/auth/authSlice.js'
import { formatPrice, formatDate } from '../utils/format.js'

const STEPS = ['주문접수', '결제완료', '상품준비중', '배송중', '배송완료']

const STATUS_BADGE = {
  '결제완료': 'badge-info',
  '상품준비중': 'badge-warning',
  '배송중': 'badge-primary',
  '배송완료': 'badge-success',
  '주문취소': 'badge-error',
}

function OrderDetailPage() {
  const { id } = useParams()
  const location = useLocation()
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const [showCancelModal, setShowCancelModal] = useState(false)

  const { data: order, isLoading } = useGetOrderByIdQuery(id, { skip: !isAuthenticated })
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
        <div className="skeleton h-8 w-48 mb-4"></div>
        <div className="skeleton h-64 w-full rounded-xl"></div>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <p className="text-base-content/50">주문을 찾을 수 없습니다.</p>
        <Link to="/orders" className="btn btn-primary mt-4">주문 내역으로</Link>
      </div>
    )
  }

  const handleCancel = async () => {
    await cancelOrder(order.id)
    setShowCancelModal(false)
  }

  const isCanceled = order.status === '주문취소'

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      {/* 헤더 */}
      <div className="flex items-center gap-3 mb-6">
        <Link to="/orders" className="btn btn-ghost btn-sm">← 주문 목록</Link>
        <h1 className="text-xl font-bold">주문 상세</h1>
      </div>

      {/* 주문 상태 헤더 */}
      <div className="card bg-base-100 shadow mb-4">
        <div className="card-body">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs text-base-content/50">{formatDate(order.createdAt)}</p>
              <p className="font-mono font-medium">{order.id}</p>
            </div>
            <span className={`badge badge-lg ${STATUS_BADGE[order.status] ?? 'badge-neutral'}`}>
              {order.status}
            </span>
          </div>

          {/* 배송 스텝 (취소 제외) */}
          {!isCanceled && (
            <ul className="steps steps-horizontal w-full mt-4 text-xs">
              {STEPS.map((step, idx) => (
                <li
                  key={step}
                  className={`step ${idx <= order.currentStep ? 'step-primary' : ''}`}
                >
                  {step}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* 주문 상품 */}
      <div className="card bg-base-100 shadow mb-4">
        <div className="card-body">
          <h3 className="font-bold mb-3">주문 상품</h3>
          <div className="space-y-3">
            {order.items.map((item, idx) => (
              <div key={idx} className="flex items-center gap-3">
                <img src={item.image} alt={item.name} className="w-16 h-16 object-cover rounded-lg" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{item.name}</p>
                  <p className="text-xs text-base-content/50">
                    {formatPrice(item.price)} × {item.quantity}개
                  </p>
                </div>
                <p className="font-medium text-sm">{formatPrice(item.price * item.quantity)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 배송지 정보 */}
      <div className="card bg-base-100 shadow mb-4">
        <div className="card-body">
          <h3 className="font-bold mb-3">배송지 정보</h3>
          <div className="space-y-1 text-sm">
            <p><span className="text-base-content/60 w-16 inline-block">수령인</span> {order.address.name}</p>
            <p><span className="text-base-content/60 w-16 inline-block">연락처</span> {order.address.phone}</p>
            <p><span className="text-base-content/60 w-16 inline-block">주소</span> {order.address.address} {order.address.detail}</p>
            {order.trackingNumber && (
              <p><span className="text-base-content/60 w-16 inline-block">운송장</span> {order.trackingNumber}</p>
            )}
          </div>
        </div>
      </div>

      {/* 결제 정보 */}
      <div className="card bg-base-100 shadow mb-4">
        <div className="card-body">
          <h3 className="font-bold mb-3">결제 정보</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-base-content/60">상품 금액</span>
              <span>{formatPrice(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-base-content/60">배송비</span>
              <span>{order.deliveryFee === 0 ? '무료' : formatPrice(order.deliveryFee)}</span>
            </div>
            <div className="divider my-1"></div>
            <div className="flex justify-between font-bold">
              <span>총 결제금액</span>
              <span className="text-primary text-base">{formatPrice(order.total)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* 취소 버튼 */}
      {order.status === '결제완료' && (
        <button
          className="btn btn-outline btn-error w-full"
          onClick={() => setShowCancelModal(true)}
        >
          주문 취소
        </button>
      )}

      {/* 취소 확인 모달 */}
      {showCancelModal && (
        <dialog className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg">주문을 취소하시겠습니까?</h3>
            <p className="py-4 text-base-content/70">
              주문 <span className="font-mono font-bold">{order.id}</span>을 취소합니다. 이 작업은 되돌릴 수 없습니다.
            </p>
            <div className="modal-action">
              <button className="btn btn-ghost" onClick={() => setShowCancelModal(false)}>
                돌아가기
              </button>
              <button
                className={`btn btn-error ${isCanceling ? 'loading' : ''}`}
                onClick={handleCancel}
                disabled={isCanceling}
              >
                취소 확인
              </button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={() => setShowCancelModal(false)}></div>
        </dialog>
      )}
    </div>
  )
}

export default OrderDetailPage
