# CLAUDE.md - Pet Food E-Commerce Standard (Vite 6+ / RTK Query)

## 🛠 Tech Stack & Environment
- **Core:** React 19.2.4+, JavaScript (JSX)
- **Bundler:** **Vite 7.2.4+** (Latest stable)
- **State Management:**
  - **Redux Toolkit 2.11.2+ (RTK):** 전역 상태 관리 및 슬라이스 정의.
  - **react-redux 9.2.0+:** 컴포넌트 바인딩 (`useSelector`, `useDispatch`, `Provider`).
  - **RTK Query:** 서버 데이터 캐싱 및 페칭 (`fetchBaseQuery` 기반).
- **Styling:** **Tailwind CSS v4** & **daisyUI v5** (PostCSS-free)
- **Network:** **No Proxy**. Direct API calls via `import.meta.env.VITE_API_URL`.
- **Library Rule:** **No Axios**. Native `fetch` (via RTK Query) 전용.

---

## 🔐 Authentication & Security (Mandatory)

### 1. HttpOnly Cookie 기반 JWT 인증

백엔드는 인증 성공 시 아래 세 가지 쿠키를 `Set-Cookie` 헤더로 내려줍니다.

```
┌─────────────────┬────────────┬───────────────────────────────────────────────┐
│ 쿠키 이름       │ HttpOnly   │ 역할 및 프론트엔드 처리                            │
├─────────────────┼────────────┼───────────────────────────────────────────────┤
│ access_token    │ true ✅    │ API 인가용 JWT (짧은 유효기간, 예: 15분)         │
│                 │            │ → JS 접근 불가. 브라우저가 자동 전송.             │
├─────────────────┼────────────┼───────────────────────────────────────────────┤
│ refresh_token   │ true ✅    │ 액세스 토큰 갱신용 JWT (긴 유효기간, 예: 7일)     │
│                 │            │ → JS 접근 불가. 브라우저가 자동 전송.             │
├─────────────────┼────────────┼───────────────────────────────────────────────┤
│ XSRF-TOKEN      │ false ✅   │ CSRF 방지용 토큰                               │
│                 │            │ → JS가 getCookie()로 읽어 X-XSRF-TOKEN 헤더     │
│                 │            │   에 삽입. 유일하게 JS가 접근하는 쿠키.            │
└─────────────────┴────────────┴───────────────────────────────────────────────┘
```

**핵심 원칙:**
- `access_token`과 `refresh_token`은 JS 코드에서 **읽을 수도, 저장할 수도 없습니다.**
- 브라우저가 `credentials: 'include'` 설정에 따라 모든 API 요청에 자동으로 포함시킵니다.
- Redux에는 UI 렌더링용 **사용자 정보(user 객체)만** 저장합니다. 토큰은 저장하지 않습니다.

### 2. CSRF Protection (Double Submit Cookie)

- **읽기:** `getCookie('XSRF-TOKEN')` — HttpOnly가 아니므로 JS 접근 가능.
- **전송:** `fetchBaseQuery`의 `prepareHeaders`에서 `X-XSRF-TOKEN` 헤더에 자동 삽입.
- **적용 범위:** 모든 상태 변경 요청(POST, PUT, DELETE 등).

### 3. Silent Token Refresh (자동 토큰 갱신)

액세스 토큰은 JS가 만료를 직접 알 수 없으므로(HttpOnly), API 응답의 **401 상태**로 감지합니다.

```
[정상 흐름]
API 요청 → 200 OK → 완료

[액세스 토큰 만료 흐름]
API 요청 → 401
  → POST /auth/refresh (refresh_token 쿠키 자동 전송, JS 관여 없음)
    → 성공: 백엔드가 새 access_token을 Set-Cookie(HttpOnly) → 원본 요청 재시도
    → 실패: refresh_token도 만료 → Redux clearCredentials → 로그인 페이지로
```

**구현 위치:** `src/api/apiSlice.js` — `withReauth()` 래퍼 함수

```javascript
// src/api/apiSlice.js
function withReauth(rawQuery) {
  return async (args, api, extraOptions) => {
    let result = await rawQuery(args, api, extraOptions);
    if (result.error?.status === 401) {
      const refreshResult = await rawQuery(
        { url: '/auth/refresh', method: 'POST' }, api, extraOptions
      );
      if (refreshResult.data) {
        result = await rawQuery(args, api, extraOptions); // 재시도
      } else {
        api.dispatch({ type: 'auth/clearCredentials' }); // 로그아웃
      }
    }
    return result;
  };
}
// 사용:
baseQuery: withReauth(realBaseQuery)  // 프로덕션
baseQuery: withReauth(mockBaseQuery)  // 개발
```

