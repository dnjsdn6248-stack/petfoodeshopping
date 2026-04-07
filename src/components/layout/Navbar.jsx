import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { useLogoutMutation } from '../../features/auth/authApiSlice.js'
import { selectCurrentUser, selectIsAuthenticated } from '../../features/auth/authSlice.js'
import { selectCartCount } from '../../features/cart/cartSlice.js'

function Navbar() {
  const navigate = useNavigate()
  const user = useSelector(selectCurrentUser)
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const cartCount = useSelector(selectCartCount)
  const [logout] = useLogoutMutation()

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }

  return (
    <div className="navbar bg-base-100 shadow-sm sticky top-0 z-50">
      <div className="container mx-auto px-4">
        {/* 로고 */}
        <div className="flex-1">
          <Link to="/" className="btn btn-ghost text-xl font-bold text-primary">
            🐾 펫푸드샵
          </Link>
        </div>

        {/* 네비게이션 링크 (데스크탑) */}
        <div className="hidden md:flex flex-none gap-2 items-center">
          <Link to="/products" className="btn btn-ghost btn-sm">
            전체 상품
          </Link>

          {/* 장바구니 */}
          <Link to="/cart" className="btn btn-ghost btn-sm">
            <div className="indicator">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              {cartCount > 0 && (
                <span className="badge badge-xs badge-primary indicator-item">{cartCount}</span>
              )}
            </div>
            장바구니
          </Link>

          {isAuthenticated ? (
            <div className="dropdown dropdown-end">
              <div tabIndex={0} role="button" className="btn btn-ghost btn-sm gap-2">
                <div className="avatar placeholder">
                  <div className="bg-primary text-primary-content rounded-full w-7">
                    <span className="text-xs">{user?.name?.[0] ?? 'U'}</span>
                  </div>
                </div>
                {user?.name}
              </div>
              <ul tabIndex={0} className="menu menu-sm dropdown-content mt-3 z-[1] p-2 shadow bg-base-100 rounded-box w-40">
                <li><Link to="/orders">주문 내역</Link></li>
                <li><Link to="/reviews">리뷰 관리</Link></li>
                <li><Link to="/profile">마이페이지</Link></li>
                <li><button onClick={handleLogout}>로그아웃</button></li>
              </ul>
            </div>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm">
              로그인
            </Link>
          )}
        </div>

        {/* 모바일 메뉴 */}
        <div className="flex md:hidden gap-2 items-center">
          <Link to="/cart" className="btn btn-ghost btn-sm">
            <div className="indicator">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              {cartCount > 0 && (
                <span className="badge badge-xs badge-primary indicator-item">{cartCount}</span>
              )}
            </div>
          </Link>
          <div className="dropdown dropdown-end">
            <div tabIndex={0} role="button" className="btn btn-ghost btn-sm">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </div>
            <ul tabIndex={0} className="menu menu-sm dropdown-content mt-3 z-[1] p-2 shadow bg-base-100 rounded-box w-40">
              <li><Link to="/products">전체 상품</Link></li>
              {isAuthenticated ? (
                <>
                  <li><Link to="/orders">주문 내역</Link></li>
                  <li><Link to="/reviews">리뷰 관리</Link></li>
                  <li><Link to="/profile">마이페이지</Link></li>
                  <li><button onClick={handleLogout}>로그아웃</button></li>
                </>
              ) : (
                <li><Link to="/login">로그인</Link></li>
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}

export default Navbar
