import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import LabPage from './lab/LabPage'
import './styles.css'
import './lab/lab.css'

// Entry for lab/index.html: the physics simulations behind the homepage's space themes
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LabPage />
  </StrictMode>
)
