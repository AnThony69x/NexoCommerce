import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import CargandoPagina from '../components/common/CargandoPagina'
import ConfirmDialog from '../components/common/ConfirmDialog'
import { ArrowLeftIcon } from '../components/icons/arrow-left'
import { LogoutIcon } from '../components/icons/logout'
import { MenuIcon } from '../components/icons/menu'
import IconoAnimado from '../components/ui-tienda/IconoAnimado'
import { GRUPOS_ADMIN, SECCIONES_ADMIN, type SeccionAdmin } from '../data/adminSecciones'
import { useAdminResource } from '../contexts/AdminContext'
import { useAuth } from '../hooks/useAuth'
import { useSeccionAdmin } from '../hooks/useSeccionAdmin'
import logo from '../assets/logo.png'

/** Pendientes por sección que se muestran como cifra junto al nombre en la barra lateral. */
type Conteos = Record<string, number | undefined>

function ItemNavegacion({ item, conteo, onNavegar }: { item: SeccionAdmin; conteo?: number; onNavegar?: () => void }) {
  return (
    <NavLink
      to={item.href}
      end={item.href === '/admin'}
      onClick={onNavegar}
      className={({ isActive }) => claseEnlace(isActive)}
    >
      {({ isActive }) => (
        <>
          <span
            aria-hidden="true"
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors motion-reduce:transition-none ${isActive ? item.tono.icono : item.tono.iconoOscuro}`}
          >
            <IconoAnimado Icono={item.Icono} size={18} continuo={false} />
          </span>
          <span className="flex-1">{item.titulo}</span>
          {conteo !== undefined && conteo > 0 && (
            <>
              <span aria-hidden="true" className={`min-w-6 rounded-full px-2 py-0.5 text-center text-xs font-bold tabular-nums text-stone-950 ${item.tono.barra}`}>
                {conteo}
              </span>
              <span className="sr-only">, {conteo} pendientes</span>
            </>
          )}
        </>
      )}
    </NavLink>
  )
}

function claseEnlace(activo: boolean): string {
  const base =
    'flex items-center gap-3 rounded-xl px-2.5 py-1.5 text-sm transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-rose-300'
  return activo
    ? `${base} bg-white font-semibold text-stone-950 shadow-sm`
    : `${base} text-stone-200 hover:bg-white/10 hover:text-white`
}

function SidebarContenido({ conteos, onNavegar, onCerrarSesion }: { conteos: Conteos; onNavegar?: () => void; onCerrarSesion: () => void }) {
  const { user } = useAuth()
  const nombre = user?.nombre_completo ?? 'Administración'
  return (
    <div className="flex h-full flex-col">
      <Link
        to="/"
        onClick={onNavegar}
        className="mb-2 flex items-center gap-2.5 px-2 pt-1"
      >
        <img src={logo} alt="" aria-hidden="true" className="h-9 w-9" />
        <span className="leading-tight">
          <span className="block text-sm font-semibold text-white">
            Dulces Aesca
          </span>
          <span className="block text-xs text-stone-300">
            Administración
          </span>
        </span>
      </Link>

      <nav aria-label="Navegación administrativa" className="flex-1 space-y-1">
        {GRUPOS_ADMIN.map((grupo) => (
          <div key={grupo} className="space-y-0.5 pt-2.5">
            <p className="px-2.5 text-xs font-semibold uppercase tracking-wide text-stone-400">{grupo}</p>
            {SECCIONES_ADMIN.filter((seccion) => seccion.grupo === grupo).map((seccion) => (
              <ItemNavegacion key={seccion.href} item={seccion} conteo={conteos[seccion.href]} onNavegar={onNavegar} />
            ))}
          </div>
        ))}
      </nav>

      <div className="mt-3 rounded-xl bg-white/5 p-3">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-rose-400/20 text-sm font-semibold uppercase text-rose-200">
            {nombre.charAt(0)}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-white">{nombre}</span>
            <span className="block truncate text-xs text-stone-300">{user?.correo ?? ''}</span>
          </span>
        </div>
        <button
          type="button"
          onClick={onCerrarSesion}
          className="mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-rose-300/40 px-3 text-sm font-semibold text-rose-200 transition-colors hover:bg-rose-500/15 hover:text-white focus-visible:outline-2 focus-visible:outline-rose-300 motion-reduce:transition-none"
        >
          <IconoAnimado Icono={LogoutIcon} size={18} continuo={false} />
          Cerrar sesión
        </button>
      </div>
    </div>
  )
}

export default function AdminLayout() {
  const [menuAbierto, setMenuAbierto] = useState(false)
  const [confirmarSalida, setConfirmarSalida] = useState(false)
  const { logout } = useAuth()
  const navigate = useNavigate()
  const seccion = useSeccionAdmin()
  // Mismo recurso que usa el Dashboard: se carga una vez y se comparte, no agrega peticiones.
  const { data: resumen } = useAdminResource('dashboard')
  const conteos: Conteos = {
    '/admin/pedidos': resumen?.pedidos_pendientes,
    '/admin/pagos': resumen?.pagos_pendientes,
  }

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
      {/* Barra oscura con la etiqueta ADMIN: no se parece en nada a la cabecera crema de la tienda. */}
      <header className="sticky top-0 z-20 bg-stone-900 px-4 py-3 text-white sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => { menu.current?.showModal(); setMenuAbierto(true) }}
              className="inline-flex h-11 w-11 shrink-0 focus-visible:outline-2 focus-visible:outline-amber-300 items-center justify-center rounded-lg border border-white/25 text-white hover:bg-white/10 lg:hidden"
              aria-label="Abrir menú administrativo"
              aria-expanded={menuAbierto}
              aria-controls="admin-menu"
              aria-haspopup="dialog"
            >
              <IconoAnimado Icono={MenuIcon} size={20} continuo={false} />
            </button>
            <span className="rounded-md bg-amber-400 px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-stone-950">Admin</span>
            <span aria-hidden="true" className="hidden h-6 w-px bg-white/20 sm:block" />
            {seccion && (
              <span aria-hidden="true" className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg sm:flex ${seccion.tono.iconoOscuro}`}>
                <IconoAnimado Icono={seccion.Icono} size={20} />
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-base font-semibold text-white">
                {seccion?.titulo ?? 'Panel de administración'}
              </p>
              <p className="hidden truncate text-xs text-stone-300 sm:block">
                {seccion && seccion.href !== '/admin' ? `Panel de administración · ${seccion.descripcion}` : 'Gestiona catálogo, pedidos y tienda desde un solo lugar.'}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setConfirmarSalida(true)}
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-rose-300/40 text-rose-200 transition-colors hover:bg-rose-500/15 hover:text-white focus-visible:outline-2 focus-visible:outline-rose-300 motion-reduce:transition-none"
          >
            <IconoAnimado Icono={LogoutIcon} size={18} continuo={false} />
          </button>
          <Link
            to="/"
            className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-white/25 px-3 py-2 text-center text-sm font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-amber-300"
          >
            <IconoAnimado Icono={ArrowLeftIcon} size={16} continuo={false} />
            <span className="hidden sm:inline">Ver la tienda</span>
            <span className="sm:hidden">Tienda</span>
          </Link>
          </div>
        </div>
        {/* Franja con el color del área actual, para orientarse de un vistazo. */}
        <span aria-hidden="true" className={`absolute inset-x-0 bottom-0 h-1 ${seccion?.tono.barra ?? 'bg-rose-500'}`} />
      </header>

      <div className="mx-auto flex max-w-7xl items-start gap-6 px-4 py-6 sm:px-6">
        <aside className="sticky top-[84px] hidden max-h-[calc(100vh-108px)] w-56 shrink-0 xl:w-64 overflow-y-auto rounded-2xl bg-stone-900 p-4 shadow-sm lg:block">
          <SidebarContenido conteos={conteos} onCerrarSesion={() => setConfirmarSalida(true)} />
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
          <SidebarContenido
            conteos={conteos}
            onNavegar={() => menu.current?.close()}
            onCerrarSesion={() => { menu.current?.close(); setConfirmarSalida(true) }}
          />
        </dialog>

        {confirmarSalida && (
          <ConfirmDialog
            abierto
            titulo="¿Cerrar sesión?"
            descripcion="Saldrás del panel de administración. Para volver a entrar tendrás que ingresar tu correo y contraseña."
            textoConfirmar="Cerrar sesión"
            onConfirmar={() => { logout(); navigate('/login', { replace: true }) }}
            onCancelar={() => setConfirmarSalida(false)}
          />
        )}

        <main className="min-w-0 flex-1">
          <Suspense fallback={<CargandoPagina />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}
