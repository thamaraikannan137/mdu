import { useNavigate } from 'react-router-dom'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Typography from '@mui/material/Typography'
import { ProgressCards } from '@/features/portal/components/ProgressCards'
import { usePortalDashboard } from '@/features/portal/usePortal'
import { formatDuration, platformLabels } from '@/features/customers/videoApi'
import { formatRupees } from '@/features/money/moneyApi'
import { dayjs } from '@/utils/dayjs'

export function CustomerDashboardPage() {
  const navigate = useNavigate()
  const month = dayjs().format('YYYY-MM')
  const dashboardQuery = usePortalDashboard(month)
  const data = dashboardQuery.data

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Typography variant="h5">{data?.customer.company_name ?? 'Dashboard'}</Typography>
          <Typography color="text.secondary">{dayjs().format('MMMM YYYY')}</Typography>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outlined" className="w-full sm:w-auto" onClick={() => navigate('/notes')}>
            Monthly notes
          </Button>
          <Button variant="outlined" className="w-full sm:w-auto" onClick={() => navigate('/payments')}>
            Payments
          </Button>
          <Button variant="contained" className="w-full sm:w-auto" onClick={() => navigate('/progress')}>
            Progress tracker
          </Button>
        </div>
      </div>
      {dashboardQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {dashboardQuery.isError ? <Alert severity="error">{dashboardQuery.error.message}</Alert> : null}
      {data ? (
        <>
          {data.pending_payments.length > 0 ? (
            <Alert severity="warning">
              <div className="flex flex-col gap-2">
                <Typography variant="body2">
                  Payment pending:{' '}
                  {formatRupees(data.pending_payments.reduce((sum, item) => sum + item.amount_paise, 0))}
                </Typography>
                <Button variant="outlined" color="inherit" className="w-full sm:w-auto" onClick={() => navigate('/payments')}>
                  View payments
                </Button>
              </div>
            </Alert>
          ) : null}
          <ProgressCards
            videos={data.videos}
            posters={data.posters}
            instagram={data.instagram}
            facebook={data.facebook}
            youtube={data.youtube}
            videoLimit={data.customer.video_limit}
            posterLimit={data.customer.poster_limit}
          />
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <Typography variant="body1">This month’s notes</Typography>
            {data.note.body ? (
              <Typography className="mt-2 whitespace-pre-wrap break-words">{data.note.body}</Typography>
            ) : (
              <Typography color="text.secondary" className="mt-2">
                No notes for this month yet
              </Typography>
            )}
          </div>
          <div className="flex flex-col gap-3">
            <Typography variant="body1">Recent posts</Typography>
            {data.recent_posts.length === 0 ? (
              <Typography color="text.secondary">Nothing posted this month</Typography>
            ) : (
              <ul className="m-0 flex list-none flex-col gap-3 p-0">
                {data.recent_posts.map((post) => (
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
          </div>
        </>
      ) : null}
    </div>
  )
}
