import { apiSlice } from '../../api/apiSlice.js'

export const productsApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    // 상품 목록 조회 (카테고리/검색/정렬 지원)
    getProducts: builder.query({
      query: ({ category = 'all', search = '', sort = 'default' } = {}) => {
        const params = new URLSearchParams()
        if (category && category !== 'all') params.set('category', category)
        if (search) params.set('search', search)
        if (sort && sort !== 'default') params.set('sort', sort)
        const queryString = params.toString()
        return `/products${queryString ? `?${queryString}` : ''}`
      },
      providesTags: (result) =>
        result
          ? [
              ...result.products.map(({ id }) => ({ type: 'Product', id })),
              { type: 'Product', id: 'LIST' },
            ]
          : [{ type: 'Product', id: 'LIST' }],
    }),

    // 상품 상세 조회
    getProductById: builder.query({
      query: (id) => `/products/${id}`,
      providesTags: (result, error, id) => [{ type: 'Product', id }],
    }),
  }),
})

export const { useGetProductsQuery, useGetProductByIdQuery } = productsApiSlice
