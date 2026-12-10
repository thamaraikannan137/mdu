import Typography from '@mui/material/Typography'

export function BrandMark({ large = false }: { large?: boolean }) {
  return (
    <div className={`flex items-center ${large ? 'flex-col gap-3' : 'gap-2'}`}>
      <span
        className={`flex items-center justify-center rounded-lg bg-[#1677ff] font-semibold text-white ${large ? 'h-12 w-12 text-lg' : 'h-8 w-8 text-sm'}`}
      >
        M
      </span>
      <div className={large ? 'text-center' : 'min-w-0'}>
        {large ? (
          <Typography variant="h5" className="font-semibold tracking-tight text-slate-900">
            mdusofttech
          </Typography>
        ) : (
          <span className="block text-base font-semibold tracking-tight text-slate-900">mdusofttech</span>
        )}
        {large ? (
          <Typography variant="body2" color="text.secondary">
            Sign in to your account
          </Typography>
        ) : null}
      </div>
    </div>
  )
}
