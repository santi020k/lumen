import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode, SyntheticEvent } from 'react'
import Alert from '@mui/material/Alert'
import Snackbar from '@mui/material/Snackbar'

type Severity = 'success' | 'info' | 'warning' | 'error'

interface Toast {
  key: number
  message: string
  severity: Severity
}

type ShowToast = (message: string, severity?: Severity) => void

const ToastContext = createContext<ShowToast | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null)
  const [open, setOpen] = useState(false)

  const show = useCallback<ShowToast>((message, severity = 'success') => {
    setToast({ key: Date.now(), message, severity })
    setOpen(true)
  }, [])

  const handleClose = (_event?: SyntheticEvent | Event | null, reason?: string) => {
    if (reason === 'clickaway') return
    setOpen(false)
  }

  const value = useMemo(() => show, [show])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Snackbar
        key={toast?.key}
        open={open}
        autoHideDuration={5000}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => handleClose()}
          severity={toast?.severity ?? 'success'}
          variant="filled"
          closeText="Dismiss notification"
          sx={{ width: '100%', alignItems: 'center' }}
        >
          {toast?.message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  )
}

export function useToast(): ShowToast {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}
