import { Link } from 'react-router-dom'

function NotFoundPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-base-200">
      <div className="text-center">
        <div className="text-8xl mb-4">🐾</div>
        <h1 className="text-6xl font-bold text-primary mb-2">404</h1>
        <h2 className="text-2xl font-semibold mb-4">페이지를 찾을 수 없습니다</h2>
        <p className="text-base-content/60 mb-8">
          요청하신 페이지가 없거나 이동되었습니다.
        </p>
        <Link to="/" className="btn btn-primary">
          홈으로 돌아가기
        </Link>
      </div>
    </div>
  )
}

export default NotFoundPage
