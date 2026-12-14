import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Preview from './App.tsx'
import Online from './Online'
const offline =
  location.protocol === 'file:' ||
  new URLSearchParams(location.search).has('demo')

createRoot(document.getElementById('root')!).render(
  <StrictMode>{offline ? <Preview /> : <Online />}</StrictMode>,
)
