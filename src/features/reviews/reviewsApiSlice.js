import { apiSlice } from '../../api/apiSlice.js'

export const reviewsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // 상품 리뷰 목록 조회 (페이지네이션 + 정렬)
    getProductReviews: builder.query({
      query: ({ productId, sort = 'best', page = 1, limit = 5 }) => {
        const params = new URLSearchParams({ sort, page, limit })
        return `/products/${productId}/reviews?${params}`
      },
      providesTags: (result, error, { productId }) => [
        { type: 'Review', id: `product-${productId}` },
      ],
    }),

    // 내 리뷰 목록 조회
    getMyReviews: builder.query({
      query: () => '/reviews/me',
      providesTags: (result) =>
        result
          ? [
              ...result.reviews.map(({ id }) => ({ type: 'Review', id })),
              { type: 'Review', id: 'LIST' },
            ]
          : [{ type: 'Review', id: 'LIST' }],
    }),

    // 리뷰 작성
    createReview: builder.mutation({
      query: (reviewData) => ({
        url: '/reviews',
        method: 'POST',
        body: reviewData,
      }),
      invalidatesTags: [{ type: 'Review', id: 'LIST' }, { type: 'Order', id: 'LIST' }],
    }),

    // 리뷰 수정
    updateReview: builder.mutation({
      query: ({ id, ...reviewData }) => ({
        url: `/reviews/${id}`,
        method: 'PUT',
        body: reviewData,
      }),
      invalidatesTags: (result, error, { id }) => [{ type: 'Review', id }],
    }),

    // 리뷰 삭제
    deleteReview: builder.mutation({
      query: (id) => ({
        url: `/reviews/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: (result, error, id) => [
        { type: 'Review', id },
        { type: 'Review', id: 'LIST' },
      ],
    }),
  }),
})

export const {
  useGetProductReviewsQuery,
  useGetMyReviewsQuery,
  useCreateReviewMutation,
  useUpdateReviewMutation,
  useDeleteReviewMutation,
} = reviewsApiSlice
