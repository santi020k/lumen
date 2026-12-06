import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ToastProvider } from '@santi020k/lumen-react'
import './styles'
import './app.css'
import { App } from './App'

const root = document.getElementById('root')

if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    <ToastProvider placement="bottom-right">
      <App />
    </ToastProvider>
  </StrictMode>
)
