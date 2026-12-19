import { useState } from 'react'
import Alert from '@mui/material/Alert'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import { MonthPicker } from '@/components/ui/MonthPicker/MonthPicker'
import { formatDuration, platformLabels } from '@/features/customers/videoApi'
import { ProgressCards } from '@/features/portal/components/ProgressCards'
import { usePortalProgress } from '@/features/portal/usePortal'
import { dayjs } from '@/utils/dayjs'

export function PortalProgressPage() {
  const currentMonth = dayjs().format('YYYY-MM')
  const [month, setMonth] = useState(currentMonth)
  const progressQuery = usePortalProgress(month)

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Typography variant="h5">Progress tracker</Typography>
          <Typography color="text.secondary">Videos and posters posted for you this month</Typography>
        </div>
        <MonthPicker month={month} onChange={setMonth} />
      </div>
      {progressQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {progressQuery.isError ? <Alert severity="error">{progressQuery.error.message}</Alert> : null}
      {progressQuery.isSuccess ? (
        <>
          <ProgressCards
            videos={progressQuery.data.videos}
            posters={progressQuery.data.posters}
            instagram={progressQuery.data.instagram}
            facebook={progressQuery.data.facebook}
            youtube={progressQuery.data.youtube}
            videoLimit={progressQuery.data.video_limit}
            posterLimit={progressQuery.data.poster_limit}
          />
          {progressQuery.data.items.length === 0 ? (
            <Typography color="text.secondary">Nothing posted this month</Typography>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {progressQuery.data.items.map((post) => (
                <li key={post.id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <Typography variant="body1" className="break-words">
                    {post.description}
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {post.kind === 'video' ? 'Video' : 'Poster'} · {dayjs(post.posted_on).format('D MMM')} ·{' '}
                    {platformLabels(post)}
                  </Typography>
                  {post.kind === 'video' ? (
                    <Typography variant="body2" color="text.secondary">
                      {formatDuration(post.duration_seconds)}
                    </Typography>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </>
      ) : null}
    </div>
  )
}
