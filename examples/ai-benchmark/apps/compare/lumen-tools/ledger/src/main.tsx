import './styles'
import { ToastProvider } from '@santi020k/lumen-react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'

const root = document.getElementById('root')

if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    <ToastProvider placement="bottom-right" maxCount={4}>
      <App />
    </ToastProvider>
  </StrictMode>
)
