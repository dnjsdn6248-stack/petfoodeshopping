import { useState } from 'react'

// ─── 인라인 SVG 아이콘 ────────────────────────────────────────────────
function StarIcon({ filled, half = false, size = 14 }) {
  if (half) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" strokeWidth="1">
        <defs>
          <linearGradient id={`half-grad-card-${size}`}>
            <stop offset="50%" stopColor="#FACC15" />
            <stop offset="50%" stopColor="#E5E7EB" />
          </linearGradient>
        </defs>
        <polygon
          points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
          fill={`url(#half-grad-card-${size})`}
          stroke="#FACC15"
        />
      </svg>
    )
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24"
      fill={filled ? '#FACC15' : '#E5E7EB'}
      stroke={filled ? '#FACC15' : '#E5E7EB'}
      strokeWidth="1"
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  )
}

function ThumbUpIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    >
      <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3H14z" />
      <path d="M7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
    </svg>
  )
}

function ChevronDownIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}

function ChevronUpIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
    >
      <polyline points="18 15 12 9 6 15" />
    </svg>
  )
}

// ─── 별점 표시 ─────────────────────────────────────────────────────────
function StarRow({ value, size = 13 }) {
  const stars = []
  for (let i = 1; i <= 5; i++) {
    if (value >= i) {
      stars.push(<StarIcon key={i} filled size={size} />)
    } else if (value >= i - 0.5) {
      stars.push(<StarIcon key={i} half size={size} />)
    } else {
      stars.push(<StarIcon key={i} filled={false} size={size} />)
    }
  }
  return <div className="flex gap-0.5">{stars}</div>
}

// ─── 설문 태그 라벨 ────────────────────────────────────────────────────
const SURVEY_LABELS = {
  appetite: '기호성',
  digestion: '소화/배변',
  allergy: '알러지',
}

const SURVEY_COLORS = {
  '잘 먹어요': 'bg-green-50 text-green-700 border-green-200',
  '보통이에요': 'bg-gray-50 text-gray-600 border-gray-200',
  '잘 안 먹어요': 'bg-red-50 text-red-600 border-red-200',
  '좋아요': 'bg-green-50 text-green-700 border-green-200',
  '좋지 않아요': 'bg-red-50 text-red-600 border-red-200',
  '없어요': 'bg-green-50 text-green-700 border-green-200',
  '약간 있어요': 'bg-yellow-50 text-yellow-700 border-yellow-200',
  '심하게 있어요': 'bg-red-50 text-red-600 border-red-200',
}

// ─── 날짜 포맷 ─────────────────────────────────────────────────────────
function formatDate(iso) {
  const d = new Date(iso)
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`
}

/**
 * ReviewCard
 * Props:
 *  - review: 리뷰 객체
 *  - onPhotoClick: (url, allPhotos) => void  (라이트박스 트리거)
 */
function ReviewCard({ review, onPhotoClick }) {
  const [expanded, setExpanded] = useState(false)
  const [helped, setHelped] = useState(false)
  const [helpCount, setHelpCount] = useState(review.helpCount || 0)

  const TEXT_LIMIT = 120
  const isLong = review.reviewText && review.reviewText.length > TEXT_LIMIT
  const displayText = isLong && !expanded
    ? review.reviewText.slice(0, TEXT_LIMIT) + '…'
    : review.reviewText

  // 첫 글자로 아바타 생성 (마스킹된 이름에서 첫 글자)
  const avatarChar = review.userName ? review.userName[0] : '?'

  // 사진 목록
  const photos = review.photos || []

  // 설문 항목
  const surveyEntries = Object.entries(review.survey || {}).filter(([, v]) => v)

  function handleHelp() {
    if (helped) {
      setHelped(false)
      setHelpCount((c) => c - 1)
    } else {
      setHelped(true)
      setHelpCount((c) => c + 1)
    }
  }

  return (
    <div className="py-5 border-b border-gray-100 last:border-0">

      {/* ── 헤더: 아바타 + 사용자 정보 ── */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2.5">
          {/* 아바타 */}
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center flex-shrink-0">
            <span className="text-white text-sm font-semibold">{avatarChar}</span>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-800">{review.userName}</span>
              {/* 반려동물 정보 배지 */}
              {review.petInfo && (
                <span className="text-xs bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-2 py-0.5">
                  🐾 {review.petInfo}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <StarRow value={review.rating} size={13} />
              <span className="text-xs text-gray-400">{formatDate(review.createdAt)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── 구매 옵션 ── */}
      {review.purchaseOption && (
        <div className="mb-2.5">
          <span className="text-xs bg-gray-100 text-gray-500 rounded px-2 py-0.5">
            {review.purchaseOption}
          </span>
        </div>
      )}

      {/* ── 한줄 요약 ── */}
      {review.summary && (
        <p className="text-sm font-semibold text-gray-800 mb-1.5">{review.summary}</p>
      )}

      {/* ── 리뷰 본문 ── */}
      {review.reviewText && (
        <div className="mb-3">
          <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">{displayText}</p>
          {isLong && (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              className="mt-1 flex items-center gap-0.5 text-xs text-blue-500 hover:text-blue-700 transition-colors"
            >
              {expanded ? (
                <><ChevronUpIcon size={13} /><span>접기</span></>
              ) : (
                <><ChevronDownIcon size={13} /><span>더 보기</span></>
              )}
            </button>
          )}
        </div>
      )}

      {/* ── 사진 그리드 ── */}
      {photos.length > 0 && (
        <div className="flex gap-1.5 flex-wrap mb-3">
          {photos.map((url, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onPhotoClick && onPhotoClick(url, photos.map((u) => ({ url: u, review })))}
              className="w-20 h-20 rounded-lg overflow-hidden border border-gray-200 hover:opacity-80 hover:border-blue-400 transition-all flex-shrink-0 relative"
            >
              <img
                src={url}
                alt={`리뷰 사진 ${idx + 1}`}
                className="w-full h-full object-cover"
                loading="lazy"
              />
              {/* 4장 이상일 때 마지막 이미지에 +N 오버레이 */}
              {idx === 3 && photos.length > 4 && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <span className="text-white text-sm font-bold">+{photos.length - 4}</span>
                </div>
              )}
            </button>
          ))}
        </div>
      )}

      {/* ── 설문 태그 ── */}
      {surveyEntries.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {surveyEntries.map(([key, value]) => (
            <span
              key={key}
              className={`inline-flex items-center gap-1 text-xs border rounded-full px-2.5 py-1 ${SURVEY_COLORS[value] || 'bg-gray-50 text-gray-600 border-gray-200'}`}
            >
              <span className="text-gray-400 text-xs">{SURVEY_LABELS[key]}</span>
              <span className="font-medium">{value}</span>
            </span>
          ))}
        </div>
      )}

      {/* ── 도움이 돼요 버튼 ── */}
      <div className="flex items-center justify-end">
        <button
          type="button"
          onClick={handleHelp}
          className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-all ${
            helped
              ? 'bg-blue-600 text-white border-blue-600'
              : 'bg-white text-gray-500 border-gray-200 hover:border-blue-400 hover:text-blue-600'
          }`}
        >
          <ThumbUpIcon size={13} />
          <span>도움이 돼요</span>
          {helpCount > 0 && (
            <span className={`font-semibold ${helped ? 'text-blue-100' : 'text-gray-600'}`}>
              {helpCount}
            </span>
          )}
        </button>
      </div>
    </div>
  )
}

export default ReviewCard
