import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

import { startDrafts } from './drafts'

const root = createRoot(document.getElementById('root')!)
root.render(<p role="status">Opening recap…</p>)
startDrafts().then(() => root.render(<StrictMode><App /></StrictMode>))
