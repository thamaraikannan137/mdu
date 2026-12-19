import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import CloseIcon from '@mui/icons-material/Close'
import { TimePicker } from '@mui/x-date-pickers/TimePicker'
import type { DraftSpan } from '@/features/attendance/attendanceFormat'
import { dayjs } from '@/utils/dayjs'

function parseTime(value: string) {
  if (!value) return null
  const parsed = dayjs(value, 'HH:mm', true)
  return parsed.isValid() ? parsed : null
}

export type AttendanceTimesProps = {
  spans: DraftSpan[]
  onChange: (spans: DraftSpan[]) => void
}

export function AttendanceTimes({ spans, onChange }: AttendanceTimesProps) {
  function update(index: number, field: keyof DraftSpan, value: string) {
    onChange(spans.map((span, spanIndex) => (spanIndex === index ? { ...span, [field]: value } : span)))
  }

  return (
    <div className="flex flex-col gap-2">
      {spans.map((span, index) => (
        <div key={index} className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="w-full sm:w-36">
            <TimePicker
              ampm
              format="hh:mm A"
              value={parseTime(span.in_time)}
              onChange={(value) => update(index, 'in_time', value ? value.format('HH:mm') : '')}
              slotProps={{
                textField: {
                  size: 'small',
                  fullWidth: true,
                  slotProps: { htmlInput: { 'aria-label': 'In time', placeholder: 'In' } },
                },
              }}
            />
          </div>
          <span className="hidden text-slate-400 sm:inline">–</span>
          <div className="w-full sm:w-36">
            <TimePicker
              ampm
              format="hh:mm A"
              value={parseTime(span.out_time)}
              onChange={(value) => update(index, 'out_time', value ? value.format('HH:mm') : '')}
              slotProps={{
                textField: {
                  size: 'small',
                  fullWidth: true,
                  slotProps: { htmlInput: { 'aria-label': 'Out time', placeholder: 'Out' } },
                },
              }}
            />
          </div>
          <IconButton
            aria-label="Remove session"
            className="self-end sm:self-center"
            onClick={() => onChange(spans.filter((_, spanIndex) => spanIndex !== index))}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </div>
      ))}
      <div>
        <Button variant="text" className="px-0" onClick={() => onChange([...spans, { in_time: '', out_time: '' }])}>
          + Add session
        </Button>
      </div>
    </div>
  )
}
