import { useState } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'
import DeleteOutlinedIcon from '@mui/icons-material/DeleteOutlined'
import { DatePicker } from '@mui/x-date-pickers/DatePicker'
import { formatDuration, platformLabels, type CustomerPostInput, type Platform } from '@/features/customers/videoApi'
import { useCreateCustomerPost, useCustomerPosts, useDeleteCustomerPost } from '@/features/customers/useCustomerPosts'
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

export function CustomerPosts({
  customerId,
  canWrite,
  videoLimit,
  posterLimit,
}: {
  customerId: string
  canWrite: boolean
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
  const selected = platforms.filter((item) => draft[item.key]).map((item) => item.key)

  function shiftMonth(amount: number) {
    setMonth(dayjs(`${month}-01`).add(amount, 'month').format('YYYY-MM'))
  }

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
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Typography variant="h6">Posted this month</Typography>
          <Typography color="text.secondary">{dayjs(`${month}-01`).format('MMMM YYYY')}</Typography>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button variant="outlined" className="w-full sm:w-auto" onClick={() => shiftMonth(-1)}>
            Previous
          </Button>
          <Button
            variant="outlined"
            className="w-full sm:w-auto"
            disabled={month >= currentMonth}
            onClick={() => shiftMonth(1)}
          >
            Next
          </Button>
          {canWrite ? (
            <Button
              variant="contained"
              className="w-full sm:w-auto"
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
      </div>
      {postsQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {postsQuery.isError ? <Alert severity="error">{postsQuery.error.message}</Alert> : null}
      {postsQuery.isSuccess ? (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            <SummaryCard label="Videos" value={postsQuery.data.videos} limit={videoLimit} />
            <SummaryCard label="Posters" value={postsQuery.data.posters} limit={posterLimit} />
            <SummaryCard label="Instagram" value={postsQuery.data.instagram} />
            <SummaryCard label="Facebook" value={postsQuery.data.facebook} />
            <SummaryCard label="YouTube" value={postsQuery.data.youtube} />
          </div>
          {adding ? (
            <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4">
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
            <Typography color="text.secondary">Nothing posted this month</Typography>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-3 p-0">
              {postsQuery.data.items.map((post) => (
                <li key={post.id} className="rounded-lg border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Typography className="font-medium break-words">{post.description}</Typography>
                      <Typography color="text.secondary">
                        {post.kind === 'video' ? 'Video' : 'Poster'} · {dayjs(post.posted_on).format('D MMM')} ·{' '}
                        {platformLabels(post)}
                      </Typography>
                      {post.kind === 'video' ? (
                        <Typography color="text.secondary">{formatDuration(post.duration_seconds)}</Typography>
                      ) : null}
                    </div>
                    {canWrite ? (
                      <IconButton
                        aria-label="Remove post"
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
          )}
        </>
      ) : null}
    </section>
  )
}

function limitMark(count: number, limit: number): { text: string; border: string; ink: string } {
  const gap = count - limit
  if (gap === 0) return { text: 'On target', border: 'border-emerald-500', ink: 'text-emerald-700' }
  if (gap < 0) {
    const short = -gap
    return { text: short === 1 ? '1 short' : `${short} short`, border: 'border-amber-500', ink: 'text-amber-700' }
  }
  return { text: gap === 1 ? '1 over' : `${gap} over`, border: 'border-red-500', ink: 'text-red-700' }
}

function SummaryCard({ label, value, limit }: { label: string; value: number; limit?: number }) {
  const mark = limit === undefined ? null : limitMark(value, limit)
  return (
    <Card className={`border-2 ${mark ? mark.border : 'border-slate-200'}`}>
      <div className="flex flex-col gap-1 p-3 sm:p-4">
        <Typography variant="body2" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h5">
          {value}
          {limit === undefined ? null : <span className="text-base font-normal text-slate-500"> / {limit}</span>}
        </Typography>
        {mark ? <p className={`m-0 text-sm font-medium ${mark.ink}`}>{mark.text}</p> : null}
      </div>
    </Card>
  )
}
