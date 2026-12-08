import type { ReactNode } from 'react'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TablePagination from '@mui/material/TablePagination'
import TableRow from '@mui/material/TableRow'
import TableSortLabel from '@mui/material/TableSortLabel'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import type { SortOrder, TableChange } from '@/utils/listQuery'

export type DataColumn<T> = {
  key: string
  title: string
  sortable?: boolean
  render: (row: T) => ReactNode
}

export type DataTableProps<T> = {
  columns: DataColumn<T>[]
  rows: T[]
  rowKey: (row: T) => string
  total: number
  page: number
  pageSize: number
  search: string
  sortField: string
  sortOrder: SortOrder
  searchPlaceholder: string
  emptyText: string
  onSearch: (value: string) => void
  onChange: (change: TableChange) => void
  onRowClick?: (row: T) => void
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  total,
  page,
  pageSize,
  search,
  sortField,
  sortOrder,
  searchPlaceholder,
  emptyText,
  onSearch,
  onChange,
  onRowClick,
}: DataTableProps<T>) {
  function sortBy(key: string) {
    if (sortField === key) {
      onChange({ sortOrder: sortOrder === 'asc' ? 'desc' : 'asc' })
      return
    }
    onChange({ sortField: key, sortOrder: 'asc' })
  }

  return (
    <div className="flex flex-col gap-3">
      <TextField
        label="Search"
        size="small"
        value={search}
        placeholder={searchPlaceholder}
        onChange={(event) => onSearch(event.target.value)}
        className="w-full md:max-w-xs"
      />
      {rows.length === 0 ? (
        <Typography color="text.secondary">{emptyText}</Typography>
      ) : (
        <>
          <ul className="m-0 flex list-none flex-col gap-3 p-0 md:hidden">
            {rows.map((row) => {
              const title = columns[0]
              const rest = columns.slice(1)
              return (
                <li key={rowKey(row)}>
                  <button
                    type="button"
                    className="w-full rounded-lg border border-slate-200 bg-white p-4 text-left"
                    onClick={() => onRowClick?.(row)}
                  >
                    {title ? <div className="text-base font-medium">{title.render(row)}</div> : null}
                    <dl className="mt-3 flex flex-col gap-2">
                      {rest.map((column) => (
                        <div key={column.key} className="flex items-start justify-between gap-3">
                          <dt className="text-sm text-slate-500">{column.title}</dt>
                          <dd className="text-right text-sm">{column.render(row)}</dd>
                        </div>
                      ))}
                    </dl>
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="hidden overflow-hidden rounded-lg border border-slate-200 bg-white md:block">
            <Table size="small">
              <TableHead>
                <TableRow>
                  {columns.map((column) => (
                    <TableCell key={column.key} sortDirection={sortField === column.key ? sortOrder : false}>
                      {column.sortable ? (
                        <TableSortLabel
                          active={sortField === column.key}
                          direction={sortField === column.key ? sortOrder : 'asc'}
                          onClick={() => sortBy(column.key)}
                        >
                          {column.title}
                        </TableSortLabel>
                      ) : (
                        column.title
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow
                    key={rowKey(row)}
                    hover={Boolean(onRowClick)}
                    onClick={() => onRowClick?.(row)}
                    className={onRowClick ? 'cursor-pointer' : undefined}
                  >
                    {columns.map((column) => (
                      <TableCell key={column.key} className="whitespace-normal">
                        {column.render(row)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}
      <TablePagination
        component="div"
        count={total}
        page={Math.max(page - 1, 0)}
        rowsPerPage={pageSize}
        onPageChange={(_, nextPage) => onChange({ page: nextPage + 1 })}
        onRowsPerPageChange={(event) => onChange({ pageSize: Number(event.target.value) })}
        rowsPerPageOptions={[10, 20, 50]}
      />
    </div>
  )
}
