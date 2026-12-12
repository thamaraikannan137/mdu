import IconButton from '@mui/material/IconButton'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { dayjs } from '@/utils/dayjs'

export type MonthPickerProps = {
  month: string
  onChange: (month: string) => void
}

export function MonthPicker({ month, onChange }: MonthPickerProps) {
  const maxMonth = dayjs().format('YYYY-MM')

  function shift(amount: number) {
    const next = dayjs(`${month}-01`).add(amount, 'month').format('YYYY-MM')
    if (next > maxMonth) return
    onChange(next)
  }

  return (
    <div className="flex w-full items-center sm:w-auto">
      <IconButton aria-label="Previous month" className="shrink-0" onClick={() => shift(-1)}>
        <ChevronLeftIcon />
      </IconButton>
      <div className="min-w-0 flex-1 sm:w-44 sm:flex-none">
        <DatePicker
          views={['year', 'month']}
          openTo="month"
          format="MMMM YYYY"
          value={dayjs(`${month}-01`)}
          maxDate={dayjs().endOf('month')}
          onChange={(value) => {
            if (!value?.isValid()) return
            const next = value.format('YYYY-MM')
            if (next > maxMonth) return
            onChange(next)
          }}
          slotProps={{
            textField: {
              size: 'small',
              fullWidth: true,
              slotProps: { htmlInput: { 'aria-label': 'Month' } },
            },
          }}
        />
      </div>
      <IconButton aria-label="Next month" className="shrink-0" disabled={month >= maxMonth} onClick={() => shift(1)}>
        <ChevronRightIcon />
      </IconButton>
    </div>
  )
}
