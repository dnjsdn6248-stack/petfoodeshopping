import { Link } from 'react-router-dom'

function Footer() {
  return (
    <footer className="footer footer-center p-10 bg-base-200 text-base-content mt-auto">
      <div>
        <p className="text-2xl font-bold text-primary">🐾 펫푸드샵</p>
        <p className="text-sm text-base-content/60">우리 아이를 위한 최고의 먹거리</p>
      </div>
      <nav className="flex flex-wrap justify-center gap-4 text-sm">
        <Link to="/" className="link link-hover">홈</Link>
        <Link to="/products" className="link link-hover">전체 상품</Link>
        <Link to="/orders" className="link link-hover">주문 내역</Link>
        <Link to="/reviews" className="link link-hover">리뷰 관리</Link>
        <Link to="/profile" className="link link-hover">마이페이지</Link>
      </nav>
      <p className="text-xs text-base-content/40">© 2024 펫푸드샵. All rights reserved.</p>
    </footer>
  )
}

export default Footer
