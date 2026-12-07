import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import CargandoPagina from '../components/common/CargandoPagina'
import { BoxIcon } from '../components/icons/box'
import { ClipboardCheckIcon } from '../components/icons/clipboard-check'
import { CookingPotIcon } from '../components/icons/cooking-pot'
import { CreditCardIcon } from '../components/icons/credit-card'
import { FileTextIcon } from '../components/icons/file-text'
import { GalleryThumbnailsIcon } from '../components/icons/gallery-thumbnails'
import { LayersIcon } from '../components/icons/layers'
import { LayoutGridIcon } from '../components/icons/layout-grid'
import { SettingsIcon } from '../components/icons/settings'
import { UsersIcon } from '../components/icons/users'
import { useAuth } from '../hooks/useAuth'
import logo from '../assets/logo.png'

const navegacion = [
  { titulo: 'Dashboard', href: '/admin', Icono: LayoutGridIcon },
  { titulo: 'Productos', href: '/admin/productos', Icono: BoxIcon },
  { titulo: 'Categorías', href: '/admin/categorias', Icono: LayersIcon },
  { titulo: 'Pedidos', href: '/admin/pedidos', Icono: ClipboardCheckIcon },
  { titulo: 'Pagos', href: '/admin/pagos', Icono: CreditCardIcon },
  { titulo: 'Usuarios', href: '/admin/usuarios', Icono: UsersIcon },
  { titulo: 'Publicaciones', href: '/admin/publicaciones', Icono: FileTextIcon },
  { titulo: 'Multimedia', href: '/admin/multimedia', Icono: GalleryThumbnailsIcon },
  { titulo: 'Producción', href: '/admin/produccion', Icono: CookingPotIcon },
  { titulo: 'Configuración', href: '/admin/configuracion', Icono: SettingsIcon },
]

const grupos = [
  { titulo: 'Resumen', indices: [0] },
  { titulo: 'Operaciones', indices: [3, 4, 8] },
  { titulo: 'Catálogo y contenido', indices: [1, 2, 6, 7] },
  { titulo: 'Administración', indices: [5, 9] },
]

function ItemNavegacion({ item, onNavegar }: { item: (typeof navegacion)[number]; onNavegar?: () => void }) {
  return (
    <NavLink
      to={item.href}
      end={item.href === '/admin'}
      onClick={onNavegar}
      className={({ isActive }) => claseEnlace(isActive)}
    >
      <span aria-hidden="true" className="inline-flex shrink-0"><item.Icono size={20} /></span>
      {item.titulo}
    </NavLink>
  )
}

function claseEnlace(activo: boolean): string {
  const base =
    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-rose-300'
  return activo
    ? `${base} bg-rose-100 font-semibold text-stone-950`
    : `${base} text-stone-300 hover:bg-white/5 hover:text-white`
}

function SidebarContenido({ onNavegar }: { onNavegar?: () => void }) {
  const { user } = useAuth()
  return (
    <div className="flex h-full flex-col">
      <Link
        to="/"
        onClick={onNavegar}
        className="mb-4 flex items-center gap-2 px-2 pt-1"
      >
        <img src={logo} alt="" aria-hidden="true" className="h-8 w-8" />
        <span className="leading-tight">
          <span className="block text-sm font-semibold text-white">
            Dulces Aesca
          </span>
          <span className="block text-[11px] text-stone-400">
            Administración
          </span>
        </span>
      </Link>

      <nav aria-label="Navegación administrativa" className="flex-1 space-y-1">
        {grupos.map(({ titulo, indices }) => (
          <div key={titulo} className="space-y-1 pt-3">
            <p className="px-3 text-xs font-semibold uppercase tracking-wide text-stone-300">{titulo}</p>
            {indices.map((indice) => (
              <ItemNavegacion key={navegacion[indice].href} item={navegacion[indice]} onNavegar={onNavegar} />
            ))}
          </div>
        ))}
      </nav>

      <div className="mt-4 rounded-xl bg-white/5 p-3">
        <p className="truncate text-xs font-medium text-white">
          {user?.nombre_completo ?? 'Administración'}
        </p>
        <p className="truncate text-[11px] text-stone-400">
          {user?.correo ?? ''}
        </p>
      </div>
    </div>
  )
}

export default function AdminLayout() {
  const [menuAbierto, setMenuAbierto] = useState(false)

  const menu = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const escritorio = window.matchMedia('(min-width: 64rem)')
    const cerrarAlAmpliar = () => {
      if (escritorio.matches) menu.current?.close()
    }
    escritorio.addEventListener('change', cerrarAlAmpliar)
    return () => escritorio.removeEventListener('change', cerrarAlAmpliar)
  }, [])

  return (
    <div className="min-h-screen bg-stone-100">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => { menu.current?.showModal(); setMenuAbierto(true) }}
              className="inline-flex h-11 w-11 shrink-0 focus-visible:outline-2 focus-visible:outline-rose-800 items-center justify-center rounded-lg border border-stone-300 text-sm font-semibold text-stone-700 lg:hidden"
              aria-label="Abrir menú administrativo"
              aria-expanded={menuAbierto}
              aria-controls="admin-menu"
              aria-haspopup="dialog"
            >
              ☰
            </button>
            <div>
              <p className="text-base font-semibold text-stone-800">
                Panel de administración
              </p>
              <p className="hidden text-xs text-stone-500 sm:block">
                Gestiona catálogo, pedidos y tienda desde un solo lugar.
              </p>
            </div>
          </div>
          <Link
            to="/"
            className="inline-flex min-h-9 items-center gap-2 rounded-lg border border-stone-300 px-2 py-2 text-center text-xs font-medium text-stone-700 hover:border-stone-500 focus-visible:outline-2 focus-visible:outline-rose-800 sm:px-4 sm:text-sm"
          >
            <span aria-hidden="true">←</span> Volver a la tienda
          </Link>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl items-start gap-6 px-4 py-6 sm:px-6">
        <aside className="sticky top-[76px] hidden max-h-[calc(100vh-100px)] w-56 shrink-0 xl:w-60 overflow-y-auto rounded-2xl bg-stone-900 p-4 shadow-sm lg:block">
          <SidebarContenido />
        </aside>

        <dialog
          id="admin-menu"
          ref={menu}
          aria-labelledby="admin-menu-titulo"
          onClose={() => setMenuAbierto(false)}
          className="fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-[90vw] overflow-y-auto overscroll-contain bg-stone-900 p-4 text-white backdrop:bg-stone-950/60"
        >
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 id="admin-menu-titulo" className="font-semibold">Menú administrativo</h2>
            <button type="button" onClick={() => menu.current?.close()}
              className="min-h-11 rounded-lg px-3 text-sm hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-rose-300">
              Cerrar
            </button>
          </div>
          <SidebarContenido onNavegar={() => menu.current?.close()} />
        </dialog>

        <main className="min-w-0 flex-1">
          <Suspense fallback={<CargandoPagina />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