> **순환 임포트 주의:** `withReauth`는 `authApiSlice`를 임포트하지 않습니다.
> `clearCredentials` 액션은 타입 문자열(`'auth/clearCredentials'`)로 직접 디스패치합니다.

### 4. OAuth2 소셜 로그인 (Backend-Driven)

#### 역할 분리 원칙
```
┌──────────────────┐         ┌──────────────────────────────────┐
│   프론트엔드      │         │            백엔드                │
│                  │         │  (OAuth2 Client로 제공자에 등록)  │
│  ┌────────────┐  │         │  ┌──────────────────────────────┐ │
│  │ 로그인 버튼 │  │         │  │  Client ID / Secret 보관     │ │
│  │  (뷰 전용) │  │         │  │  인가 URL 리다이렉트 처리     │ │
│  └────────────┘  │         │  │  Authorization Code 교환     │ │
│                  │         │  │  Access Token 처리           │ │
│  ┌────────────┐  │         │  │  세션 생성 + Set-Cookie      │ │
│  │  /oauth2/  │  │         │  └──────────────────────────────┘ │
│  │  callback  │  │         └──────────────────────────────────┘
│  │ (상태 복원)│  │
│  └────────────┘  │
└──────────────────┘

❌ 프론트엔드가 하지 않는 것: Client ID 보관, 토큰 교환, Access Token 취급
✅ 프론트엔드가 하는 것: 로그인 버튼 표시, 백엔드 URL로 리다이렉트, /auth/me 호출
```

#### 지원 제공자
| 제공자     | 백엔드 인가 경로                          |
|-----------|------------------------------------------|
| Google    | `GET /oauth2/authorization/google`       |
| Meta      | `GET /oauth2/authorization/meta`         |
| Instagram | `GET /oauth2/authorization/instagram`    |

> Client ID, Client Secret은 백엔드 환경변수로만 관리합니다.
> **프론트엔드 `.env`에 OAuth2 자격증명을 절대 추가하지 마세요.**

#### 인증 흐름
```
[1] 사용자가 소셜 로그인 버튼 클릭
         ↓
[2] 프론트엔드:
    - state 생성 (crypto.getRandomValues, base64url)
    - sessionStorage에 state 임시 저장 (CSRF 방지)
    - window.location.href = {API_URL}/oauth2/authorization/{provider}?state={state}
         ↓
[3] 백엔드:
    - state를 세션에 저장
    - 제공자(Google/Meta/Instagram) 인가 페이지로 리다이렉트
         ↓
[4] 제공자: 사용자 로그인/동의 → 백엔드 콜백 URL로 리다이렉트
    GET {API_URL}/oauth2/callback?code={code}&state={state}
         ↓
[5] 백엔드:
    - state 검증 (CSRF 확인)
    - code로 Access Token 교환
    - 사용자 정보 조회 및 계정 연동
    - Set-Cookie: access_token (HttpOnly), refresh_token (HttpOnly), XSRF-TOKEN
    - 프론트엔드 /oauth2/callback?state={state} 로 리다이렉트
         ↓
[6] 프론트엔드 (/oauth2/callback):
    - state 검증 (sessionStorage 저장값과 비교 후 즉시 삭제)
    - GET /auth/me 호출 → 세션 쿠키로 사용자 정보 조회
    - Redux 상태 업데이트 (setCredentials)
    - 홈(/)으로 navigate
```

#### state 파라미터 관리 규칙
```javascript
// src/utils/oauth2.js
// ✅ sessionStorage 허용: state는 CSRF 방지용 임시 nonce (인증 토큰 아님)
sessionStorage.setItem('oauth2_state', state);   // [2] 저장
sessionStorage.removeItem('oauth2_state');        // [6] verifyOAuth2State() 내부에서 즉시 삭제

// ❌ 절대 금지: 인증 토큰/세션 ID를 스토리지에 저장
localStorage.setItem('access_token', token);      // 금지
sessionStorage.setItem('session_id', id);         // 금지
```

