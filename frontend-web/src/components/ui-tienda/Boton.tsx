import type { ComponentProps } from 'react'
import { Link } from 'react-router-dom'

type Variante = 'principal' | 'secundario' | 'fantasma'

const BASE =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'

const VARIANTES: Record<Variante, string> = {
  principal: 'bg-rose-brand-dark text-white hover:bg-rose-brand-ink',
  secundario: 'border border-stone-300 bg-white text-brown hover:border-rose-brand hover:text-rose-brand-dark',
  fantasma: 'text-rose-brand-dark hover:bg-rose-soft',
}

type Props = { variante?: Variante; to?: string } & ComponentProps<'button'>

/** Botón de la tienda. Con `to` se muestra como enlace de React Router; sin él, como `<button>`. */
export default function Boton({ variante = 'principal', to, className = '', children, ...resto }: Props) {
  const clases = `${BASE} ${VARIANTES[variante]} ${className}`.trim()
  if (to) {
    return (
      <Link to={to} className={clases}>
        {children}
      </Link>
    )
  }
  return (
    <button type="button" className={clases} {...resto}>
      {children}
    </button>
  )
}
