import { calcReviewStats } from '../../../mocks/data.js'

// ─── 인라인 SVG 아이콘 ────────────────────────────────────────────────
function StarIcon({ filled, size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24"
      fill={filled ? '#FACC15' : '#E5E7EB'}
      stroke={filled ? '#FACC15' : '#E5E7EB'}
      strokeWidth="1" strokeLinecap="round" strokeLinejoin="round"
    >
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  )
}

function StarHalfIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" strokeWidth="1">
      <defs>
        <linearGradient id="half-grad">
          <stop offset="50%" stopColor="#FACC15" />
          <stop offset="50%" stopColor="#E5E7EB" />
        </linearGradient>
      </defs>
      <polygon
        points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"
        fill="url(#half-grad)"
        stroke="#FACC15"
      />
    </svg>
  )
}

// 별점 렌더링 (소수점 포함)
function StarRatingDisplay({ value, size = 16 }) {
  const stars = []
  for (let i = 1; i <= 5; i++) {
    if (value >= i) {
      stars.push(<StarIcon key={i} filled size={size} />)
    } else if (value >= i - 0.5) {
      stars.push(<StarHalfIcon key={i} size={size} />)
    } else {
      stars.push(<StarIcon key={i} filled={false} size={size} />)
    }
  }
  return <div className="flex gap-0.5">{stars}</div>
}

/**
 * ReviewSummary
 * - 전체 평점 + 리뷰 수
 * - 별점별 분포 프로그레스 바
 * - 사진 리뷰 썸네일 가로 스크롤
 */
function ReviewSummary({ allReviews, onPhotoClick }) {
  const stats = calcReviewStats(allReviews)

  // 사진이 있는 리뷰에서 사진 추출
  const photoReviews = allReviews
    .filter((r) => r.photos?.length > 0)
    .flatMap((r) => r.photos.map((url) => ({ url, review: r })))

  return (
    <div className="border-b border-gray-200 pb-5 mb-5">

      {/* ── 상단: 평균 평점 + 분포 ── */}
      <div className="flex gap-6 items-start">

        {/* 평균 별점 */}
        <div className="flex flex-col items-center justify-center min-w-[88px] bg-gray-50 rounded-xl py-4 px-3 border border-gray-100">
          <span className="text-4xl font-bold text-gray-800 leading-none">{stats.average.toFixed(1)}</span>
          <div className="mt-2">
            <StarRatingDisplay value={stats.average} size={14} />
          </div>
          <span className="text-xs text-gray-400 mt-1.5">({stats.total.toLocaleString()})</span>
        </div>

        {/* 별점별 분포 바 */}
        <div className="flex-1 space-y-1.5">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = stats.distribution[star] || 0
            const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0
            return (
              <div key={star} className="flex items-center gap-2">
                <span className="text-xs text-gray-500 w-5 text-right flex-shrink-0">{star}</span>
                <StarIcon filled size={11} />
                <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: star >= 4 ? '#FACC15' : star === 3 ? '#FCD34D' : '#D1D5DB',
                    }}
                  />
                </div>
                <span className="text-xs text-gray-400 w-8 flex-shrink-0">{pct}%</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── 설문 요약 태그 ── */}
      {stats.total > 0 && (() => {
        const surveyTally = { appetite: {}, digestion: {}, allergy: {} }
        allReviews.forEach((r) => {
          Object.entries(r.survey || {}).forEach(([k, v]) => {
            if (v) surveyTally[k][v] = (surveyTally[k][v] || 0) + 1
          })
        })
        const topSurvey = Object.entries(surveyTally).map(([key, counts]) => {
          const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]
          const label = { appetite: '기호성', digestion: '소화/배변', allergy: '알러지' }[key]
          return top ? { label, value: top[0], count: top[1] } : null
        }).filter(Boolean)

        return topSurvey.length > 0 ? (
          <div className="flex flex-wrap gap-2 mt-4">
            {topSurvey.map((s) => (
              <span key={s.label}
                className="inline-flex items-center gap-1 text-xs bg-blue-50 border border-blue-100 text-blue-700 rounded-full px-3 py-1"
              >
                <span className="text-gray-400">{s.label}</span>
                <span className="font-semibold">{s.value}</span>
                <span className="text-blue-400">({s.count}명)</span>
              </span>
            ))}
          </div>
        ) : null
      })()}

      {/* ── 사진 리뷰 썸네일 가로 스크롤 ── */}
      {photoReviews.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-semibold text-gray-600 mb-2">
            📷 사진 리뷰 <span className="text-blue-600">{photoReviews.length}</span>
          </p>
          <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide"
            style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
          >
            {photoReviews.map((item, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onPhotoClick && onPhotoClick(item.url, photoReviews)}
                className="flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border border-gray-200 hover:opacity-80 hover:border-blue-400 transition-all"
              >
                <img
                  src={item.url}
                  alt={`사진 리뷰 ${idx + 1}`}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default ReviewSummary