#### 파일 구조
```
src/
├── utils/oauth2.js              → generateOAuth2State / saveOAuth2State
│                                  verifyOAuth2State / buildOAuth2AuthorizationUrl
├── pages/LoginPage.jsx          → 소셜 로그인 버튼 (Google / Meta / Instagram)
│                                  + 이메일 로그인 폼
├── pages/OAuth2CallbackPage.jsx → state 검증 → /auth/me → Redux 업데이트
└── features/auth/authApiSlice.js
    ├── getMe (query)            → 프로덕션 콜백 처리 핵심
    └── loginWithOAuth2 (mutation) → 목업 전용, 프로덕션에서는 사용 안 함
```

#### 개발 목업 vs 프로덕션 분기
```javascript
// LoginPage.jsx
const IS_MOCK = !import.meta.env.VITE_OAUTH2_ENABLED
             || import.meta.env.VITE_OAUTH2_ENABLED === 'false';

if (IS_MOCK) {
  // 개발: 백엔드 없이 /oauth2/callback으로 직접 navigate (mock code 포함)
  navigate(`/oauth2/callback?provider=${id}&code=mock_${id}_${Date.now()}&state=${state}`);
} else {
  // 프로덕션: 백엔드 인가 엔드포인트로 실제 리다이렉트
  window.location.href = buildOAuth2AuthorizationUrl(id, state);
}
```

#### 프로덕션 전환 체크리스트
- [ ] `.env`에 `VITE_OAUTH2_ENABLED=true` 설정
- [ ] `src/api/apiSlice.js`의 `baseQuery`를 `withReauth(realBaseQuery)`로 교체
- [ ] 백엔드에 OAuth2 콜백 Redirect URI 등록 (`{FRONTEND_URL}/oauth2/callback` 아님, 백엔드 URL)

---

## 🎨 Coding Standards

### 1. API Definition (RTK Query)
- **Base Query Setup:**
  ```javascript
  // src/api/apiSlice.js
  const realBaseQuery = fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_URL,
    prepareHeaders: (headers) => {
      // XSRF-TOKEN 만 JS에서 읽을 수 있음 (HttpOnly: false)
      // access_token / refresh_token 은 HttpOnly: true → JS 접근 불가
      const csrfToken = getCookie('XSRF-TOKEN');
      if (csrfToken) headers.set('X-XSRF-TOKEN', csrfToken);
      return headers;
    },
    credentials: 'include', // HttpOnly 쿠키 자동 전송
  });

  // 실제 사용: Silent Refresh 래퍼 적용 필수
  baseQuery: withReauth(realBaseQuery)
  ```
- **Pattern:** 모든 서버 상태는 RTK Query 훅으로 관리하며, `mutation` 요청 후 관련 `tags`를 반드시 무효화(`invalidatesTags`)하여 최신 데이터를 유지합니다.

### 2. Styling (Tailwind v4 & daisyUI)
- **Vite Integration:** `vite.config.js`에서 `@tailwindcss/vite` 플러그인 사용.
- **CSS-First:** `src/index.css` 내에서 `@plugin "daisyui"` 선언.
- **Theme:** `<html data-theme="cupcake">` 설정.

### 3. Business Logic (Pet Food Shop)
- **Price:** `Intl.NumberFormat('ko-KR')` 기반의 원화 표기 유틸리티 사용.
- **Cart:** 장바구니 추가/수정 로직은 `features/cart/cartSlice.js`에서 처리. `localStorage`에 자동 영속화 (`app/store.js` `subscribe` 방식). 인증 토큰은 절대 저장 금지.
- **Stock:** `product.stock === 0` 이면 장바구니 담기 버튼 비활성화 + 품절 오버레이 표시.
- **Delivery Fee:** 3만원 이상 무료, 미만 3,000원. `CartPage` / `CheckoutPage` 동일 기준 적용.
- **Form Validation:** `CheckoutPage` 제출 시 클라이언트 사이드 유효성 검사 필수. 연락처는 `/^01[0-9]-?\d{3,4}-?\d{4}$/` 형식 검증.

### 4. App Initialization Pattern
```javascript
// src/App.jsx — 앱 진입점 구조
<ErrorBoundary>           // 런타임 에러 전체 포착
  <BrowserRouter>
    <AuthInitializer>     // 앱 최초 로드 시 /auth/me 호출 → Redux 인증 상태 복원
      <Routes>...</Routes>
    </AuthInitializer>
  </BrowserRouter>
</ErrorBoundary>
```

**AuthInitializer 역할:**
- 앱 시작 시 `GET /auth/me` 호출 → 유효한 HttpOnly 쿠키가 있으면 `setCredentials` 디스패치
- 401 → `withReauth`가 `/auth/refresh` 시도 → 성공 시 `setCredentials`, 실패 시 `clearCredentials`
- `isLoading` 중에는 스피너 표시 (인증 상태 확정 전 FOUC 방지)

