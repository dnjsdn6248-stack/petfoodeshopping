import { Link } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { addToCart } from '../../features/cart/cartSlice.js'
import { formatPrice, calcDiscountRate } from '../../utils/format.js'

function ProductCard({ product }) {
  const dispatch = useDispatch()
  const discountRate = calcDiscountRate(product.originalPrice, product.price)
  const isSoldOut = product.stock === 0

  const handleAddToCart = (e) => {
    e.preventDefault()
    if (isSoldOut) return
    dispatch(addToCart({ ...product, quantity: 1 }))
  }

  return (
    <div className="card bg-base-100 shadow-md hover:shadow-lg transition-shadow duration-200">
      <Link to={`/products/${product.id}`} className="block">
        <figure className="relative">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-48 object-cover"
            loading="lazy"
          />
          {isSoldOut && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <span className="badge badge-error badge-lg text-white font-bold">품절</span>
            </div>
          )}
          {discountRate > 0 && !isSoldOut && (
            <div className="absolute top-2 right-2">
              <span className="badge badge-secondary">{discountRate}% 할인</span>
            </div>
          )}
        </figure>
      </Link>
      <div className="card-body p-4">
        <Link to={`/products/${product.id}`}>
          <p className="text-xs text-base-content/50 mb-1">{product.brand}</p>
          <h2 className="card-title text-sm font-semibold line-clamp-2 leading-snug hover:text-primary transition-colors">
            {product.name}
          </h2>
        </Link>
        <div className="flex items-center gap-1 mt-1">
          <div className="rating rating-xs">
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
          <span className="text-xs text-base-content/50">({product.reviewCount})</span>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-base font-bold text-primary">{formatPrice(product.price)}</span>
          {discountRate > 0 && (
            <span className="text-xs text-base-content/40 line-through">{formatPrice(product.originalPrice)}</span>
          )}
        </div>
        <div className="card-actions mt-2">
          <button
            className={`btn btn-sm btn-primary w-full ${isSoldOut ? 'btn-disabled' : ''}`}
            onClick={handleAddToCart}
            disabled={isSoldOut}
          >
            {isSoldOut ? '품절' : '장바구니 담기'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ProductCard
