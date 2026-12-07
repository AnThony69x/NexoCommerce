import { useEffect, useRef, useState } from 'react'
import { m, useReducedMotion } from 'motion/react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { useCart } from '../../hooks/useCart'
import IconoVivo from '../ui-tienda/IconoAnimado'
import { SearchIcon } from '../icons/search'
import { UserIcon } from '../icons/user'
import { CartIcon } from '../icons/cart'
import { MenuIcon } from '../icons/menu'
import { XIcon } from '../icons/x'
import logo from '../../assets/logo.png'
import { sanearBusqueda } from '../../utils/validaciones/texto'

/**
 * Estilo compartido por los botones circulares del header (buscar, cuenta,
 * carrito, menú): tamaño táctil cómodo, hover con acento y foco visible para
 * teclado.
 */
const BOTON_ICONO =
  'flex h-11 w-11 shrink-0 2xl:h-12 2xl:w-12 items-center justify-center rounded-full border border-stone-200 bg-white text-brown transition-colors hover:border-rose-brand hover:bg-rose-50 hover:text-rose-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/40'

const NAV_ITEMS = [
  { to: '/', label: 'Inicio' },
  { to: '/catalogo', label: 'Catálogo' },
  { to: '/reposteria', label: 'Repostería' },
  { to: '/detalles', label: 'Detalles personalizados' },
  { to: '/sublimacion', label: 'Sublimación' },
]

const ICONO_BUSCAR = <IconoVivo Icono={SearchIcon} size={18} />

const ICONO_USUARIO = <IconoVivo Icono={UserIcon} size={18} />

const ICONO_CARRITO = <IconoVivo Icono={CartIcon} size={18} />

