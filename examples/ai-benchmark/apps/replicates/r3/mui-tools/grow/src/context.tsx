import { createContext, use, useCallback, useMemo, useState, type ReactNode } from 'react'
import Alert from '@mui/material/Alert'
import Snackbar from '@mui/material/Snackbar'
import type { Density } from './theme'

interface DensityValue {
  density: Density
  setDensity: (density: Density) => void
}

export const DensityContext = createContext<DensityValue | null>(null)

export function useDensity(): DensityValue {
  const value = use(DensityContext)

  if (!value) throw new Error('useDensity must be used inside the app providers')

  return value
}

type Notify = (message: string) => void

const ToastContext = createContext<Notify | null>(null)

export function useToast(): Notify {
  const value = use(ToastContext)

  if (!value) throw new Error('useToast must be used inside ToastProvider')

  return value
}

interface Toast {
  id: number
  message: string
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null)
  const [open, setOpen] = useState(false)

  const notify = useCallback<Notify>(message => {
    setToast({ id: Date.now() + Math.random(), message })
    setOpen(true)
  }, [])

  const value = useMemo(() => notify, [notify])

  return (
    <ToastContext value={value}>
      {children}
      <Snackbar
        key={toast?.id}
        open={open}
        autoHideDuration={4000}
        onClose={(_event, reason) => {
          if (reason !== 'clickaway') setOpen(false)
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity="success" variant="filled" role="status" onClose={() => setOpen(false)} sx={{ width: '100%' }}>
          {toast?.message}
        </Alert>
      </Snackbar>
    </ToastContext>
  )
}
