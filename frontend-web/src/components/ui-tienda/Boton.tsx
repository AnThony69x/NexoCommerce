import { motion, useReducedMotion } from 'motion/react'
import type { ComponentProps } from 'react'
import { Link } from 'react-router-dom'

type Variante = 'principal' | 'secundario' | 'fantasma'
type Tamano = 'md' | 'lg'

const BASE =
  'relative isolate inline-flex items-center justify-center gap-2 rounded-full font-medium transition-[background-color,border-color,color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/50 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60'

const TAMANOS: Record<Tamano, string> = {
  md: 'min-h-11 px-6 py-3 text-sm',
  lg: 'min-h-12 px-8 py-3.5 text-base',
}

const VARIANTES: Record<Variante, string> = {
  principal: 'bg-rose-brand-dark text-white hover:bg-rose-brand-ink hover:shadow-lg hover:shadow-rose-brand/30',
  secundario:
    'border border-stone-300 bg-white text-brown hover:border-rose-brand hover:text-rose-brand-dark hover:shadow-md',
  fantasma: 'text-rose-brand-dark hover:bg-rose-soft',
}

const EnlaceAnimado = motion.create(Link)

type Props = {
  variante?: Variante
  tamano?: Tamano
  /** Elevación al pasar el mouse, "presión" al hacer clic y, en el principal, un halo pulsante. Se apaga con movimiento reducido. */
  animado?: boolean
  to?: string
  /** Estado de navegación que se pasa al enlace (solo con `to`). */
  estado?: unknown
} & ComponentProps<'button'>

/** Botón de la tienda. Con `to` se muestra como enlace de React Router; sin él, como `<button>`. */
export default function Boton({
  variante = 'principal',
  tamano = 'md',
  animado = false,
  to,
  estado,
  className = '',
  children,
  ...resto
}: Props) {
  const sinMovimiento = useReducedMotion()
  const conMovimiento = animado && !sinMovimiento
  const clases = `${BASE} ${TAMANOS[tamano]} ${VARIANTES[variante]} ${className}`.trim()
  const gestos = conMovimiento
    ? { whileHover: { y: -2 }, whileTap: { scale: 0.97 }, transition: { type: 'spring' as const, stiffness: 400, damping: 22 } }
    : {}
  const halo =
    conMovimiento && variante === 'principal' ? (
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 rounded-full bg-rose-brand-dark/45"
        animate={{ scale: [1, 1.22], opacity: [0.5, 0] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: 'easeOut' }}
      />
    ) : null

  if (to) {
    return (
      <EnlaceAnimado to={to} state={estado} className={clases} {...gestos}>
        {halo}
        {children}
      </EnlaceAnimado>
    )
  }
  return (
    <motion.button type="button" className={clases} {...gestos} {...(resto as object)}>
      {halo}
      {children}
    </motion.button>
  )
}
