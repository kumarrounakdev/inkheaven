import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// main entry file
const rootEl = document.getElementById('root')

createRoot(rootEl).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
