import { useState, type MouseEvent } from 'react'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import IconButton from '@mui/material/IconButton'
import InputAdornment from '@mui/material/InputAdornment'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import VisibilityIcon from '@mui/icons-material/Visibility'
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff'
import {
  type CredentialPlatform,
  type CustomerCredential,
} from '@/features/customers/customerApi'
import { useCustomerCredentials, useSaveCustomerCredentials } from '@/features/customers/useCustomers'

const platforms: { key: CredentialPlatform; label: string }[] = [
  { key: 'instagram', label: 'Instagram' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'email', label: 'Email' },
  { key: 'youtube', label: 'YouTube' },
]

function emptyItems(): CustomerCredential[] {
  return platforms.map((platform) => ({
    platform: platform.key,
    username: '',
    password: '',
    page_url: '',
  }))
}

function linkProblem(items: CustomerCredential[]): string | null {
  const broken = items.find((item) => item.page_url.trim() !== '' && !/^https?:\/\//.test(item.page_url.trim()))
  if (!broken) return null
  const label = platforms.find((platform) => platform.key === broken.platform)?.label ?? 'Page'
  return `${label} page link must start with http:// or https://`
}

export function CustomerCredentials({ customerId, canWrite }: { customerId: string; canWrite: boolean }) {
  const credentialsQuery = useCustomerCredentials(customerId)
  const saveCredentials = useSaveCustomerCredentials(customerId)
  const [loadedId, setLoadedId] = useState('')
  const [items, setItems] = useState<CustomerCredential[]>(emptyItems)
  const [visible, setVisible] = useState<Partial<Record<CredentialPlatform, boolean>>>({})
  const [formError, setFormError] = useState<string | null>(null)

  if (credentialsQuery.data && credentialsQuery.data.customer_id !== loadedId) {
    setLoadedId(credentialsQuery.data.customer_id)
    setItems(credentialsQuery.data.items)
    setFormError(null)
    saveCredentials.reset()
  }

  function updateItem(platform: CredentialPlatform, field: 'username' | 'password' | 'page_url', value: string) {
    setItems((current) => current.map((item) => (item.platform === platform ? { ...item, [field]: value } : item)))
  }

  function save() {
    const problem = linkProblem(items)
    setFormError(problem)
    if (problem) return
    saveCredentials.mutate(
      items.map((item) => ({
        ...item,
        username: item.username.trim(),
        password: item.password,
        page_url: item.page_url.trim(),
      })),
      {
        onSuccess(saved) {
          setItems(saved.items)
          setFormError(null)
        },
      },
    )
  }

  const message = formError ?? (saveCredentials.isError ? saveCredentials.error.message : null)

  return (
    <section className="flex flex-col gap-3">
      {credentialsQuery.isPending ? (
        <div className="flex justify-center p-8">
          <CircularProgress />
        </div>
      ) : null}
      {credentialsQuery.isError ? <Alert severity="error">{credentialsQuery.error.message}</Alert> : null}
      {credentialsQuery.isSuccess ? (
        <>
          {message ? <Alert severity="error">{message}</Alert> : null}
          <div className="flex flex-col gap-3">
            {platforms.map((platform) => {
              const item = items.find((entry) => entry.platform === platform.key)
              const shown = visible[platform.key] === true
              return (
                <div key={platform.key} className="rounded-xl border border-slate-200 bg-white p-4">
                  <Typography variant="body1" className="mb-3">
                    {platform.label}
                  </Typography>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <TextField
                      label="Username"
                      fullWidth
                      value={item?.username ?? ''}
                      disabled={!canWrite || saveCredentials.isPending}
                      onChange={(event) => updateItem(platform.key, 'username', event.target.value)}
                    />
                    <TextField
                      label="Password"
                      type={shown ? 'text' : 'password'}
                      fullWidth
                      value={item?.password ?? ''}
                      disabled={!canWrite || saveCredentials.isPending}
                      autoComplete="new-password"
                      onChange={(event) => updateItem(platform.key, 'password', event.target.value)}
                      slotProps={{
                        input: {
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton
                                type="button"
                                edge="end"
                                aria-label={shown ? `Hide ${platform.label} password` : `Show ${platform.label} password`}
                                onMouseDown={(event: MouseEvent<HTMLButtonElement>) => event.preventDefault()}
                                onClick={() =>
                                  setVisible((current) => ({ ...current, [platform.key]: !current[platform.key] }))
                                }
                              >
                                {shown ? <VisibilityOffIcon /> : <VisibilityIcon />}
                              </IconButton>
                            </InputAdornment>
                          ),
                        },
                      }}
                    />
                    <TextField
                      label="Page link"
                      fullWidth
                      value={item?.page_url ?? ''}
                      disabled={!canWrite || saveCredentials.isPending}
                      placeholder="https://"
                      onChange={(event) => updateItem(platform.key, 'page_url', event.target.value)}
                    />
                  </div>
                </div>
              )
            })}
          </div>
          {canWrite ? (
            <div className="flex justify-end">
              <Button variant="contained" className="w-full sm:w-auto" loading={saveCredentials.isPending} onClick={save}>
                Save credentials
              </Button>
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  )
}
