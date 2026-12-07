import { Link } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { ArrowLeftIcon } from '../icons/arrow-left'
import IconoAnimado from '../ui-tienda/IconoAnimado'

/**
 * Franja oscura sobre la tienda que solo ve un administrador con sesión: deja claro que está
 * mirando el sitio como lo ve un cliente y le da un camino directo de vuelta al panel.
 */
export default function BarraModoAdmin() {
  const { user } = useAuth()
  if (user?.role !== 'ADMIN') return null

  return (
    <div role="region" aria-label="Modo administrador" className="bg-stone-900 px-4 py-2 text-sm text-white sm:px-6 lg:px-8">
      <div className="mx-auto flex w-full max-w-[90rem] flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <p className="flex items-center gap-2.5">
          <span className="rounded-md bg-amber-400 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-stone-950">Admin</span>
          <span className="text-stone-200">Estás viendo la tienda como la ve un cliente.</span>
        </p>
        <Link
          to="/admin"
          className="inline-flex items-center gap-2 rounded-md px-2 py-1 font-semibold text-amber-300 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-amber-300"
        >
          <IconoAnimado Icono={ArrowLeftIcon} size={16} continuo={false} />
          Volver al panel de administración
        </Link>
      </div>
    </div>
  )
}