### 5. Login Redirect Pattern
보호된 페이지(`/checkout`, `/orders`, `/profile`)에서 비로그인 감지 시:
```jsx
// 보호 페이지에서
<Link to="/login" state={{ from: location.pathname }}>로그인하기</Link>
// 또는
navigate('/login', { state: { from: location.pathname } });

// LoginPage에서
const from = location.state?.from || '/';
navigate(from, { replace: true }); // 로그인 성공 후
```

### 6. withReauth Loop Guard
`/auth/refresh` 요청 자체가 401을 반환할 경우 재귀 방지:
```javascript
const requestUrl = typeof args === 'string' ? args : args?.url ?? '';
if (requestUrl === '/auth/refresh') {
  api.dispatch({ type: 'auth/clearCredentials' });
  return result;
}
```

---

## 📁 Directory Roadmap (Vite 6 Structure)
```
src/
├── api/
│   ├── apiSlice.js          # RTK Query Root (realBaseQuery + withReauth + CSRF + loop guard)
│   └── mockBaseQuery.js     # 개발용 목 API (OAuth2 + /auth/refresh + 주문 취소 시뮬레이션)
├── app/
│   └── store.js             # Redux Store (cart localStorage 영속화 포함)
├── components/
│   ├── AuthInitializer.jsx  # 앱 초기화 시 /auth/me 호출 → 인증 상태 복원
│   ├── ErrorBoundary.jsx    # React Error Boundary (런타임 에러 포착)
│   ├── layout/              # Navbar, Footer
│   └── ui/                  # ProductCard, CartItem
├── features/
│   ├── auth/authApiSlice.js  # login / logout / getMe / loginWithOAuth2(목업)
│   ├── cart/cartSlice.js     # addToCart / removeFromCart / updateQuantity / clearCart
│   ├── products/productsApiSlice.js
│   ├── orders/ordersApiSlice.js  # getOrders / getOrderById / createOrder / cancelOrder
│   └── reviews/reviewsApiSlice.js # getMyReviews / createReview / updateReview / deleteReview
├── hooks/
│   └── useDebounce.js       # 검색 입력 디바운스 훅
├── pages/
│   ├── HomePage.jsx
│   ├── ProductsPage.jsx      # 카테고리 필터 + 검색(디바운스) + 정렬
│   ├── ProductDetailPage.jsx # 수량 선택 + 장바구니 담기 + 품절 처리
│   ├── CartPage.jsx          # 장바구니 + 배송비 계산 + 무료배송 프로그레스바
│   ├── CheckoutPage.jsx      # 배송지/결제 정보 + 폼 유효성 검사
│   ├── OrdersPage.jsx        # 주문 목록 + 취소 버튼
│   ├── OrderDetailPage.jsx   # 주문 상세 + 배송 스텝 + 취소 모달
│   ├── ProfilePage.jsx       # 마이페이지 (사용자 정보 + 주문 요약)
│   ├── LoginPage.jsx         # 소셜(Google/Meta/Instagram) + 이메일 로그인 + redirect 복귀
│   ├── OAuth2CallbackPage.jsx # state 검증 → /auth/me → Redux 업데이트
│   ├── ReviewManagePage.jsx  # 리뷰 관리 (프로필 헤더 + 서비스 리뷰 + 리뷰 목록/삭제)
│   ├── ReviewWritePage.jsx   # 리뷰 작성 (별점 + 펫푸드 설문 + 사진 + 한줄요약)
│   └── NotFoundPage.jsx      # 404 페이지
├── utils/
│   ├── cookie.js            # getCookie (XSRF-TOKEN 전용)
│   ├── format.js            # formatPrice, formatDate, calcDiscountRate
│   └── oauth2.js            # state 생성/검증/저장, 인가 URL 빌더
└── mocks/
    └── data.js              # 14개 목 상품, 6개 카테고리, mockOrders
```

---

---

## 🖊️ Review Feature (리뷰 기능)

