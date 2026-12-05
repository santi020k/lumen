import { createContext, use, useCallback, useState, type ReactNode } from 'react'
import Alert from '@mui/material/Alert'
import Snackbar from '@mui/material/Snackbar'

type Notify = (message: string) => void

const ToastContext = createContext<Notify | null>(null)

export function useToast(): Notify {
  const value = use(ToastContext)

  if (!value) throw new Error('useToast must be used inside ToastProvider')

  return value
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)
  const [open, setOpen] = useState(false)

  const notify = useCallback<Notify>(message => {
    setToast({ id: Date.now() + Math.random(), message })
    setOpen(true)
  }, [])

  return (
    <ToastContext value={notify}>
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
