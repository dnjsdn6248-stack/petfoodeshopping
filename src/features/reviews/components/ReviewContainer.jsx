import { useState, useEffect, useCallback } from 'react'
import { useGetProductReviewsQuery } from '../reviewsApiSlice.js'
import { mockProductReviews } from '../../../mocks/data.js'
import ReviewSummary from './ReviewSummary.jsx'
import ReviewFilter from './ReviewFilter.jsx'
import ReviewCard from './ReviewCard.jsx'
import { useDebounce } from '../../../hooks/useDebounce.js'

// ─── 인라인 SVG 아이콘 ────────────────────────────────────────────────
function XIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

function ChevronLeftIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
    >
      <polyline points="15 18 9 12 15 6" />
    </svg>
  )
}

function ChevronRightIcon({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  )
}

// ─── 라이트박스 모달 ──────────────────────────────────────────────────
function PhotoLightbox({ photos, initialIndex, onClose }) {
  const [current, setCurrent] = useState(initialIndex)

  const goPrev = useCallback(() => setCurrent((i) => (i - 1 + photos.length) % photos.length), [photos.length])
  const goNext = useCallback(() => setCurrent((i) => (i + 1) % photos.length), [photos.length])

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') goPrev()
      if (e.key === 'ArrowRight') goNext()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, goPrev, goNext])

  // 배경 스크롤 잠금
  useEffect(() => {
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = '' }
  }, [])

  const item = photos[current]

  return (
    <div
      className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center"
      onClick={onClose}
    >
      {/* 닫기 버튼 */}
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 text-white/80 hover:text-white transition-colors z-10"
        aria-label="닫기"
      >
        <XIcon size={24} />
      </button>

      {/* 카운터 */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 text-white/70 text-sm">
        {current + 1} / {photos.length}
      </div>

      {/* 이전 버튼 */}
      {photos.length > 1 && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); goPrev() }}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-white/70 hover:text-white bg-black/30 hover:bg-black/50 rounded-full p-2 transition-all z-10"
          aria-label="이전 사진"
        >
          <ChevronLeftIcon size={22} />
        </button>
      )}

      {/* 메인 이미지 */}
      <div
        className="max-w-[90vw] max-h-[85vh] flex flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={item.url}
          alt={`리뷰 사진 ${current + 1}`}
          className="max-w-full max-h-[75vh] object-contain rounded-lg"
        />
        {/* 리뷰어 정보 */}
        {item.review && (
          <div className="text-white/80 text-sm text-center">
            <span className="font-semibold">{item.review.userName}</span>
            {item.review.petInfo && (
              <span className="ml-2 text-white/60">🐾 {item.review.petInfo}</span>
            )}
          </div>
        )}
      </div>

      {/* 다음 버튼 */}
      {photos.length > 1 && (
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); goNext() }}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-white/70 hover:text-white bg-black/30 hover:bg-black/50 rounded-full p-2 transition-all z-10"
          aria-label="다음 사진"
        >
          <ChevronRightIcon size={22} />
        </button>
      )}

      {/* 썸네일 스트립 */}
      {photos.length > 1 && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-1.5">
          {photos.map((p, idx) => (
            <button
              key={idx}
              type="button"
              onClick={(e) => { e.stopPropagation(); setCurrent(idx) }}
              className={`w-10 h-10 rounded overflow-hidden border-2 transition-all ${
                idx === current ? 'border-white opacity-100' : 'border-transparent opacity-50 hover:opacity-80'
              }`}
            >
              <img src={p.url} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── 클라이언트 사이드 필터/검색 ────────────────────────────────────
function applyClientFilters(reviews, filter, search) {
  let result = [...reviews]

  if (filter === 'photo') {
    result = result.filter((r) => r.photos && r.photos.length > 0)
  } else if (filter === 'month') {
    // 한 달 사용기: reviewText 50자 이상
    result = result.filter((r) => r.reviewText && r.reviewText.length >= 50)
  } else if (filter === 'high') {
    result = result.filter((r) => r.rating >= 4)
  }

  if (search) {
    const q = search.toLowerCase()
    result = result.filter(
      (r) =>
        r.reviewText?.toLowerCase().includes(q) ||
        r.summary?.toLowerCase().includes(q) ||
        r.petInfo?.toLowerCase().includes(q) ||
        Object.values(r.survey || {}).some((v) => v?.toLowerCase().includes(q))
    )
  }

  return result
}

const LIMIT = 5

/**
 * ReviewContainer
 * - 상품 리뷰 전체 섹션 조합
 * - Props: productId (number)
 */
function ReviewContainer({ productId }) {
  const [sort, setSort] = useState('best')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [accumulatedReviews, setAccumulatedReviews] = useState([])
  const [lightbox, setLightbox] = useState(null) // { photos, index }

  const debouncedSearch = useDebounce(search, 300)

  // sort 변경 시 페이지 리셋
  useEffect(() => {
    setPage(1)
    setAccumulatedReviews([])
  }, [sort])

  // filter/search 변경 시 페이지 리셋 (서버 데이터 기준 재필터)
  useEffect(() => {
    setPage(1)
  }, [filter, debouncedSearch])

  const { data, isFetching, isError } = useGetProductReviewsQuery({
    productId,
    sort,
    page,
    limit: LIMIT,
  })

  // 페이지 누적 (더 보기 방식)
  useEffect(() => {
    if (!data?.reviews) return
    if (page === 1) {
      setAccumulatedReviews(data.reviews)
    } else {
      setAccumulatedReviews((prev) => {
        const existingIds = new Set(prev.map((r) => r.id))
        const newOnes = data.reviews.filter((r) => !existingIds.has(r.id))
        return [...prev, ...newOnes]
      })
    }
  }, [data, page])

  // 전체 리뷰 목록 (클라이언트 필터용)
  const allReviews = mockProductReviews[productId] || []

  // 클라이언트 필터 + 검색 적용
  const filteredReviews = applyClientFilters(
    // 필터/검색이 있으면 전체 데이터에서 적용, 없으면 누적된 서버 데이터 사용
    filter !== 'all' || debouncedSearch ? allReviews : accumulatedReviews,
    filter,
    debouncedSearch
  )

  // 서버 정렬 적용 (필터/검색 시에도 동일 정렬 유지)
  const sortedFiltered = (() => {
    if (filter === 'all' && !debouncedSearch) return filteredReviews
    const copy = [...filteredReviews]
    if (sort === 'best') copy.sort((a, b) => b.helpCount - a.helpCount)
    else if (sort === 'newest') copy.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    else if (sort === 'rating_desc') copy.sort((a, b) => b.rating - a.rating)
    else if (sort === 'rating_asc') copy.sort((a, b) => a.rating - b.rating)
    return copy
  })()

  const displayReviews = sortedFiltered
  const hasMore = filter === 'all' && !debouncedSearch && data?.hasMore

  function handlePhotoClick(url, photos) {
    const idx = photos.findIndex((p) => p.url === url)
    setLightbox({ photos, index: idx >= 0 ? idx : 0 })
  }

  if (isError) {
    return (
      <div className="text-center py-12 text-gray-400 text-sm">
        리뷰를 불러오는 데 실패했습니다.
      </div>
    )
  }

  return (
    <section className="mt-8">
      <h2 className="text-lg font-bold text-gray-900 mb-5">
        구매 후기
        <span className="ml-2 text-blue-600 font-normal text-base">
          {allReviews.length.toLocaleString()}
        </span>
      </h2>

      {/* ── 리뷰 요약 ── */}
      {allReviews.length > 0 && (
        <ReviewSummary allReviews={allReviews} onPhotoClick={handlePhotoClick} />
      )}

      {/* ── 필터 ── */}
      <ReviewFilter
        sort={sort}
        onSortChange={(v) => setSort(v)}
        search={search}
        onSearchChange={(v) => setSearch(v)}
        filter={filter}
        onFilterChange={(v) => setFilter(v)}
        totalCount={displayReviews.length}
      />

      {/* ── 리뷰 목록 ── */}
      {displayReviews.length === 0 && !isFetching ? (
        <div className="text-center py-16">
          <p className="text-4xl mb-3">🔍</p>
          <p className="text-sm text-gray-500">
            {debouncedSearch || filter !== 'all'
              ? '검색 조건에 맞는 리뷰가 없습니다.'
              : '아직 작성된 리뷰가 없습니다.'}
          </p>
        </div>
      ) : (
        <>
          <div>
            {displayReviews.map((review) => (
              <ReviewCard
                key={review.id}
                review={review}
                onPhotoClick={handlePhotoClick}
              />
            ))}
          </div>

          {/* 로딩 스켈레톤 */}
          {isFetching && (
            <div className="space-y-4 mt-4">
              {[1, 2].map((i) => (
                <div key={i} className="animate-pulse py-4 border-b border-gray-100">
                  <div className="flex gap-3 mb-3">
                    <div className="w-9 h-9 rounded-full bg-gray-200" />
                    <div className="flex-1">
                      <div className="h-3 bg-gray-200 rounded w-24 mb-2" />
                      <div className="h-3 bg-gray-200 rounded w-32" />
                    </div>
                  </div>
                  <div className="h-3 bg-gray-200 rounded w-full mb-2" />
                  <div className="h-3 bg-gray-200 rounded w-4/5" />
                </div>
              ))}
            </div>
          )}

          {/* 더 보기 버튼 */}
          {hasMore && !isFetching && (
            <div className="mt-6 text-center">
              <button
                type="button"
                onClick={() => setPage((p) => p + 1)}
                className="px-8 py-2.5 text-sm font-medium text-gray-700 border border-gray-300 rounded-full hover:border-gray-500 hover:bg-gray-50 transition-all"
              >
                리뷰 더 보기
              </button>
            </div>
          )}
        </>
      )}

      {/* 라이트박스 */}
      {lightbox && (
        <PhotoLightbox
          photos={lightbox.photos}
          initialIndex={lightbox.index}
          onClose={() => setLightbox(null)}
        />
      )}
    </section>
  )
}

export default ReviewContainer
