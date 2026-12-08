export type SortOrder = 'asc' | 'desc'

export type ListParams = {
  limit: number
  offset: number
  q?: string
  sort: string
  order: SortOrder
}

export type TableQuery = {
  search: string
  page: number
  pageSize: number
  sortField: string
  sortOrder: SortOrder
}

export type TableChange = {
  page?: number
  pageSize?: number
  sortField?: string
  sortOrder?: SortOrder
}

export function toListParams(query: TableQuery): ListParams {
  return {
    limit: query.pageSize,
    offset: (query.page - 1) * query.pageSize,
    q: query.search || undefined,
    sort: query.sortField,
    order: query.sortOrder,
  }
}

export function toQueryString(params: ListParams): string {
  const search = new URLSearchParams()
  search.set('limit', String(params.limit))
  search.set('offset', String(params.offset))
  search.set('sort', params.sort)
  search.set('order', params.order)
  if (params.q) search.set('q', params.q)
  return search.toString()
}
