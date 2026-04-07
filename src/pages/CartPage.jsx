import { Link } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { selectCartItems, selectCartSubtotal, clearCart } from '../features/cart/cartSlice.js'
import CartItem from '../components/ui/CartItem.jsx'
import { formatPrice, calcDeliveryFee, FREE_DELIVERY_THRESHOLD } from '../utils/format.js'

function CartPage() {
  const dispatch = useDispatch()
  const items = useSelector(selectCartItems)
  const subtotal = useSelector(selectCartSubtotal)
  const deliveryFee = calcDeliveryFee(subtotal)
  const total = subtotal + deliveryFee

  // 무료배송까지 남은 금액
  const remainingForFree = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal)
  const progressPercent = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100)

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-4">🛒</div>
        <h2 className="text-xl font-bold mb-2">장바구니가 비었습니다</h2>
        <p className="text-base-content/50 mb-6">마음에 드는 상품을 담아보세요!</p>
        <Link to="/products" className="btn btn-primary">쇼핑 계속하기</Link>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold">장바구니</h1>
        <button
          className="btn btn-ghost btn-sm text-error"
          onClick={() => dispatch(clearCart())}
        >
          전체 삭제
        </button>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* 장바구니 아이템 */}
        <div className="md:col-span-2">
          {/* 무료배송 프로그레스바 */}
          <div className="bg-base-200 rounded-xl p-4 mb-4">
            {remainingForFree > 0 ? (
              <>
                <p className="text-sm text-base-content/70 mb-2">
                  <span className="text-primary font-bold">{formatPrice(remainingForFree)}</span> 더 구매하면 무료배송!
                </p>
                <progress
                  className="progress progress-primary w-full"
                  value={progressPercent}
                  max="100"
                ></progress>
              </>
            ) : (
              <div className="flex items-center gap-2 text-success">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <p className="text-sm font-semibold">🎉 무료배송 조건 달성!</p>
              </div>
            )}
          </div>

          <div className="card bg-base-100 shadow">
            <div className="card-body p-4">
              {items.map((item) => (
                <CartItem key={item.id} item={item} />
              ))}
            </div>
          </div>
        </div>

        {/* 주문 요약 */}
        <div>
          <div className="card bg-base-100 shadow sticky top-20">
            <div className="card-body">
              <h3 className="card-title text-base">주문 요약</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-base-content/60">상품 금액</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-base-content/60">배송비</span>
                  <span className={deliveryFee === 0 ? 'text-success font-medium' : ''}>
                    {deliveryFee === 0 ? '무료' : formatPrice(deliveryFee)}
                  </span>
                </div>
                <div className="divider my-1"></div>
                <div className="flex justify-between font-bold text-base">
                  <span>최종 결제 금액</span>
                  <span className="text-primary">{formatPrice(total)}</span>
                </div>
              </div>
              <Link to="/checkout" className="btn btn-primary btn-block mt-4">
                구매하기
              </Link>
              <Link to="/products" className="btn btn-ghost btn-block btn-sm">
                쇼핑 계속하기
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default CartPage
