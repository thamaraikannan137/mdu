import IconButton from '@mui/material/IconButton'
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { dayjs } from '@/utils/dayjs'

export type DayPickerProps = {
  date: string
  onChange: (date: string) => void
}

export function DayPicker({ date, onChange }: DayPickerProps) {
  function shift(amount: number) {
    onChange(dayjs(date).add(amount, 'day').format('YYYY-MM-DD'))
  }

  return (
    <div className="flex w-full items-center sm:w-auto">
      <IconButton aria-label="Previous day" className="shrink-0" onClick={() => shift(-1)}>
        <ChevronLeftIcon />
      </IconButton>
      <div className="min-w-0 flex-1 sm:w-44 sm:flex-none">
        <DatePicker
          format="D MMM YYYY"
          value={dayjs(date)}
          onChange={(value) => {
            if (!value?.isValid()) return
            onChange(value.format('YYYY-MM-DD'))
          }}
          slotProps={{
            textField: {
              size: 'small',
              fullWidth: true,
              slotProps: { htmlInput: { 'aria-label': 'Date' } },
            },
          }}
        />
      </div>
      <IconButton aria-label="Next day" className="shrink-0" onClick={() => shift(1)}>
        <ChevronRightIcon />
      </IconButton>
    </div>
  )
}
