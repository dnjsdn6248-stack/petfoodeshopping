import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useGetProductsQuery } from '../features/products/productsApiSlice.js'
import ProductCard from '../components/ui/ProductCard.jsx'
import { useDebounce } from '../hooks/useDebounce.js'
import { categories } from '../mocks/data.js'

const sortOptions = [
  { value: 'default', label: '기본 정렬' },
  { value: 'price_asc', label: '낮은 가격순' },
  { value: 'price_desc', label: '높은 가격순' },
  { value: 'rating', label: '평점순' },
  { value: 'review', label: '리뷰 많은순' },
]

function ProductsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '')
  const debouncedSearch = useDebounce(searchInput, 400)

  const category = searchParams.get('category') || 'all'
  const sort = searchParams.get('sort') || 'default'
  const search = debouncedSearch

  const { data, isLoading, isFetching } = useGetProductsQuery({ category, search, sort })

  // 검색어 변경 시 URL 파라미터 업데이트
  useEffect(() => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (debouncedSearch) {
        next.set('search', debouncedSearch)
      } else {
        next.delete('search')
      }
      return next
    })
  }, [debouncedSearch, setSearchParams])

  const handleCategoryChange = (catId) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (catId === 'all') {
        next.delete('category')
      } else {
        next.set('category', catId)
      }
      return next
    })
  }

  const handleSortChange = (e) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (e.target.value === 'default') {
        next.delete('sort')
      } else {
        next.set('sort', e.target.value)
      }
      return next
    })
  }

  const products = data?.products ?? []

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">전체 상품</h1>

      {/* 검색바 */}
      <div className="form-control mb-6">
        <div className="input-group">
          <input
            type="text"
            placeholder="상품명, 브랜드로 검색..."
            className="input input-bordered w-full"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
      </div>

      {/* 필터 & 정렬 */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        {/* 카테고리 필터 */}
        <div className="flex flex-wrap gap-2 flex-1">
          {categories.map((cat) => (
            <button
              key={cat.id}
              className={`btn btn-sm ${category === cat.id ? 'btn-primary' : 'btn-ghost border border-base-300'}`}
              onClick={() => handleCategoryChange(cat.id)}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* 정렬 */}
        <select
          className="select select-bordered select-sm w-full md:w-44"
          value={sort}
          onChange={handleSortChange}
        >
          {sortOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </div>

      {/* 결과 개수 */}
      <p className="text-sm text-base-content/50 mb-4">
        {isFetching ? '검색 중...' : `총 ${products.length}개 상품`}
      </p>

      {/* 상품 그리드 */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="skeleton h-72 w-full rounded-xl"></div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-20">
          <div className="text-6xl mb-4">🔍</div>
          <p className="text-base-content/50">검색 결과가 없습니다.</p>
          <button
            className="btn btn-ghost btn-sm mt-4"
            onClick={() => {
              setSearchInput('')
              setSearchParams({})
            }}
          >
            필터 초기화
          </button>
        </div>
      ) : (
        <div className={`grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 transition-opacity ${isFetching ? 'opacity-60' : ''}`}>
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  )
}

export default ProductsPage
