import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { selectCurrentUser, selectIsAuthenticated } from '../features/auth/authSlice.js'
import {
  useGetMyReviewsQuery,
  useDeleteReviewMutation,
} from '../features/reviews/reviewsApiSlice.js'
import { formatDate } from '../utils/format.js'
import { mockProducts } from '../mocks/data.js'

// ─── 인라인 SVG 아이콘 ────────────────────────────────────────────────
function StarIcon({ filled, size = 14 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? '#FACC15' : '#E5E7EB'}
      stroke={filled ? '#FACC15' : '#E5E7EB'}
      strokeWidth="1"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  )
}

function ThumbUpIcon({ active, size = 22 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={active ? '#0074E9' : 'none'}
      stroke={active ? '#0074E9' : '#9CA3AF'}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z" />
      <path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
    </svg>
  )
}

function ThumbDownIcon({ active, size = 22 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={active ? '#EF4444' : 'none'}
      stroke={active ? '#EF4444' : '#9CA3AF'}
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3H10z" />
      <path d="M17 2h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17" />
    </svg>
  )
}

function TrashIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  )
}

// ─── 별점 표시 컴포넌트 ───────────────────────────────────────────────
function StarDisplay({ rating, size = 14 }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <StarIcon key={i} filled={i <= rating} size={size} />
      ))}
    </div>
  )
}

