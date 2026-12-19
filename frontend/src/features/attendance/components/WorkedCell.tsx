import Typography from '@mui/material/Typography'
import { workedSummary } from '@/features/attendance/attendanceFormat'

export function WorkedCell({
  spans,
  empty,
}: {
  spans: { in_time: string; out_time: string | null }[]
  empty?: boolean
}) {
  if (empty) {
    return (
      <Typography variant="body2" className="text-slate-500">
        —
      </Typography>
    )
  }
  const summary = workedSummary(spans)
  if (!summary.duration && !summary.openSince) {
    return (
      <Typography variant="body2" className="text-slate-500">
        —
      </Typography>
    )
  }
  return (
    <div className="flex flex-col items-start gap-0.5 md:items-end">
      {summary.duration ? (
        <Typography className="text-sm font-semibold tabular-nums text-slate-900">{summary.duration}</Typography>
      ) : null}
      {summary.openSince ? (
        <Typography variant="body2" className="font-medium text-emerald-700">
          In since {summary.openSince}
        </Typography>
      ) : null}
    </div>
  )
}
