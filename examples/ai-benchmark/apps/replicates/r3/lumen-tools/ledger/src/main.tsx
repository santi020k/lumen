import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@santi020k/lumen-react/styles/foundation.css'
import '@santi020k/lumen-react/styles/components/button.css'
import '@santi020k/lumen-react/styles/components/theme-toggle.css'
import '@santi020k/lumen-react/styles/components/stat.css'
import '@santi020k/lumen-react/styles/components/stat-label.css'
import '@santi020k/lumen-react/styles/components/stat-value.css'
import '@santi020k/lumen-react/styles/components/badge.css'
import '@santi020k/lumen-react/styles/components/table.css'
import '@santi020k/lumen-react/styles/components/search-field.css'
import '@santi020k/lumen-react/styles/components/select.css'
import '@santi020k/lumen-react/styles/components/empty.css'
import '@santi020k/lumen-react/styles/components/dialog.css'
import '@santi020k/lumen-react/styles/components/dialog-header.css'
import '@santi020k/lumen-react/styles/components/dialog-title.css'
import '@santi020k/lumen-react/styles/components/dialog-body.css'
import '@santi020k/lumen-react/styles/components/dialog-footer.css'
import '@santi020k/lumen-react/styles/components/dialog-close.css'
import '@santi020k/lumen-react/styles/components/input.css'
import '@santi020k/lumen-react/styles/components/number-field.css'
import '@santi020k/lumen-react/styles/components/label.css'
import '@santi020k/lumen-react/styles/components/field.css'
import '@santi020k/lumen-react/styles/components/field-error.css'
import '@santi020k/lumen-react/styles/components/date-picker.css'
import '@santi020k/lumen-react/styles/components/calendar.css'
import '@santi020k/lumen-react/styles/components/toast.css'
import '@santi020k/lumen-react/styles/components/toast-viewport.css'
import '@santi020k/lumen-react/styles/components/icon.css'
import './styles.css'
import { App } from './App'

const root = document.getElementById('root')

if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>
)