export default function Header() {
  const navigate = useNavigate()
  const location = useLocation()
  const { totalItems } = useCart()
  const { user, isAuthenticated, logout } = useAuth()
  const [searchTerm, setSearchTerm] = useState('')
  const reducirMovimiento = useReducedMotion()
  // Cuenta las veces que el carrito crece: sirve de clave para repetir el "salto" del ícono
  // y para anunciar el cambio a lectores de pantalla. Se ajusta durante el render (no en un efecto).
  const [totalPrevio, setTotalPrevio] = useState(totalItems)
  const [agregados, setAgregados] = useState(0)
  if (totalItems !== totalPrevio) {
    setTotalPrevio(totalItems)
    if (totalItems > totalPrevio) setAgregados((n) => n + 1)
  }
  const [menuAbierto, setMenuAbierto] = useState(false)
  // El menú móvil guarda la página en la que se abrió: al navegar deja de coincidir y se cierra solo.
  const [menuMovilEn, setMenuMovilEn] = useState<string | null>(null)
  const menuMovil = menuMovilEn === location.key
  const setMenuMovil = (abrir: boolean | ((previo: boolean) => boolean)) =>
    setMenuMovilEn((previo) => {
      const siguiente = typeof abrir === 'function' ? abrir(previo === location.key) : abrir
      return siguiente ? location.key : null
    })
  const menuRef = useRef<HTMLDivElement>(null)
  const botonMenuMovil = useRef<HTMLButtonElement>(null)

  // El menú móvil se cierra con Escape y devuelve el foco al botón que lo abrió.
  useEffect(() => {
    if (!menuMovil) return
    function alPulsar(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuMovilEn(null)
        botonMenuMovil.current?.focus()
      }
    }
    document.addEventListener('keydown', alPulsar)
    return () => document.removeEventListener('keydown', alPulsar)
  }, [menuMovil])

  // El menú de cuenta se cierra al hacer clic fuera o al pulsar Escape:
  // antes se quedaba abierto flotando sobre el contenido.
  useEffect(() => {
    if (!menuAbierto) return

    function handlePointerDown(event: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuAbierto(false)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuAbierto(false)
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuAbierto])

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const normalizedSearchTerm = sanearBusqueda(searchTerm)
    navigate(
      normalizedSearchTerm
        ? `/catalogo?search=${encodeURIComponent(normalizedSearchTerm)}`
        : '/catalogo',
    )
  }

  function cerrarSesion() {
    logout()
    setMenuAbierto(false)
    navigate('/')
  }

  const inicial = user?.nombre_completo.trim().charAt(0).toUpperCase() ?? '?'

  const campoBusqueda = (clase: string) => (
    <input
      type="search"
      value={searchTerm}
      onChange={(event) => setSearchTerm(event.target.value)}
      placeholder="Buscar"
      maxLength={100}
      aria-label="Buscar productos"
      className={clase}
    />
  )

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-cream/95 px-4 py-3 backdrop-blur sm:px-6 lg:px-8 2xl:py-4">
      <div className="mx-auto flex w-full max-w-[90rem] items-center gap-3">
        {/* Menú (solo en pantallas menores a 1024 px) */}
        <button
          ref={botonMenuMovil}
          type="button"
          onClick={() => setMenuMovil((abierto) => !abierto)}
          aria-expanded={menuMovil}
          aria-controls="menu-movil"
          aria-label={menuMovil ? 'Cerrar menú' : 'Abrir menú'}
          className={`${BOTON_ICONO} lg:hidden`}
        >
          {menuMovil ? <IconoVivo Icono={XIcon} size={20} continuo={false} /> : <IconoVivo Icono={MenuIcon} size={20} continuo={false} />}
        </button>

        <Link to="/" className="inline-flex items-center gap-2.5">
          <img src={logo} alt="" aria-hidden="true" width={256} height={256} className="h-10 w-10 2xl:h-12 2xl:w-12" />
          <span className="inline-flex flex-col leading-none">
            <span className="font-display text-xl font-semibold text-brown 2xl:text-2xl">Dulces Aesca</span>
            <span className="mt-1 hidden text-xs font-medium uppercase tracking-[0.22em] text-brown-soft sm:block 2xl:text-[0.8125rem]">
              Hecho para celebrar
            </span>
          </span>
        </Link>

        <nav aria-label="Navegación principal" className="mx-auto hidden lg:block">
          <ul className="flex items-center gap-x-7 text-base 2xl:gap-x-9 2xl:text-[1.0625rem]">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `inline-block whitespace-nowrap border-b-2 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/40 ${
                      isActive
                        ? 'border-rose-brand font-semibold text-rose-brand-dark'
                        : 'border-transparent text-brown-soft hover:border-stone-300 hover:text-rose-brand-dark'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2 text-sm text-brown-soft lg:ml-0">
          <form onSubmit={handleSearch} className="hidden items-center gap-2 lg:flex">
            {campoBusqueda(
              'h-11 w-44 rounded-full border border-stone-200 bg-white px-4 text-sm text-brown 2xl:h-12 2xl:w-56 2xl:text-base outline-none transition-colors placeholder:text-brown-soft/70 focus:border-rose-brand focus-visible:ring-2 focus-visible:ring-rose-brand/30',
            )}
            <button type="submit" aria-label="Buscar" className={BOTON_ICONO}>
              {ICONO_BUSCAR}
            </button>
          </form>

          {!isAuthenticated || !user ? (
            <Link to="/login" aria-label="Iniciar sesión" className={BOTON_ICONO}>
              {ICONO_USUARIO}
            </Link>
          ) : (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuAbierto((actual) => !actual)}
                aria-expanded={menuAbierto}
                aria-label={`Cuenta de ${user.nombre_completo}`}
                className={`relative ${BOTON_ICONO}`}
              >
                {ICONO_USUARIO}
                <span className="sr-only">{inicial}</span>
              </button>

              {menuAbierto && (
                <div className="absolute right-0 z-30 mt-2 w-52 rounded-xl border border-stone-200 bg-white py-2 shadow-lg">
                  {user.role === 'ADMIN' ? (
                    <Link
                      to="/admin"
                      onClick={() => setMenuAbierto(false)}
                      className="block px-4 py-2.5 text-sm text-brown hover:bg-cream-soft"
                    >
                      Panel de administración
                    </Link>
                  ) : (
                    <>
                      <Link
                        to="/perfil"
                        onClick={() => setMenuAbierto(false)}
                        className="block px-4 py-2.5 text-sm text-brown hover:bg-cream-soft"
                      >
                        Mi perfil
                      </Link>
                      <Link
                        to="/pedidos"
                        onClick={() => setMenuAbierto(false)}
                        className="block px-4 py-2.5 text-sm text-brown hover:bg-cream-soft"
                      >
                        Mis pedidos
                      </Link>
                      <Link
                        to="/notificaciones"
                        onClick={() => setMenuAbierto(false)}
                        className="block px-4 py-2.5 text-sm text-brown hover:bg-cream-soft"
                      >
                        Notificaciones
                      </Link>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={cerrarSesion}
                    className="block w-full px-4 py-2.5 text-left text-sm text-rose-brand-dark hover:bg-cream-soft"
                  >
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          )}

          <Link to="/carrito" aria-label={`Carrito, ${totalItems} productos`} className={`relative ${BOTON_ICONO}`}>
            <m.span
              key={agregados}
              initial={agregados > 0 && !reducirMovimiento ? { scale: 1.45, rotate: -12 } : false}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 500, damping: 12 }}
              className="flex"
            >
              {ICONO_CARRITO}
            </m.span>
            {totalItems > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-brand-dark px-1 text-xs font-semibold text-white">
                {totalItems}
              </span>
            )}
          </Link>
          <span role="status" aria-live="polite" className="sr-only">
            {agregados > 0 ? `Producto agregado. Tu carrito tiene ${totalItems} productos.` : ''}
          </span>
        </div>
      </div>

      {/* Panel del menú móvil: búsqueda y navegación */}
      {menuMovil && (
        <div id="menu-movil" className="mx-auto mt-3 w-full max-w-[90rem] border-t border-stone-200 pt-4 lg:hidden">
          <form onSubmit={handleSearch} role="search" className="flex items-center gap-2">
            {campoBusqueda(
              'h-12 w-full rounded-full border border-stone-200 bg-white px-5 text-base text-brown outline-none transition-colors placeholder:text-brown-soft/70 focus:border-rose-brand focus-visible:ring-2 focus-visible:ring-rose-brand/30',
            )}
            <button type="submit" aria-label="Buscar" className={`${BOTON_ICONO} !h-12 !w-12 shrink-0`}>
              {ICONO_BUSCAR}
            </button>
          </form>

          <nav aria-label="Navegación móvil" className="mt-3">
            <ul className="space-y-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `flex min-h-12 items-center rounded-xl px-4 text-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/40 ${
                        isActive ? 'bg-rose-soft font-semibold text-rose-brand-ink' : 'text-brown hover:bg-cream-soft'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      )}
    </header>
  )
}
