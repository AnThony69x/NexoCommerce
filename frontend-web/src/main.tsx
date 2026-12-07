import { LazyMotion } from 'motion/react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import ErrorBoundary from './components/common/ErrorBoundary.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Las animaciones se cargan después del primer pintado: el archivo principal solo trae el componente mínimo `m`. */}
    <LazyMotion features={() => import('./lib/motionFeatures').then((modulo) => modulo.default)} strict>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </LazyMotion>
  </StrictMode>,
)
