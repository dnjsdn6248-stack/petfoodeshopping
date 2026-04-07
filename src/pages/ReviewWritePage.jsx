import { useReducer, useState, useRef } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { selectIsAuthenticated } from '../features/auth/authSlice.js'
import { useCreateReviewMutation } from '../features/reviews/reviewsApiSlice.js'

// ─── 인라인 SVG 아이콘 (별도 라이브러리 없이 인라인 SVG 사용) ───────────
function StarIcon({ filled, hovered, size = 32 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled || hovered ? '#FACC15' : 'none'}
      stroke={filled || hovered ? '#FACC15' : '#D1D5DB'}
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  )
}

function ThumbUpIcon({ active, size = 28 }) {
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

function ThumbDownIcon({ active, size = 28 }) {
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

function CameraIcon({ size = 24 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
      <circle cx="12" cy="13" r="4" />
    </svg>
  )
}

function XIcon({ size = 16 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

// ─── 펫푸드 컨텍스트 목업 상품 ───────────────────────────────────────
const MOCK_REVIEW_PRODUCT = {
  id: 13,
  name: '네츄럴발란스 유기농 연어 & 고구마 사료 3kg',
  image: 'https://images.unsplash.com/photo-1450778869180-41d0601e046e?w=100&h=100&fit=crop',
  orderId: 'ORD-2024-001',
}

// ─── 펫푸드 특화 설문 문항 ───────────────────────────────────────────
const SURVEY_QUESTIONS = [
  {
    id: 'appetite',
    question: '기호성이 어떤가요? (잘 먹나요?)',
    options: ['잘 먹어요', '보통이에요', '잘 안 먹어요'],
  },
  {
    id: 'digestion',
    question: '소화/배변 상태는 어떤가요?',
    options: ['좋아요', '보통이에요', '좋지 않아요'],
  },
  {
    id: 'allergy',
    question: '알러지 반응이 있나요?',
    options: ['없어요', '약간 있어요', '심하게 있어요'],
  },
]

const MAX_REVIEW_LENGTH = 2000
const MAX_SUMMARY_LENGTH = 30
const MAX_PHOTOS = 10

// ─── 폼 State 관리 (useReducer) ──────────────────────────────────────
const initialState = {
  rating: 0,
  survey: { appetite: '', digestion: '', allergy: '' },
  serviceRating: null, // 'good' | 'bad'
  reviewText: '',
  photos: [],        // [{ file, previewUrl }]
  summary: '',
}

function reviewReducer(state, action) {
  switch (action.type) {
    case 'SET_RATING':
      return { ...state, rating: action.payload }
    case 'SET_SURVEY':
      return { ...state, survey: { ...state.survey, ...action.payload } }
    case 'SET_SERVICE':
      return {
        ...state,
        serviceRating: state.serviceRating === action.payload ? null : action.payload,
      }
    case 'SET_TEXT':
      return { ...state, reviewText: action.payload.slice(0, MAX_REVIEW_LENGTH) }
    case 'ADD_PHOTOS': {
      const combined = [...state.photos, ...action.payload].slice(0, MAX_PHOTOS)
      return { ...state, photos: combined }
    }
    case 'REMOVE_PHOTO':
      return { ...state, photos: state.photos.filter((_, i) => i !== action.payload) }
    case 'SET_SUMMARY':
      return { ...state, summary: action.payload.slice(0, MAX_SUMMARY_LENGTH) }
    default:
      return state
  }
}

// ─── 별점 선택 컴포넌트 ───────────────────────────────────────────────
function StarRating({ value, onChange }) {
  const [hoverStar, setHoverStar] = useState(0)

  const STAR_LABELS = ['', '별로예요', '그저 그래요', '보통이에요', '만족해요', '최고예요!']

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex gap-1" onMouseLeave={() => setHoverStar(0)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            className="transition-transform hover:scale-110 active:scale-95 focus:outline-none"
            onMouseEnter={() => setHoverStar(star)}
            onClick={() => onChange(star)}
            aria-label={`${star}점`}
          >
            <StarIcon filled={star <= value} hovered={star <= hoverStar && hoverStar > 0} size={36} />
          </button>
        ))}
      </div>
      <span
        className={`text-sm font-medium transition-colors ${
          (hoverStar || value) ? 'text-yellow-500' : 'text-gray-400'
        }`}
      >
        {STAR_LABELS[hoverStar || value] || '별점을 선택해주세요 (필수)'}
      </span>
    </div>
  )
}