// ─── 리뷰 카드 컴포넌트 ──────────────────────────────────────────────
function ReviewCard({ review, onDelete }) {
  const product = mockProducts.find((p) => p.id === review.productId)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const SURVEY_LABEL = {
    appetite: '기호성',
    digestion: '소화/배변',
    allergy: '알러지',
  }

  const surveyEntries = Object.entries(review.survey || {}).filter(([, v]) => v)

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
      {/* 상품 정보 헤더 */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100 bg-gray-50">
        {product && (
          <img
            src={product.image}
            alt={product.name}
            className="w-12 h-12 object-cover rounded-md border border-gray-200 flex-shrink-0"
          />
        )}
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-gray-800 line-clamp-1">
            {product?.name ?? '상품 정보 없음'}
          </p>
          <p className="text-xs text-gray-400 mt-0.5">{formatDate(review.createdAt)}</p>
        </div>
        <div className="flex-shrink-0">
          <StarDisplay rating={review.rating} size={13} />
        </div>
      </div>

      {/* 리뷰 내용 */}
      <div className="px-5 py-4">
        {/* 요약 */}
        {review.summary && (
          <p className="text-sm font-semibold text-gray-800 mb-2">"{review.summary}"</p>
        )}

        {/* 본문 */}
        {review.reviewText && (
          <p className="text-sm text-gray-600 leading-relaxed mb-3 line-clamp-3">
            {review.reviewText}
          </p>
        )}

        {/* 사진 미리보기 */}
        {review.photos?.length > 0 && (
          <div className="flex gap-2 mb-3 flex-wrap">
            {review.photos.slice(0, 4).map((photo, idx) => (
              <img
                key={idx}
                src={photo}
                alt={`리뷰 사진 ${idx + 1}`}
                className="w-16 h-16 object-cover rounded-md border border-gray-200"
              />
            ))}
            {review.photos.length > 4 && (
              <div className="w-16 h-16 rounded-md border border-gray-200 bg-gray-100 flex items-center justify-center text-xs text-gray-500">
                +{review.photos.length - 4}
              </div>
            )}
          </div>
        )}

        {/* 설문 응답 태그 */}
        {surveyEntries.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {surveyEntries.map(([key, value]) => (
              <span
                key={key}
                className="inline-flex items-center gap-1 text-xs bg-blue-50 text-blue-600 border border-blue-100 rounded-full px-2.5 py-0.5"
              >
                <span className="text-gray-400">{SURVEY_LABEL[key]}</span>
                <span className="font-medium">{value}</span>
              </span>
            ))}
          </div>
        )}

        {/* 서비스 평가 */}
        {review.serviceRating && (
          <div className="flex items-center gap-2 text-xs text-gray-500 mb-3">
            <span>서비스:</span>
            {review.serviceRating === 'good' ? (
              <span className="flex items-center gap-1 text-blue-600 font-medium">
                <ThumbUpIcon active size={14} /> 좋아요
              </span>
            ) : (
              <span className="flex items-center gap-1 text-red-500 font-medium">
                <ThumbDownIcon active size={14} /> 별로예요
              </span>
            )}
          </div>
        )}

        {/* 도움 수 + 삭제 버튼 */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-100">
          <span className="text-xs text-gray-400">도움이 됐어요 {review.helpCount ?? 0}명</span>
          <div className="flex gap-2">
            {!confirmDelete ? (
              <button
                onClick={() => setConfirmDelete(true)}
                className="flex items-center gap-1 text-xs text-gray-400 hover:text-red-500 transition-colors"
              >
                <TrashIcon size={13} />
                삭제
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">삭제할까요?</span>
                <button
                  onClick={() => onDelete(review.id)}
                  className="text-xs text-red-500 font-medium hover:underline"
                >
                  확인
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs text-gray-400 hover:underline"
                >
                  취소
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── 메인 리뷰 관리 페이지 ────────────────────────────────────────────
function ReviewManagePage() {
  const location = useLocation()
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const user = useSelector(selectCurrentUser)
  const { data, isLoading } = useGetMyReviewsQuery(undefined, { skip: !isAuthenticated })
  const [deleteReview] = useDeleteReviewMutation()

  // ── 비로그인 처리 ──
  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-4">🔒</div>
        <h2 className="text-xl font-bold mb-2">로그인이 필요합니다</h2>
        <Link to="/login" state={{ from: location.pathname }} className="btn btn-primary mt-4">
          로그인하기
        </Link>
      </div>
    )
  }

  const reviews = data?.reviews ?? []

  // ── 임의 랭킹 계산 (목업) ──
  const mockRanking = (1000000 + (user?.id ?? 1) * 541818).toLocaleString()
  const helpCount = reviews.reduce((sum, r) => sum + (r.helpCount ?? 0), 0)

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="max-w-2xl mx-auto px-4 py-6">

        {/* ── 리뷰관리 헤더 ── */}
        <div className="flex items-center justify-between mb-1">
          <h1 className="text-lg font-bold text-gray-800">리뷰관리</h1>
          <div className="flex items-center gap-3 text-xs text-blue-600">
            <button className="hover:underline">리뷰 운영원칙</button>
            <span className="text-gray-300">|</span>
            <button className="flex items-center gap-1 hover:underline">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="3" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                <path d="M4.93 4.93a10 10 0 0 0 0 14.14" />
              </svg>
              리뷰 설정
            </button>
          </div>
        </div>

        {/* ── 사용자 프로필 카드 ── */}
        <div className="bg-white border border-gray-200 rounded-lg mb-4 mt-3">
          <div className="flex items-center gap-4 px-5 py-5">
            {/* 아바타 */}
            <div className="w-14 h-14 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0 overflow-hidden border border-gray-300">
              {user?.profileImage ? (
                <img src={user.profileImage} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="1.5">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              )}
            </div>
            {/* 닉네임 + 통계 */}
            <div className="flex items-center gap-6 flex-1">
              <p className="font-semibold text-gray-800 text-base">
                {user?.name
                  ? `${user.name[0]}*${user.name.slice(-1)}`
                  : '익명'}
              </p>
              <div className="flex gap-6">
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-0.5">도움</p>
                  <p className="text-lg font-bold text-gray-800">{helpCount.toLocaleString()}<span className="text-xs font-normal text-gray-500 ml-0.5">명</span></p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-0.5">랭킹</p>
                  <p className="text-lg font-bold text-gray-800">{mockRanking}<span className="text-xs font-normal text-gray-500 ml-0.5">등</span></p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ── 서비스 리뷰 섹션 ── */}
        <div className="bg-white border border-gray-200 rounded-lg mb-4">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100">
            <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center">
              <span className="text-white text-xs">🚀</span>
            </div>
            <h2 className="font-bold text-gray-800 text-sm">펫푸드샵 서비스 리뷰</h2>
          </div>
          <div className="px-5 py-4">
            <p className="text-sm text-gray-600 mb-3">
              🚀로켓배송의 배송, 포장, 질문 응대 등 이 판매자의 전체적인 서비스는 어떠셨나요?
            </p>
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-600">만족도</span>
              {/* 최신 서비스 평가 표시 or 미평가 */}
              {reviews.length > 0 && reviews[0].serviceRating ? (
                <div className="flex items-center gap-2">
                  {reviews[0].serviceRating === 'good' ? (
                    <button className="flex items-center gap-1.5 px-4 py-2 rounded-full border-2 border-blue-500 bg-blue-50">
                      <ThumbUpIcon active size={20} />
                      <span className="text-sm font-medium text-blue-600">좋아요</span>
                    </button>
                  ) : (
                    <button className="flex items-center gap-1.5 px-4 py-2 rounded-full border-2 border-red-400 bg-red-50">
                      <ThumbDownIcon active size={20} />
                      <span className="text-sm font-medium text-red-500">별로예요</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button className="flex items-center gap-1.5 px-3 py-2 rounded-full border-2 border-gray-200 hover:border-blue-300 transition-colors">
                    <ThumbDownIcon size={20} />
                  </button>
                  <button className="flex items-center gap-1.5 px-3 py-2 rounded-full border-2 border-gray-200 hover:border-blue-300 transition-colors">
                    <ThumbUpIcon size={20} />
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="border-t border-gray-100 mx-5"></div>
          <div className="px-5 py-3">
            {/* 추가 리뷰 항목 placeholder */}
          </div>
        </div>

        {/* ── 작성한 리뷰 목록 ── */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-gray-800 text-sm">
              작성한 상품 리뷰 <span className="text-blue-600">{reviews.length}</span>
            </h2>
            <Link
              to="/reviews/write"
              className="flex items-center gap-1.5 text-xs text-white bg-[#0074E9] hover:bg-blue-700 px-3 py-1.5 rounded-full transition-colors font-medium"
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              리뷰 작성
            </Link>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="skeleton h-40 w-full rounded-lg"></div>
              ))}
            </div>
          ) : reviews.length === 0 ? (
            <div className="bg-white border border-gray-200 rounded-lg text-center py-14">
              <div className="text-5xl mb-3">✍️</div>
              <p className="text-gray-500 text-sm mb-1">아직 작성한 리뷰가 없습니다.</p>
              <p className="text-gray-400 text-xs mb-4">구매한 상품의 솔직한 리뷰를 남겨보세요!</p>
              <Link
                to="/reviews/write"
                className="inline-block text-sm text-white bg-[#0074E9] hover:bg-blue-700 px-5 py-2 rounded-full transition-colors font-medium"
              >
                첫 리뷰 작성하기
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {reviews.map((review) => (
                <ReviewCard
                  key={review.id}
                  review={review}
                  onDelete={(id) => deleteReview(id)}
                />
              ))}
            </div>
          )}
        </div>

        {/* ── 리뷰 작성 가이드 ── */}
        <div className="bg-gray-100 rounded-lg px-4 py-3 text-xs text-gray-500 space-y-0.5">
          <p>· 상품 품질과 관계 없는 내용은 비공개 처리될 수 있습니다.</p>
          <p>· 작성된 리뷰는 삭제 전까지 &apos;상품 리뷰&apos;에 공개됩니다.</p>
          <p>· &apos;마이쿠팡 › 리뷰 관리&apos;에서 수정 및 삭제가 가능합니다.</p>
        </div>
      </div>
    </div>
  )
}

export default ReviewManagePage
