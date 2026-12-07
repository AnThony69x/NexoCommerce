import type { ReactNode } from 'react'

type Props = {
  como?: 'div' | 'section' | 'article' | 'aside'
  className?: string
  children: ReactNode
}

/** Contenedor estándar de la tienda: borde suave, esquinas redondeadas y sombra ligera. */
export default function TarjetaSuperficie({ como: Etiqueta = 'div', className = '', children }: Props) {
  return (
    <Etiqueta className={`rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6 ${className}`.trim()}>
      {children}
    </Etiqueta>
  )
}
