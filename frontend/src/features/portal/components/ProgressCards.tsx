import Card from '@mui/material/Card'
import Typography from '@mui/material/Typography'

function limitMark(count: number, limit: number): { text: string; ink: string } {
  const gap = count - limit
  if (gap === 0) return { text: 'On target', ink: 'text-emerald-700' }
  if (gap < 0) {
    const short = -gap
    return { text: short === 1 ? '1 short' : `${short} short`, ink: 'text-amber-700' }
  }
  return { text: gap === 1 ? '1 over' : `${gap} over`, ink: 'text-red-700' }
}

export function ProgressCards({
  videos,
  posters,
  instagram,
  facebook,
  youtube,
  videoLimit,
  posterLimit,
}: {
  videos: number
  posters: number
  instagram: number
  facebook: number
  youtube: number
  videoLimit: number
  posterLimit: number
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      <SummaryCard label="Videos" value={videos} limit={videoLimit} />
      <SummaryCard label="Posters" value={posters} limit={posterLimit} />
      <SummaryCard label="Instagram" value={instagram} />
      <SummaryCard label="Facebook" value={facebook} />
      <SummaryCard label="YouTube" value={youtube} />
    </div>
  )
}

function SummaryCard({ label, value, limit }: { label: string; value: number; limit?: number }) {
  const mark = limit === undefined ? null : limitMark(value, limit)
  return (
    <Card variant="outlined" className="border-slate-200 shadow-none">
      <div className="flex flex-col gap-1 p-3 sm:p-4">
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="body1">
          {value}
          {limit === undefined ? null : <span className="text-slate-500"> / {limit}</span>}
        </Typography>
        {mark ? (
          <Typography variant="body2" className={mark.ink}>
            {mark.text}
          </Typography>
        ) : null}
      </div>
    </Card>
  )
}