// ─── 메인 페이지 컴포넌트 ─────────────────────────────────────────────
function ReviewWritePage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const isAuthenticated = useSelector(selectIsAuthenticated)
  const [state, dispatch] = useReducer(reviewReducer, initialState)
  const [ratingError, setRatingError] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const fileInputRef = useRef(null)
  const [createReview, { isLoading }] = useCreateReviewMutation()

  const orderId = searchParams.get('orderId') || MOCK_REVIEW_PRODUCT.orderId

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-4">🔒</div>
        <h2 className="text-xl font-bold mb-2">로그인이 필요합니다</h2>
        <Link to="/login" state={{ from: '/reviews/write' }} className="btn btn-primary mt-4">
          로그인하기
        </Link>
      </div>
    )
  }

  // ── 사진 업로드 처리 ──────────────────────────────────────────────
  const handlePhotoSelect = (e) => {
    const files = Array.from(e.target.files || [])
    const remaining = MAX_PHOTOS - state.photos.length
    const selected = files.slice(0, remaining)

    const readers = selected.map(
      (file) =>
        new Promise((resolve) => {
          const reader = new FileReader()
          reader.onload = (ev) => resolve({ file, previewUrl: ev.target.result })
          reader.readAsDataURL(file)
        }),
    )

    Promise.all(readers).then((results) => {
      dispatch({ type: 'ADD_PHOTOS', payload: results })
    })

    // 같은 파일 재선택 가능하도록 input 초기화
    e.target.value = ''
  }

  // ── 폼 제출 처리 ─────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (state.rating === 0) {
      setRatingError(true)
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    setRatingError(false)

    try {
      await createReview({
        productId: MOCK_REVIEW_PRODUCT.id,
        orderId,
        rating: state.rating,
        survey: state.survey,
        serviceRating: state.serviceRating,
        reviewText: state.reviewText,
        photos: state.photos.map((p) => p.previewUrl), // 실제 환경에서는 FormData로 전송
        summary: state.summary,
      }).unwrap()

      setIsSubmitted(true)
    } catch (err) {
      console.error('Review submit failed:', err)
    }
  }

  // ── 제출 완료 화면 ────────────────────────────────────────────────
  if (isSubmitted) {
    return (
      <div className="container mx-auto px-4 py-20 text-center max-w-md">
        <div className="text-6xl mb-4">🎉</div>
        <h2 className="text-2xl font-bold mb-2">리뷰가 등록되었습니다!</h2>
        <p className="text-gray-500 mb-2 text-sm">리뷰 작성에 감사드립니다.</p>
        <div className="flex justify-center gap-1 mb-6">
          {[1,2,3,4,5].map(i => (
            <StarIcon key={i} filled={i <= state.rating} size={24} />
          ))}
        </div>
        <div className="flex gap-3 justify-center">
          <Link to="/reviews" className="btn btn-primary">리뷰 관리 보기</Link>
          <Link to="/products" className="btn btn-ghost">쇼핑 계속하기</Link>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      <div className="max-w-2xl mx-auto px-4 py-6">

        {/* 페이지 헤더 */}
        <div className="flex items-center gap-3 mb-6">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="text-gray-500 hover:text-gray-700"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <h1 className="text-lg font-bold text-gray-800">리뷰 작성</h1>
        </div>

        {/* ────────────────────────────────────────────────────
            섹션 1: 상품 품질 리뷰
        ──────────────────────────────────────────────────── */}
        <div className="bg-white border border-gray-200 rounded-lg mb-4">
          {/* 섹션 헤더 */}
          <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100">
            <div className="w-5 h-5 rounded-full bg-yellow-400 flex items-center justify-center">
              <span className="text-white text-xs font-bold">품</span>
            </div>
            <h2 className="font-bold text-gray-800 text-sm">상품 품질 리뷰</h2>
          </div>
          <p className="px-5 pt-3 pb-1 text-xs text-gray-500">이 상품의 품질에 대해서 얼마나 만족하시나요?</p>

          <div className="border-b border-gray-100 my-1"></div>

          {/* 상품 정보 + 별점 */}
          <div className="px-5 py-5">
            <div className="flex items-center gap-4 mb-6">
              <img
                src={MOCK_REVIEW_PRODUCT.image}
                alt={MOCK_REVIEW_PRODUCT.name}
                className="w-16 h-16 object-cover rounded-lg border border-gray-100 flex-shrink-0"
              />
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-800 leading-snug">
                  {MOCK_REVIEW_PRODUCT.name}
                </p>
                {/* 별점 선택기 */}
                <div className="mt-2">
                  <StarRating
                    value={state.rating}
                    onChange={(v) => {
                      dispatch({ type: 'SET_RATING', payload: v })
                      setRatingError(false)
                    }}
                  />
                </div>
              </div>
            </div>

            {/* 별점 미선택 에러 메시지 */}
            {ratingError && (
              <div className="mb-4 text-xs text-red-500 bg-red-50 border border-red-200 rounded px-3 py-2">
                ⚠️ 별점은 필수 항목입니다. 별점을 선택해 주세요.
              </div>
            )}

            {/* 객관식 설문 */}
            <div className="space-y-5">
              {SURVEY_QUESTIONS.map((q) => (
                <div key={q.id}>
                  <p className="text-sm font-semibold text-gray-700 mb-2">{q.question}</p>
                  <div className="space-y-1.5">
                    {q.options.map((opt) => (
                      <label key={opt} className="flex items-center gap-2.5 cursor-pointer group">
                        <div
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors flex-shrink-0 ${
                            state.survey[q.id] === opt
                              ? 'border-blue-600 bg-blue-600'
                              : 'border-gray-300 group-hover:border-blue-400'
                          }`}
                          onClick={() => dispatch({ type: 'SET_SURVEY', payload: { [q.id]: opt } })}
                        >
                          {state.survey[q.id] === opt && (
                            <div className="w-1.5 h-1.5 rounded-full bg-white"></div>
                          )}
                        </div>
                        <span
                          className={`text-sm transition-colors ${
                            state.survey[q.id] === opt ? 'text-blue-700 font-medium' : 'text-gray-600'
                          }`}
                          onClick={() => dispatch({ type: 'SET_SURVEY', payload: { [q.id]: opt } })}
                        >
                          {opt}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ────────────────────────────────────────────────────
            섹션 2: 서비스 리뷰 (판매자/배송)
        ──────────────────────────────────────────────────── */}
        <div className="bg-white border border-gray-200 rounded-lg mb-4">
          <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100">
            <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center">
              <span className="text-white text-xs">🚀</span>
            </div>
            <h2 className="font-bold text-gray-800 text-sm">서비스 리뷰</h2>
          </div>
          <div className="px-5 py-5">
            <p className="text-sm text-gray-600 mb-4">
              배송, 포장, 질문 응대 등 판매자의 전체적인 서비스는 어떠셨나요?
            </p>
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-600 mr-1">만족도</span>
              {/* 좋아요 버튼 */}
              <button
                type="button"
                onClick={() => dispatch({ type: 'SET_SERVICE', payload: 'good' })}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full border-2 transition-all ${
                  state.serviceRating === 'good'
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-blue-300 bg-white'
                }`}
              >
                <ThumbUpIcon active={state.serviceRating === 'good'} size={20} />
                <span className={`text-sm font-medium ${state.serviceRating === 'good' ? 'text-blue-600' : 'text-gray-500'}`}>
                  좋아요
                </span>
              </button>
              {/* 별로예요 버튼 */}
              <button
                type="button"
                onClick={() => dispatch({ type: 'SET_SERVICE', payload: 'bad' })}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-full border-2 transition-all ${
                  state.serviceRating === 'bad'
                    ? 'border-red-400 bg-red-50'
                    : 'border-gray-200 hover:border-red-300 bg-white'
                }`}
              >
                <ThumbDownIcon active={state.serviceRating === 'bad'} size={20} />
                <span className={`text-sm font-medium ${state.serviceRating === 'bad' ? 'text-red-500' : 'text-gray-500'}`}>
                  별로예요
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* ────────────────────────────────────────────────────
            섹션 3: 상세 리뷰 작성
        ──────────────────────────────────────────────────── */}
        <div className="bg-white border border-gray-200 rounded-lg mb-4">
          {/* 상세 리뷰 textarea */}
          <div className="px-5 py-5 border-b border-gray-100">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-semibold text-gray-700">상세 리뷰</label>
            </div>
            <textarea
              className="w-full border border-gray-200 rounded-lg p-3 text-sm text-gray-700 resize-none focus:outline-none focus:border-blue-400 transition-colors placeholder:text-gray-400 min-h-[140px]"
              placeholder={`다른 고객님에게 도움이 되도록 상품에 대한 솔직한 평가를 남겨주세요.\n(상품 품질과 관계 없는 배송, 포장, 질문 응대, 상품 가격 등은 판매자 서비스 평가에 남겨주세요.)`}
              value={state.reviewText}
              onChange={(e) => dispatch({ type: 'SET_TEXT', payload: e.target.value })}
            />
            <div className="flex justify-between items-start mt-1.5">
              <div className="text-xs text-gray-400 space-y-0.5">
                <p>· 상품 품질과 관계 없는 내용은 비공개 처리될 수 있습니다.</p>
                <p>· 작성된 리뷰는 삭제 전까지 &apos;상품 리뷰&apos;에 공개됩니다.</p>
              </div>
              <span className="text-xs text-gray-400 whitespace-nowrap ml-2">
                {state.reviewText.length.toLocaleString()}
              </span>
            </div>
          </div>

          {/* 사진 첨부 */}
          <div className="px-5 py-5 border-b border-gray-100">
            <div className="flex items-center gap-4">
              <span className="text-sm font-semibold text-gray-700 w-16 flex-shrink-0">사진첨부</span>
              <div className="flex items-center gap-3 flex-wrap">
                {/* 사진 업로드 버튼 */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={state.photos.length >= MAX_PHOTOS}
                  className={`flex items-center gap-2 px-4 py-2 border-2 rounded-lg text-sm font-medium transition-all ${
                    state.photos.length >= MAX_PHOTOS
                      ? 'border-gray-200 text-gray-300 cursor-not-allowed'
                      : 'border-blue-500 text-blue-600 hover:bg-blue-50 cursor-pointer'
                  }`}
                >
                  <CameraIcon size={18} />
                  <span>사진 첨부하기</span>
                </button>
                <span className="text-sm text-gray-500">
                  {state.photos.length} / {MAX_PHOTOS}
                </span>
                <span className="text-xs text-gray-400 hidden sm:inline">
                  사진은 최대 20MB 이하의 JPG, PNG, GIF 파일 {MAX_PHOTOS}장까지 첨부 가능합니다.
                </span>
              </div>
            </div>

            {/* 사진 미리보기 그리드 */}
            {state.photos.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-4">
                {state.photos.map((photo, idx) => (
                  <div key={idx} className="relative w-20 h-20 flex-shrink-0">
                    <img
                      src={photo.previewUrl}
                      alt={`첨부 ${idx + 1}`}
                      className="w-full h-full object-cover rounded-lg border border-gray-200"
                    />
                    <button
                      type="button"
                      onClick={() => dispatch({ type: 'REMOVE_PHOTO', payload: idx })}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-gray-700 text-white rounded-full flex items-center justify-center hover:bg-gray-900 transition-colors"
                    >
                      <XIcon size={10} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* 숨겨진 파일 input */}
            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.gif"
              multiple
              className="hidden"
              onChange={handlePhotoSelect}
            />
          </div>

          {/* 한줄 요약 */}
          <div className="px-5 py-5">
            <div className="flex items-center gap-4">
              <label className="text-sm font-semibold text-gray-700 w-16 flex-shrink-0">한줄요약</label>
              <div className="flex-1 relative">
                <input
                  type="text"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-blue-400 transition-colors placeholder:text-gray-400 pr-16"
                  placeholder="한 줄 요약을 입력해 주세요"
                  value={state.summary}
                  onChange={(e) => dispatch({ type: 'SET_SUMMARY', payload: e.target.value })}
                  maxLength={MAX_SUMMARY_LENGTH}
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                  {state.summary.length}/{MAX_SUMMARY_LENGTH}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* ── 하단 버튼 ────────────────────────────────────── */}
        <div className="flex gap-3 mt-2 pb-8">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex-1 py-3 border-2 border-gray-300 text-gray-600 rounded-lg font-medium hover:bg-gray-50 transition-colors"
          >
            취소하기
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isLoading}
            className={`flex-1 py-3 rounded-lg font-medium text-white transition-colors ${
              state.rating > 0
                ? 'bg-[#0074E9] hover:bg-blue-700'
                : 'bg-gray-300 cursor-not-allowed'
            } ${isLoading ? 'opacity-60' : ''}`}
          >
            {isLoading ? '등록 중...' : '등록하기'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default ReviewWritePage
