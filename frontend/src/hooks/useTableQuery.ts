import { useEffect, useRef, useState } from 'react'
import type { SortOrder, TableChange, TableQuery } from '@/utils/listQuery'

export function useTableQuery(defaultSort: string, defaultOrder: SortOrder = 'asc') {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [sortField, setSortField] = useState(defaultSort)
  const [sortOrder, setSortOrder] = useState<SortOrder>(defaultOrder)
  const skipPageReset = useRef(true)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
    }, 300)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    if (skipPageReset.current) {
      skipPageReset.current = false
      return
    }
    setPage(1)
  }, [debouncedSearch])

  function onChange(change: TableChange) {
    if (change.pageSize !== undefined) {
      setPageSize(change.pageSize)
      setPage(1)
      return
    }
    if (change.sortField !== undefined || change.sortOrder !== undefined) {
      if (change.sortField !== undefined) setSortField(change.sortField)
      if (change.sortOrder !== undefined) setSortOrder(change.sortOrder)
      setPage(1)
      return
    }
    if (change.page !== undefined) setPage(change.page)
  }

  const query: TableQuery = {
    search: debouncedSearch,
    page,
    pageSize,
    sortField,
    sortOrder,
  }

  return { search, query, onSearch: setSearch, onChange }
}
