import type { ReactNode } from 'react'

const TONOS = {
  rosa: 'bg-rose-brand-dark text-white',
  marron: 'bg-brown text-white',
  oscuro: 'bg-brown/90 text-white',
  suave: 'bg-rose-soft text-rose-brand-ink',
} as const

type Props = {
  tono?: keyof typeof TONOS
  /** `etiqueta` sobre fondos (suave, más grande) o `sello` sobre imágenes (compacto). */
  tamano?: 'sello' | 'etiqueta'
  className?: string
  children: ReactNode
}

/** Etiqueta redonda en mayúsculas: "Más pedido", "Agotado", "Personalizado", "Taller a medida"… */
export default function Insignia({ tono = 'suave', tamano = 'sello', className = '', children }: Props) {
  const medida =
    tamano === 'sello' ? 'px-3 py-1 text-xs tracking-wide' : 'px-3.5 py-1.5 text-xs tracking-[0.16em] sm:text-sm'
  return (
    <span className={`inline-block rounded-full font-semibold uppercase ${medida} ${TONOS[tono]} ${className}`}>
      {children}
    </span>
  )
}
