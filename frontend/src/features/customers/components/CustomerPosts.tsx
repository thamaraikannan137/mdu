import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { formatDuration, type CustomerPost, type CustomerPostInput, type Platform } from '@/features/customers/videoApi'
import { MonthPicker } from '@/components/ui/MonthPicker/MonthPicker'
import { useCreateCustomerPost, useCustomerPosts, useDeleteCustomerPost } from '@/features/customers/useCustomerPosts'
import { useIsMobile } from '@/hooks/useIsMobile'
import { dayjs } from '@/utils/dayjs'

const platforms: { key: Platform; label: string }[] = [
  { key: 'instagram', label: 'Instagram' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'youtube', label: 'YouTube' },
]

function emptyDraft(month: string): CustomerPostInput {
  const today = dayjs().format('YYYY-MM-DD')
  const postedOn = today.startsWith(month) ? today : `${month}-01`
  return {
    kind: 'video',
    description: '',
    posted_on: postedOn,
    instagram: false,
    facebook: false,
    youtube: false,
    duration_seconds: null,
  }
}

function planCopy(count: number, limit: number): { text: string; ink: string; percent: string } {
  if (limit <= 0) {
    return { text: count === 1 ? '1 posted' : `${count} posted`, ink: 'text-slate-600', percent: 'No plan set' }
  }
  const percent = `${Math.round((count / limit) * 100)}% of plan`
  if (count < limit) {
    const left = limit - count
    return { text: left === 1 ? '1 to go' : `${left} to go`, ink: 'text-amber-700', percent }
  }
  if (count === limit) return { text: 'Plan met', ink: 'text-emerald-700', percent }
  const extra = count - limit
  return { text: extra === 1 ? '+1 over plan' : `+${extra} over plan`, ink: 'text-blue-700', percent }
}

function PlanBlocks({ done, plan, label }: { done: number; plan: number; label: string }) {
  if (plan <= 0) {
    return null
  }
  const filled = Math.min(done, plan)
  const remaining = Math.max(plan - done, 0)
  const extra = Math.max(done - plan, 0)
  return (
    <div role="img" aria-label={`${done} of ${plan} ${label} done`} className="flex flex-wrap items-center gap-1">
      {Array.from({ length: filled }, (_, index) => (
        <span key={`done-${index}`} className="h-7 w-4 rounded-[3px] bg-[#111827]" />
      ))}
      {Array.from({ length: remaining }, (_, index) => (
        <span key={`left-${index}`} className="box-border h-7 w-4 rounded-[3px] border-[1.5px] border-[#9ca3af]" />
      ))}
      {extra > 0 ? <span className="mx-1 h-10 w-0.5 bg-[#111827]" /> : null}
      {Array.from({ length: extra }, (_, index) => (
        <span key={`extra-${index}`} className="h-7 w-4 rounded-[3px] bg-[#2563eb]" />
      ))}
    </div>
  )
}

function DeliverableRow({ label, count, limit }: { label: string; count: number; limit: number }) {
  const mark = planCopy(count, limit)
  return (
    <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:gap-5 sm:px-6">
      <div className="flex items-baseline gap-3 sm:w-40 sm:shrink-0">
        <Typography variant="body2" className="w-16 shrink-0 font-medium text-slate-900">
          {label}
        </Typography>
        <Typography className="tabular-nums tracking-tight">
          <span className="text-[28px] font-semibold text-slate-900">{count}</span>
          {limit > 0 ? <span className="text-[17px] text-slate-500">/{limit}</span> : null}
        </Typography>
      </div>
      <div className="min-w-0 flex-1">
        <PlanBlocks done={count} plan={limit} label={label.toLowerCase()} />
      </div>
      <div className="sm:w-28 sm:shrink-0 sm:text-right">
        <Typography variant="body2" className={`font-semibold ${mark.ink}`}>
          {mark.text}
        </Typography>
        <Typography variant="body2" className="tabular-nums text-slate-500">
          {mark.percent}
        </Typography>
      </div>
    </div>
  )
}

function platformChips(post: CustomerPost) {
  return platforms
    .filter((item) => post[item.key])
    .map((item) => (
      <span key={item.key} className="rounded-full border border-slate-200 px-2 py-0.5 text-xs text-slate-700">
        {item.label}
      </span>
    ))
}

