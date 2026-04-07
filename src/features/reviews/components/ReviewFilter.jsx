// ─── 인라인 SVG 아이콘 ────────────────────────────────────────────────
function SearchIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    >
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  )
}

function XIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

const SORT_OPTIONS = [
  { value: 'best', label: '베스트순' },
  { value: 'newest', label: '최신순' },
  { value: 'rating_desc', label: '별점 높은순' },
  { value: 'rating_asc', label: '별점 낮은순' },
]

const FILTER_CHIPS = [
  { value: 'all', label: '전체' },
  { value: 'photo', label: '📷 사진 리뷰' },
  { value: 'month', label: '📅 한 달 사용기' },
  { value: 'high', label: '⭐ 4점 이상' },
]

/**
 * ReviewFilter
 * - 정렬 탭 버튼
 * - 키워드 검색
 * - 필터 칩
 */
function ReviewFilter({ sort, onSortChange, search, onSearchChange, filter, onFilterChange, totalCount }) {
  return (
    <div className="mb-4 space-y-3">

      {/* ── 정렬 탭 + 총 리뷰 수 ── */}
      <div className="flex items-center justify-between">
        <div className="flex gap-1 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
          {SORT_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onSortChange(opt.value)}
              className={`flex-shrink-0 px-3 py-1.5 text-xs font-medium rounded-full border transition-all ${
                sort === opt.value
                  ? 'bg-gray-800 text-white border-gray-800'
                  : 'bg-white text-gray-500 border-gray-200 hover:border-gray-400 hover:text-gray-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-gray-400 flex-shrink-0 ml-2">
          총 <span className="font-semibold text-gray-700">{totalCount}</span>개
        </span>
      </div>

      {/* ── 필터 칩 ── */}
      <div className="flex gap-1.5 overflow-x-auto pb-0.5" style={{ scrollbarWidth: 'none' }}>
        {FILTER_CHIPS.map((chip) => (
          <button
            key={chip.value}
            type="button"
            onClick={() => onFilterChange(chip.value)}
            className={`flex-shrink-0 px-3 py-1.5 text-xs font-medium rounded-full border transition-all ${
              filter === chip.value
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-gray-500 border-gray-200 hover:border-blue-300 hover:text-blue-600'
            }`}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* ── 키워드 검색 ── */}
      <div className="relative">
        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
          <SearchIcon size={15} />
        </div>
        <input
          type="text"
          placeholder="리뷰 내 키워드 검색 (예: 기호성, 알러지, 털빠짐...)"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full pl-9 pr-9 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-blue-400 transition-colors bg-gray-50 focus:bg-white placeholder:text-gray-400"
        />
        {search && (
          <button
            type="button"
            onClick={() => onSearchChange('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <XIcon size={14} />
          </button>
        )}
      </div>

      {/* ── 활성 필터 표시 ── */}
      {(search || filter !== 'all') && (
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span>필터:</span>
          {filter !== 'all' && (
            <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-600 border border-blue-200 rounded-full px-2 py-0.5">
              {FILTER_CHIPS.find((c) => c.value === filter)?.label}
            </span>
          )}
          {search && (
            <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-600 border border-gray-200 rounded-full px-2 py-0.5">
              &ldquo;{search}&rdquo;
            </span>
          )}
          <button
            type="button"
            onClick={() => { onSearchChange(''); onFilterChange('all') }}
            className="text-gray-400 hover:text-red-500 underline transition-colors ml-1"
          >
            초기화
          </button>
        </div>
      )}
    </div>
  )
}

export default ReviewFilter
