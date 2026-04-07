import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { useGetProductByIdQuery } from '../features/products/productsApiSlice.js'
import { addToCart } from '../features/cart/cartSlice.js'
import { formatPrice, calcDiscountRate } from '../utils/format.js'
import ReviewContainer from '../features/reviews/components/ReviewContainer.jsx'

function ProductDetailPage() {
  const { id } = useParams()
  const dispatch = useDispatch()
  const [quantity, setQuantity] = useState(1)
  const [addedToast, setAddedToast] = useState(false)

  const { data: product, isLoading, error } = useGetProductByIdQuery(parseInt(id))

  const isSoldOut = product?.stock === 0
  const discountRate = product ? calcDiscountRate(product.originalPrice, product.price) : 0

  const handleAddToCart = () => {
    if (isSoldOut) return
    dispatch(addToCart({ ...product, quantity }))
    setAddedToast(true)
    setTimeout(() => setAddedToast(false), 2000)
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="grid md:grid-cols-2 gap-8">
          <div className="skeleton h-96 w-full rounded-xl"></div>
          <div className="space-y-4">
            <div className="skeleton h-8 w-3/4"></div>
            <div className="skeleton h-6 w-1/2"></div>
            <div className="skeleton h-24 w-full"></div>
          </div>
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-4">😿</div>
        <p className="text-base-content/50 mb-4">상품을 찾을 수 없습니다.</p>
        <Link to="/products" className="btn btn-primary">전체 상품으로</Link>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* 브레드크럼 */}
      <div className="breadcrumbs text-sm mb-6">
        <ul>
          <li><Link to="/">홈</Link></li>
          <li><Link to="/products">전체 상품</Link></li>
          <li className="text-primary">{product.name}</li>
        </ul>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* 상품 이미지 */}
        <div className="relative">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-96 object-cover rounded-xl"
          />
          {isSoldOut && (
            <div className="absolute inset-0 bg-black/50 rounded-xl flex items-center justify-center">
              <span className="badge badge-error badge-lg text-lg px-6 py-4 font-bold">품절</span>
            </div>
          )}
          {discountRate > 0 && (
            <div className="absolute top-4 right-4">
              <span className="badge badge-secondary badge-lg">{discountRate}% 할인</span>
            </div>
          )}
        </div>

        {/* 상품 정보 */}
        <div>
          <p className="text-base-content/50 text-sm mb-1">{product.brand}</p>
          <h1 className="text-2xl font-bold mb-2">{product.name}</h1>

          {/* 평점 */}
          <div className="flex items-center gap-2 mb-4">
            <div className="rating rating-sm">
              {[1,2,3,4,5].map(i => (
                <input
                  key={i}
                  type="radio"
                  className="mask mask-star-2 bg-orange-400"
                  checked={Math.round(product.rating) === i}
                  readOnly
                />
              ))}
            </div>
            <span className="text-sm text-base-content/50">
              {product.rating} ({product.reviewCount}개 리뷰)
            </span>
          </div>

          {/* 가격 */}
          <div className="mb-6">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-bold text-primary">{formatPrice(product.price)}</span>
              {discountRate > 0 && (
                <span className="text-lg text-base-content/40 line-through">{formatPrice(product.originalPrice)}</span>
              )}
            </div>
            {discountRate > 0 && (
              <span className="text-error text-sm font-semibold">{discountRate}% 절약</span>
            )}
          </div>

          {/* 상품 정보 */}
          <div className="bg-base-200 rounded-xl p-4 mb-6 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-base-content/60">중량/용량</span>
              <span className="font-medium">{product.weight}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-base-content/60">재고</span>
              <span className={`font-medium ${isSoldOut ? 'text-error' : 'text-success'}`}>
                {isSoldOut ? '품절' : `${product.stock}개`}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-base-content/60">배송</span>
              <span className="font-medium">3만원 이상 무료배송</span>
            </div>
          </div>

          {/* 수량 선택 */}
          {!isSoldOut && (
            <div className="flex items-center gap-4 mb-6">
              <span className="text-sm font-medium">수량</span>
              <div className="join">
                <button
                  className="btn btn-sm join-item"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                >
                  -
                </button>
                <span className="join-item btn btn-sm btn-ghost no-animation w-12">{quantity}</span>
                <button
                  className="btn btn-sm join-item"
                  onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  disabled={quantity >= product.stock}
                >
                  +
                </button>
              </div>
              <span className="text-sm text-base-content/50">최대 {product.stock}개</span>
            </div>
          )}

          {/* 합계 */}
          {!isSoldOut && (
            <div className="flex justify-between items-center mb-4 bg-base-200 rounded-xl p-3">
              <span className="font-medium">총 금액</span>
              <span className="text-xl font-bold text-primary">
                {formatPrice(product.price * quantity)}
              </span>
            </div>
          )}

          {/* 장바구니 버튼 */}
          <button
            className={`btn btn-primary w-full ${isSoldOut ? 'btn-disabled' : ''}`}
            onClick={handleAddToCart}
            disabled={isSoldOut}
          >
            {isSoldOut ? '품절된 상품입니다' : '장바구니에 담기'}
          </button>

          {addedToast && (
            <div className="alert alert-success mt-3 py-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-5 w-5" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>장바구니에 담았습니다!</span>
              <Link to="/cart" className="btn btn-sm btn-ghost">장바구니 보기</Link>
            </div>
          )}
        </div>
      </div>

      {/* 상품 설명 */}
      <div className="mt-12">
        <h2 className="text-xl font-bold mb-4">상품 설명</h2>
        <div className="bg-base-200 rounded-xl p-6">
          <p className="text-base-content/80 leading-relaxed">{product.description}</p>
        </div>
      </div>

      {/* 구매 후기 */}
      <div className="mt-12 border-t border-gray-200 pt-10">
        <ReviewContainer productId={product.id} />
      </div>
    </div>
  )
}

export default ProductDetailPage
