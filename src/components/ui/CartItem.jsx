import { useDispatch } from 'react-redux'
import { removeFromCart, updateQuantity } from '../../features/cart/cartSlice.js'
import { formatPrice } from '../../utils/format.js'

function CartItem({ item }) {
  const dispatch = useDispatch()

  const handleQuantityChange = (newQty) => {
    dispatch(updateQuantity({ id: item.id, quantity: newQty }))
  }

  const handleRemove = () => {
    dispatch(removeFromCart(item.id))
  }

  return (
    <div className="flex gap-4 py-4 border-b border-base-200 last:border-0">
      <img
        src={item.image}
        alt={item.name}
        className="w-20 h-20 object-cover rounded-lg flex-shrink-0"
      />
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm line-clamp-2">{item.name}</p>
        <p className="text-primary font-bold mt-1">{formatPrice(item.price)}</p>
        <div className="flex items-center gap-2 mt-2">
          <div className="join">
            <button
              className="btn btn-xs join-item"
              onClick={() => handleQuantityChange(item.quantity - 1)}
              disabled={item.quantity <= 1}
            >
              -
            </button>
            <span className="join-item btn btn-xs btn-ghost no-animation">{item.quantity}</span>
            <button
              className="btn btn-xs join-item"
              onClick={() => handleQuantityChange(item.quantity + 1)}
              disabled={item.quantity >= item.stock}
            >
              +
            </button>
          </div>
          <span className="text-xs text-base-content/40">재고: {item.stock}개</span>
        </div>
      </div>
      <div className="flex flex-col items-end justify-between flex-shrink-0">
        <button
          className="btn btn-ghost btn-xs text-error"
          onClick={handleRemove}
        >
          ✕
        </button>
        <span className="font-bold text-sm">
          {formatPrice(item.price * item.quantity)}
        </span>
      </div>
    </div>
  )
}

export default CartItem
