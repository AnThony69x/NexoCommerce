import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import BarraModoAdmin from '../components/common/BarraModoAdmin'
import CargandoPagina from '../components/common/CargandoPagina'
import FloatingCartButton from '../components/common/FloatingCartButton'
import Footer from '../components/common/Footer'
import Header from '../components/common/Header'

export default function PublicLayout() {
  const { pathname } = useLocation()

  return (
    <div className="min-h-screen bg-stone-50">
      {/* Skip link: permite saltar el header con el teclado. */}
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-stone-800 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Saltar al contenido
      </a>

      <BarraModoAdmin />
      <Header />

      <div id="contenido" tabIndex={-1} className="outline-none">
        {/* La página entra con un fundido corto en vez de aparecer de golpe; la altura mínima evita que el pie suba y baje. */}
        <div key={pathname} className="pagina-aparece min-h-[70vh]">
          <Suspense fallback={<CargandoPagina />}>
            <Outlet />
          </Suspense>
        </div>
      </div>

      <Footer />

      <FloatingCartButton />
    </div>
  )
}