### 1. 아이콘 정책
- **No External Icon Library:** 프로젝트는 별도의 아이콘 라이브러리(lucide-react, heroicons 등)를 사용하지 않습니다.
- **Inline SVG Only:** 모든 아이콘은 인라인 `<svg>` 요소로 직접 구현합니다. `viewBox="0 0 24 24"` 기준 Heroicons 스타일 경로를 사용하세요.
- **SVG 컴포넌트 패턴:** 재사용 아이콘은 파일 상단에 함수형 컴포넌트로 정의합니다.
  ```jsx
  function StarIcon({ filled, size = 24 }) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24"
        fill={filled ? '#FACC15' : 'none'} stroke={filled ? '#FACC15' : '#D1D5DB'} ...>
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    )
  }
  ```

### 2. 리뷰 작성 규칙 (ReviewWritePage)
- **별점 필수:** `rating === 0`이면 제출 차단. 에러 메시지 표시 후 상단 스크롤.
- **useReducer 사용:** 리뷰 폼 전체 상태(`rating`, `survey`, `serviceRating`, `reviewText`, `photos`, `summary`)를 단일 `useReducer`로 관리.
- **별점 인터랙션:** hover 시 노란색 미리보기, click 시 확정. 로컬 `hoverStar` state 별도 관리.
- **사진 업로드:** `FileReader.readAsDataURL()`로 미리보기 생성. 최대 10장 제한. 같은 파일 재선택을 위해 `input.value = ''` 초기화 필수.
- **서비스 평가:** 따봉(good)/역따봉(bad) 토글 방식. 같은 버튼 재클릭 시 선택 해제.
- **한줄요약:** 최대 30자. `.slice(0, 30)`으로 reducer에서 강제 제한.
- **상세 리뷰:** 최대 2,000자 제한.

### 3. 펫푸드 특화 설문 문항
리뷰 작성 시 아래 3가지 객관식 설문을 표시합니다:
| 문항 ID | 질문 | 선택지 |
|---------|------|--------|
| `appetite` | 기호성이 어떤가요? (잘 먹나요?) | 잘 먹어요 / 보통이에요 / 잘 안 먹어요 |
| `digestion` | 소화/배변 상태는 어떤가요? | 좋아요 / 보통이에요 / 좋지 않아요 |
| `allergy` | 알러지 반응이 있나요? | 없어요 / 약간 있어요 / 심하게 있어요 |

### 4. 리뷰 API 엔드포인트
```
GET    /reviews/me          → 내 리뷰 목록 (인증 필요)
POST   /reviews             → 리뷰 작성 (rating 필수 검증)
PUT    /reviews/:id         → 리뷰 수정 (인증 필요)
DELETE /reviews/:id         → 리뷰 삭제 (인증 필요)
```

### 5. 리뷰 관리 페이지 (ReviewManagePage)
- **프로필 헤더:** 닉네임(이름 마스킹: 첫글자 + * + 마지막글자), 도움 수, 랭킹 표시.
- **서비스 리뷰:** 최신 리뷰의 serviceRating을 반영하여 따봉/역따봉 상태 표시.
- **리뷰 삭제:** 인라인 확인 단계(confirm) 후 삭제. 모달 불필요.
- **빈 상태:** 리뷰가 없을 때 빈 상태 UI + 첫 리뷰 작성 유도 버튼 표시.

### 6. 라우팅
```
/reviews          → ReviewManagePage  (Navbar/Footer 레이아웃 포함)
/reviews/write    → ReviewWritePage   (독립 페이지, Navbar 없음)
/reviews/write?orderId=ORD-xxx  → 특정 주문 상품 리뷰 작성
```

---

## 📋 Review List Feature (상품 리뷰 목록)

### 파일 구조
```
src/features/reviews/components/
├── ReviewSummary.jsx    # 평점 통계 + 분포 바 + 설문 집계 태그 + 사진 썸네일 스트립
├── ReviewFilter.jsx     # 정렬 탭 + 필터 칩 + 키워드 검색 + 활성 필터 표시
├── ReviewCard.jsx       # 개별 리뷰 카드 (아바타 + 반려동물 배지 + 설문 태그 + 도움이 돼요)
└── ReviewContainer.jsx  # 전체 조합 + 라이트박스 모달 + 클라이언트 필터 + 더 보기 페이지네이션
```

### ReviewContainer 동작 원리
- **서버 정렬:** `sort` 변경 시 RTK Query `getProductReviews` 재호출 + 페이지 리셋
- **클라이언트 필터/검색:** `filter !== 'all'` 또는 `search` 있으면 `mockProductReviews` 전체 배열에서 직접 필터. 서버 정렬 로직 별도 적용.
- **더 보기 페이지네이션:** `page` 증가 → 서버 응답을 누적 (`accumulatedReviews`). `page === 1`이면 초기화.
- **라이트박스:** `PhotoLightbox` 컴포넌트. `Escape` / `ArrowLeft` / `ArrowRight` 키보드 네비게이션. 하단 썸네일 스트립 포함.

