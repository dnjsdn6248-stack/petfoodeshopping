import { Link } from 'react-router-dom'
import { useGetProductsQuery } from '../features/products/productsApiSlice.js'
import ProductCard from '../components/ui/ProductCard.jsx'
import { categories } from '../mocks/data.js'

function HomePage() {
  const { data, isLoading } = useGetProductsQuery({})

  const featuredProducts = data?.products?.slice(0, 4) ?? []
  const newProducts = data?.products?.filter(p => p.stock > 0).slice(0, 8) ?? []

  return (
    <div className="min-h-screen">
      {/* 히어로 배너 */}
      <section className="hero min-h-64 bg-gradient-to-r from-primary/20 to-secondary/20">
        <div className="hero-content text-center flex-col py-16">
          <div className="text-6xl mb-4">🐾</div>
          <h1 className="text-4xl font-bold text-base-content">
            우리 아이를 위한<br />
            <span className="text-primary">최고의 먹거리</span>
          </h1>
          <p className="text-base-content/60 mt-4 max-w-md">
            엄선된 프리미엄 펫푸드로 반려동물의 건강과 행복을 지켜드립니다.
          </p>
          <Link to="/products" className="btn btn-primary btn-lg mt-6">
            전체 상품 보기
          </Link>
        </div>
      </section>

      {/* 카테고리 섹션 */}
      <section className="container mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold mb-6 text-center">카테고리</h2>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {categories.filter(c => c.id !== 'all').map((cat) => {
            const icons = { dry: '🌾', wet: '🥫', snack: '🍖', supplement: '💊', raw: '🥩', dental: '🦷' }
            return (
              <Link
                key={cat.id}
                to={`/products?category=${cat.id}`}
                className="card bg-base-100 shadow hover:shadow-md hover:-translate-y-1 transition-all duration-200 cursor-pointer"
              >
                <div className="card-body items-center text-center p-4">
                  <span className="text-3xl">{icons[cat.id]}</span>
                  <span className="text-xs font-medium mt-1">{cat.name}</span>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* 인기 상품 섹션 */}
      <section className="bg-base-200 py-12">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">인기 상품</h2>
            <Link to="/products?sort=rating" className="btn btn-ghost btn-sm">
              더보기 →
            </Link>
          </div>
          {isLoading ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="skeleton h-64 w-full rounded-xl"></div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 신상품 섹션 */}
      <section className="container mx-auto px-4 py-12">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold">전체 상품</h2>
          <Link to="/products" className="btn btn-ghost btn-sm">
            더보기 →
          </Link>
        </div>
        {isLoading ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="skeleton h-64 w-full rounded-xl"></div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {newProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>

      {/* 배너 */}
      <section className="bg-primary text-primary-content py-12">
        <div className="container mx-auto px-4 text-center">
          <h3 className="text-2xl font-bold mb-2">3만원 이상 구매 시 무료배송!</h3>
          <p className="text-primary-content/80">지금 바로 구매하고 무료배송 혜택을 누리세요.</p>
          <Link to="/products" className="btn btn-outline btn-primary-content mt-4 border-white text-white hover:bg-white hover:text-primary">
            쇼핑하러 가기
          </Link>
        </div>
      </section>
    </div>
  )
}

export default HomePage
