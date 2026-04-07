import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { selectCartItems, selectCartSubtotal, clearCart } from '../features/cart/cartSlice.js'
import { selectIsAuthenticated } from '../features/auth/authSlice.js'
import { useCreateOrderMutation } from '../features/orders/ordersApiSlice.js'
import { formatPrice, calcDeliveryFee } from '../utils/format.js'

// 연락처 정규식 검증
const PHONE_REGEX = /^01[0-9]-?\d{3,4}-?\d{4}$/

function validate(form) {
  const errors = {}
  if (!form.name.trim()) errors.name = '이름을 입력해 주세요.'
  if (!form.phone.trim()) {
    errors.phone = '연락처를 입력해 주세요.'
  } else if (!PHONE_REGEX.test(form.phone.replace(/-/g, ''))) {
    errors.phone = '올바른 연락처 형식이 아닙니다. (예: 010-1234-5678)'
  }
  if (!form.address.trim()) errors.address = '주소를 입력해 주세요.'
  if (!form.paymentMethod) errors.paymentMethod = '결제 수단을 선택해 주세요.'
  return errors
}

function CheckoutPage() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const items = useSelector(selectCartItems)
  const subtotal = useSelector(selectCartSubtotal)
  const deliveryFee = calcDeliveryFee(subtotal)
  const total = subtotal + deliveryFee

  const [createOrder, { isLoading }] = useCreateOrderMutation()

  const [form, setForm] = useState({
    name: '',
    phone: '',
    address: '',
    detail: '',
    paymentMethod: '',
    memo: '',
  })
  const [errors, setErrors] = useState({})

  // 비로그인 접근 시 로그인 페이지로 유도
  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-4">🔒</div>
        <h2 className="text-xl font-bold mb-2">로그인이 필요합니다</h2>
        <p className="text-base-content/50 mb-6">주문을 완료하려면 로그인해 주세요.</p>
        <Link to="/login" state={{ from: '/checkout' }} className="btn btn-primary">
          로그인하기
        </Link>
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-4">🛒</div>
        <h2 className="text-xl font-bold mb-2">장바구니가 비었습니다</h2>
        <Link to="/products" className="btn btn-primary mt-4">쇼핑하러 가기</Link>
      </div>
    )
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
    // 입력 시 해당 에러 제거
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }))
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const newErrors = validate(form)
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors)
      return
    }

    try {
      const result = await createOrder({
        items: items.map((item) => ({
          productId: item.id,
          name: item.name,
          price: item.price,
          quantity: item.quantity,
          image: item.image,
        })),
        address: {
          name: form.name,
          phone: form.phone,
          address: form.address,
          detail: form.detail,
        },
        paymentMethod: form.paymentMethod,
        memo: form.memo,
      }).unwrap()

      dispatch(clearCart())
      navigate(`/orders/${result.id}`)
    } catch (err) {
      console.error('Order failed:', err)
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">주문/결제</h1>

      <form onSubmit={handleSubmit} noValidate>
        <div className="grid md:grid-cols-3 gap-6">
          {/* 배송지 & 결제 */}
          <div className="md:col-span-2 space-y-6">
            {/* 배송지 정보 */}
            <div className="card bg-base-100 shadow">
              <div className="card-body">
                <h2 className="card-title text-base">배송지 정보</h2>

                <div className="form-control">
                  <label className="label"><span className="label-text">받는 분 이름 *</span></label>
                  <input
                    type="text"
                    name="name"
                    className={`input input-bordered ${errors.name ? 'input-error' : ''}`}
                    placeholder="홍길동"
                    value={form.name}
                    onChange={handleChange}
                  />
                  {errors.name && <label className="label"><span className="label-text-alt text-error">{errors.name}</span></label>}
                </div>

                <div className="form-control">
                  <label className="label"><span className="label-text">연락처 *</span></label>
                  <input
                    type="tel"
                    name="phone"
                    className={`input input-bordered ${errors.phone ? 'input-error' : ''}`}
                    placeholder="010-1234-5678"
                    value={form.phone}
                    onChange={handleChange}
                  />
                  {errors.phone && <label className="label"><span className="label-text-alt text-error">{errors.phone}</span></label>}
                </div>

                <div className="form-control">
                  <label className="label"><span className="label-text">주소 *</span></label>
                  <input
                    type="text"
                    name="address"
                    className={`input input-bordered ${errors.address ? 'input-error' : ''}`}
                    placeholder="서울시 강남구 테헤란로 123"
                    value={form.address}
                    onChange={handleChange}
                  />
                  {errors.address && <label className="label"><span className="label-text-alt text-error">{errors.address}</span></label>}
                </div>

                <div className="form-control">
                  <label className="label"><span className="label-text">상세 주소</span></label>
                  <input
                    type="text"
                    name="detail"
                    className="input input-bordered"
                    placeholder="동/호수"
                    value={form.detail}
                    onChange={handleChange}
                  />
                </div>

                <div className="form-control">
                  <label className="label"><span className="label-text">배송 메모</span></label>
                  <select
                    name="memo"
                    className="select select-bordered"
                    value={form.memo}
                    onChange={handleChange}
                  >
                    <option value="">선택 안 함</option>
                    <option value="문 앞에 놓아주세요">문 앞에 놓아주세요</option>
                    <option value="경비실에 맡겨주세요">경비실에 맡겨주세요</option>
                    <option value="부재 시 연락 주세요">부재 시 연락 주세요</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 결제 수단 */}
            <div className="card bg-base-100 shadow">
              <div className="card-body">
                <h2 className="card-title text-base">결제 수단 *</h2>
                {errors.paymentMethod && (
                  <p className="text-error text-sm">{errors.paymentMethod}</p>
                )}
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: 'card', label: '💳 신용/체크카드' },
                    { value: 'bank', label: '🏦 계좌이체' },
                    { value: 'kakao', label: '💛 카카오페이' },
                    { value: 'naver', label: '💚 네이버페이' },
                  ].map((opt) => (
                    <label key={opt.value} className={`flex items-center gap-3 p-3 border-2 rounded-xl cursor-pointer transition-colors ${form.paymentMethod === opt.value ? 'border-primary bg-primary/5' : 'border-base-300 hover:border-primary/50'}`}>
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={opt.value}
                        checked={form.paymentMethod === opt.value}
                        onChange={handleChange}
                        className="radio radio-primary radio-sm"
                      />
                      <span className="text-sm font-medium">{opt.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 주문 요약 */}
          <div>
            <div className="card bg-base-100 shadow sticky top-20">
              <div className="card-body">
                <h3 className="card-title text-base">주문 상품 ({items.length})</h3>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {items.map((item) => (
                    <div key={item.id} className="flex justify-between text-sm">
                      <span className="text-base-content/70 line-clamp-1 flex-1 mr-2">{item.name} x{item.quantity}</span>
                      <span className="whitespace-nowrap">{formatPrice(item.price * item.quantity)}</span>
                    </div>
                  ))}
                </div>
                <div className="divider my-1"></div>
                <div className="space-y-2 text-sm">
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
                    <span>최종 결제</span>
                    <span className="text-primary">{formatPrice(total)}</span>
                  </div>
                </div>
                <button
                  type="submit"
                  className={`btn btn-primary btn-block mt-4 ${isLoading ? 'loading' : ''}`}
                  disabled={isLoading}
                >
                  {isLoading ? '주문 처리 중...' : `${formatPrice(total)} 결제하기`}
                </button>
              </div>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}

export default CheckoutPage