### ReviewCard 주요 규칙
- **아바타:** `userName[0]` 첫 글자로 생성. `bg-gradient-to-br from-blue-400 to-blue-600` 배경.
- **반려동물 배지:** `petInfo` 존재 시 `🐾 초코/말티즈/4세` 형식 amber 색상 배지.
- **본문 더 보기:** 120자 초과 시 line-clamp + `더 보기` / `접기` 토글.
- **사진 그리드:** 최대 4장 표시, 5장 이상이면 4번째 이미지에 `+N` 오버레이.
- **도움이 돼요:** 로컬 state로 토글. 같은 버튼 재클릭 시 취소. (실제 서버 API 연동 시 mutation 추가 필요)

### 클라이언트 필터 로직
| 필터 값 | 조건 |
|---------|------|
| `photo` | `photos.length > 0` |
| `month` | `reviewText.length >= 50` (한 달 사용기 근사치) |
| `high`  | `rating >= 4` |
| `all`   | 필터 없음 |

### API 엔드포인트 (리뷰 목록)
```
GET /products/:id/reviews?sort=best&page=1&limit=5
→ { reviews: [...], total, page, limit, hasMore }
```

### `calcReviewStats` 유틸리티 (mocks/data.js)
```js
calcReviewStats(reviews) → { average: number, total: number, distribution: { 5,4,3,2,1 } }
```

---

## ⚠️ AI Implementation Rules
1. **No Axios:** 모든 네트워크 요청은 `fetchBaseQuery`로 작성하세요.
2. **Security Headers:** CSRF 토큰 누락과 `credentials` 설정 누락을 엄격히 금지합니다.
3. **Pure JS:** TypeScript 문법을 절대 사용하지 마세요.
4. **Vite Environment:** 환경 변수 접근 시 `process.env`가 아닌 `import.meta.env`를 사용하세요.
5. **No Auth Token Storage:** 인증 토큰/세션 ID를 `localStorage`/`sessionStorage`에 저장하지 마세요. OAuth2 `state` nonce와 장바구니(cart) 데이터는 예외.
6. **OAuth2 state 1회용:** `verifyOAuth2State()` 호출 시 sessionStorage에서 즉시 삭제. 재사용 금지.
7. **No Client ID in Frontend:** OAuth2 Client ID/Secret은 백엔드 전용입니다. 프론트엔드 `.env`에 추가하지 마세요.
8. **No window.location for SPA navigation:** OAuth2 인가 URL로의 외부 리다이렉트를 제외하고는 `useNavigate`를 사용하세요.
9. **loginWithOAuth2는 목업 전용:** 프로덕션 OAuth2 콜백에서는 `getMe`만 호출하세요.
10. **withReauth 필수:** `realBaseQuery`는 반드시 `withReauth(realBaseQuery)`로 감싸서 사용하세요. Silent Refresh 없이 직접 사용 금지.
11. **getCookie는 XSRF-TOKEN 전용:** `getCookie('access_token')` 같은 코드는 절대 작성하지 마세요. HttpOnly 쿠키는 JS에서 접근 불가합니다.
12. **AuthInitializer 필수:** 앱 진입점(`App.jsx`)에서 `<AuthInitializer>`로 감싸야 합니다. 새로고침 후 인증 상태 소실 방지.
13. **ErrorBoundary 필수:** `<ErrorBoundary>`를 최상위에 배치하세요. 런타임 에러로 인한 흰 화면 방지.
14. **Protected Page Redirect:** 인증이 필요한 페이지에서 비로그인 감지 시 `state: { from: location.pathname }`을 담아 `/login`으로 이동하세요. 로그인 후 원래 페이지로 복귀하기 위함입니다.
15. **Sold Out Guard:** `product.stock === 0`이면 장바구니 담기 버튼을 반드시 비활성화하고 품절 UI를 표시하세요.
16. **Form Validation:** `CheckoutPage` 폼 제출 시 HTML `required`에 의존하지 말고 JS 유효성 검사 함수를 별도로 구현하세요. 연락처는 정규식 검증 필수.
17. **Order Cancel Guard:** 주문 취소는 `status === '결제완료'` 상태에서만 허용합니다. 백엔드도 동일하게 검증해야 합니다.