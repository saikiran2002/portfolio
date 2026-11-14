import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import AwardPage from './components/AwardPage'
import Vis2026Work from './components/Vis2026Work'
import { awards } from './data/content'
import './styles.css'

// Entry for awards/vis2026/index.html — the page for the award whose detail lives at that path
const award = awards.find((a) => a.detail?.path === 'awards/vis2026/')!

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AwardPage award={award} detail={award.detail!}>
      {(toRoot) => <Vis2026Work toRoot={toRoot} />}
    </AwardPage>
  </StrictMode>
)
