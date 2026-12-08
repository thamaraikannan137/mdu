import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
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
          <TimePicker
            label="In"
            ampm={false}
            format="HH:mm"
            value={parseTime(span.in_time)}
            onChange={(value) => update(index, 'in_time', value ? value.format('HH:mm') : '')}
            slotProps={{ textField: { size: 'small', fullWidth: true } }}
            className="w-full sm:w-36"
          />
          <span className="hidden text-slate-400 sm:inline">–</span>
          <TimePicker
            label="Out"
            ampm={false}
            format="HH:mm"
            value={parseTime(span.out_time)}
            onChange={(value) => update(index, 'out_time', value ? value.format('HH:mm') : '')}
            slotProps={{ textField: { size: 'small', fullWidth: true } }}
            className="w-full sm:w-36"
          />
          <IconButton
            aria-label="Remove time"
            className="self-end sm:self-center"
            onClick={() => onChange(spans.filter((_, spanIndex) => spanIndex !== index))}
          >
            <DeleteOutlinedIcon />
          </IconButton>
        </div>
      ))}
      <div>
        <Button variant="text" onClick={() => onChange([...spans, { in_time: '', out_time: '' }])}>
          Add time
        </Button>
      </div>
    </div>
  )
}