export function CustomerPosts({
  customerId,
  canWrite,
  videoLimit,
  posterLimit,
  showTitle = true,
}: {
  customerId: string
  canWrite: boolean
  showTitle?: boolean
  videoLimit: number
  posterLimit: number
}) {
  const currentMonth = dayjs().format('YYYY-MM')
  const [month, setMonth] = useState(currentMonth)
  const [adding, setAdding] = useState(false)
  const [draft, setDraft] = useState<CustomerPostInput>(() => emptyDraft(currentMonth))
  const [minutes, setMinutes] = useState('0')
  const [seconds, setSeconds] = useState('30')
  const [formError, setFormError] = useState<string | null>(null)
  const postsQuery = useCustomerPosts(customerId, month)
  const createPost = useCreateCustomerPost(customerId)
  const deletePost = useDeleteCustomerPost(customerId)
  const isMobile = useIsMobile()
  const selected = platforms.filter((item) => draft[item.key]).map((item) => item.key)
  const monthLabel = dayjs(`${month}-01`).format('MMMM')
  const postCount = postsQuery.data?.items.length ?? 0

  function setPlatforms(next: Platform[]) {
    setDraft((current) => ({
      ...current,
      instagram: next.includes('instagram'),
      facebook: next.includes('facebook'),
      youtube: next.includes('youtube'),
    }))
    setFormError(null)
  }

  function save() {
    const description = draft.description.trim()
    if (description === '') {
      setFormError('Enter a description')
      return
    }
    const chosen = draft.instagram || draft.facebook || draft.youtube
    if (!chosen) {
      setFormError('Choose Instagram, Facebook, YouTube, or any combination')
      return
    }
    let duration: number | null = null
    if (draft.kind === 'video') {
      const minuteCount = Number(minutes)
      const secondCount = Number(seconds)
      if (!Number.isInteger(minuteCount) || minuteCount < 0 || minuteCount > 1440) {
        setFormError('Enter the minutes')
        return
      }
      if (!Number.isInteger(secondCount) || secondCount < 0 || secondCount > 59) {
        setFormError('Seconds must be from 0 to 59')
        return
      }
      duration = minuteCount * 60 + secondCount
      if (duration < 1) {
        setFormError('Enter a duration')
        return
      }
    }
    const input: CustomerPostInput = { ...draft, description, duration_seconds: duration }
    createPost.mutate(input, {
      onSuccess(post) {
        setMonth(post.posted_on.slice(0, 7))
        setAdding(false)
        setDraft(emptyDraft(post.posted_on.slice(0, 7)))
        setMinutes('0')
        setSeconds('30')
        setFormError(null)
      },
    })
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {showTitle ? <Typography variant="body1">Posted this month</Typography> : null}
        <MonthPicker month={month} onChange={setMonth} />
        {postsQuery.isSuccess ? (
          <Typography variant="body2" color="text.secondary">
            {postCount === 1 ? '1 post this month' : `${postCount} posts this month`}
          </Typography>
        ) : null}
        {canWrite ? (
          <Button
            variant="contained"
            className="w-full sm:ml-auto sm:w-auto"
            onClick={() => {
              setDraft(emptyDraft(month))
              setAdding((open) => !open)
              setFormError(null)
              createPost.reset()
            }}
          >
            {adding ? 'Close' : 'Add post'}
          </Button>
        ) : null}
      </div>
      {postsQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {postsQuery.isError ? <Alert severity="error">{postsQuery.error.message}</Alert> : null}
      {postsQuery.isSuccess ? (
        <>
          <div className="flex flex-col gap-4 lg:flex-row">
            <section aria-label="Deliverables this month" className="min-w-0 flex-1 rounded-[10px] border border-slate-200 bg-white">
              <div className="flex flex-col gap-1 px-4 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:px-6">
                <Typography className="text-[15px] font-semibold text-slate-900">Deliverables</Typography>
                <Typography variant="body2" color="text.secondary">
                  Done against {monthLabel} plan
                </Typography>
              </div>
              <DeliverableRow label="Videos" count={postsQuery.data.videos} limit={videoLimit} />
              <DeliverableRow label="Posters" count={postsQuery.data.posters} limit={posterLimit} />
            </section>
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4 lg:w-72 lg:shrink-0">
              <Typography variant="body2" className="font-medium text-slate-600">
                Published by platform
              </Typography>
              <div className="grid grid-cols-3 gap-3">
                <PlatformStat label="Instagram" value={postsQuery.data.instagram} dot="bg-fuchsia-600" />
                <PlatformStat label="Facebook" value={postsQuery.data.facebook} dot="bg-blue-700" />
                <PlatformStat label="YouTube" value={postsQuery.data.youtube} dot="bg-red-600" />
              </div>
            </div>
          </div>
          {adding ? (
            <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4">
              {formError ? <Alert severity="error">{formError}</Alert> : null}
              {createPost.isError ? <Alert severity="error">{createPost.error.message}</Alert> : null}
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  variant={draft.kind === 'video' ? 'contained' : 'outlined'}
                  className="w-full sm:w-auto"
                  onClick={() => setDraft((current) => ({ ...current, kind: 'video' }))}
                >
                  Video
                </Button>
                <Button
                  variant={draft.kind === 'poster' ? 'contained' : 'outlined'}
                  className="w-full sm:w-auto"
                  onClick={() => setDraft((current) => ({ ...current, kind: 'poster' }))}
                >
                  Poster
                </Button>
              </div>
              <TextField
                label="Description"
                value={draft.description}
                onChange={(event) => {
                  setDraft((current) => ({ ...current, description: event.target.value }))
                  setFormError(null)
                }}
                required
                multiline
                minRows={2}
                fullWidth
                slotProps={{ htmlInput: { maxLength: 500 } }}
              />
              <DatePicker
                label="Posted on"
                value={dayjs(draft.posted_on)}
                onChange={(value) => {
                  if (value?.isValid()) setDraft((current) => ({ ...current, posted_on: value.format('YYYY-MM-DD') }))
                }}
                slotProps={{ textField: { fullWidth: true, size: 'small' } }}
              />
              <div className="flex flex-col gap-2">
                <ToggleButtonGroup
                  value={selected}
                  onChange={(_, value: Platform[] | null) => setPlatforms(value ?? [])}
                  className="flex flex-col sm:flex-row"
                >
                  {platforms.map((item) => (
                    <ToggleButton key={item.key} value={item.key} className="w-full sm:w-auto">
                      {item.label}
                    </ToggleButton>
                  ))}
                </ToggleButtonGroup>
                <Button variant="text" className="w-full sm:w-auto" onClick={() => setPlatforms(['instagram', 'facebook', 'youtube'])}>
                  All platforms
                </Button>
              </div>
              {draft.kind === 'video' ? (
                <div className="grid grid-cols-2 gap-3">
                  <TextField
                    label="Minutes"
                    type="number"
                    value={minutes}
                    onChange={(event) => setMinutes(event.target.value)}
                    slotProps={{ htmlInput: { min: 0, max: 1440 } }}
                  />
                  <TextField
                    label="Seconds"
                    type="number"
                    value={seconds}
                    onChange={(event) => setSeconds(event.target.value)}
                    slotProps={{ htmlInput: { min: 0, max: 59 } }}
                  />
                </div>
              ) : null}
              <Button variant="contained" className="w-full sm:w-auto" loading={createPost.isPending} onClick={save}>
                Save post
              </Button>
            </div>
          ) : null}
          {deletePost.isError ? <Alert severity="error">{deletePost.error.message}</Alert> : null}
          {postsQuery.data.items.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              Nothing posted this month
            </Typography>
          ) : isMobile ? (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {postsQuery.data.items.map((post) => (
                <li key={post.id} className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Typography variant="body1" className="break-words font-semibold">
                        {post.description}
                      </Typography>
                      {post.kind === 'video' ? (
                        <Typography variant="body2" color="text.secondary">
                          Duration {formatDuration(post.duration_seconds)}
                        </Typography>
                      ) : null}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span
                          className={
                            post.kind === 'poster'
                              ? 'rounded-md bg-violet-50 px-2 py-0.5 text-xs font-semibold text-violet-700'
                              : 'rounded-md bg-cyan-50 px-2 py-0.5 text-xs font-semibold text-cyan-700'
                          }
                        >
                          {post.kind === 'video' ? 'Video' : 'Poster'}
                        </span>
                        <Typography variant="body2" color="text.secondary">
                          {dayjs(post.posted_on).format('D MMM')}
                        </Typography>
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">{platformChips(post)}</div>
                    </div>
                    {canWrite ? (
                      <IconButton
                        aria-label="Delete post"
                        disabled={deletePost.isPending}
                        onClick={() => deletePost.mutate(post.id)}
                      >
                        <DeleteOutlinedIcon />
                      </IconButton>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <Table>
                <TableHead>
                  <TableRow className="bg-slate-50">
                    <TableCell className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Post</TableCell>
                    <TableCell className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Type</TableCell>
                    <TableCell className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Date</TableCell>
                    <TableCell className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Platforms</TableCell>
                    <TableCell align="right" className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                      Actions
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {postsQuery.data.items.map((post) => (
                    <TableRow key={post.id} hover>
                      <TableCell>
                        <Typography variant="body2" className="font-semibold">
                          {post.description}
                        </Typography>
                        {post.kind === 'video' ? (
                          <Typography variant="body2" color="text.secondary">
                            Duration {formatDuration(post.duration_seconds)}
                          </Typography>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <span
                          className={
                            post.kind === 'poster'
                              ? 'rounded-md bg-violet-50 px-2 py-0.5 text-xs font-semibold text-violet-700'
                              : 'rounded-md bg-cyan-50 px-2 py-0.5 text-xs font-semibold text-cyan-700'
                          }
                        >
                          {post.kind === 'video' ? 'Video' : 'Poster'}
                        </span>
                      </TableCell>
                      <TableCell className="text-slate-600">{dayjs(post.posted_on).format('D MMM')}</TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1.5">{platformChips(post)}</div>
                      </TableCell>
                      <TableCell align="right">
                        {canWrite ? (
                          <IconButton
                            aria-label="Delete post"
                            disabled={deletePost.isPending}
                            onClick={() => deletePost.mutate(post.id)}
                          >
                            <DeleteOutlinedIcon />
                          </IconButton>
                        ) : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </>
      ) : null}
    </section>
  )
}

function PlatformStat({ label, value, dot }: { label: string; value: number; dot: string }) {
  return (
    <div className="flex flex-col gap-1">
      <Typography className="text-2xl font-bold">{value}</Typography>
      <Typography variant="body2" className="flex items-center gap-1.5 text-slate-600">
        <span className={`h-2 w-2 rounded-full ${dot}`} />
        {label}
      </Typography>
    </div>
  )
}
