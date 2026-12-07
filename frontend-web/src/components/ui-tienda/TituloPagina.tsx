import type { ReactNode, Ref } from 'react'

type Props = {
  children: ReactNode
  className?: string
  tabIndex?: number
  ref?: Ref<HTMLHeadingElement>
}

/** Título principal (`h1`) de las páginas de la tienda: tipografía de titulares y tamaño fluido. */
export default function TituloPagina({ children, className = '', tabIndex, ref }: Props) {
  return (
    <h1
      ref={ref}
      tabIndex={tabIndex}
      style={{ fontSize: 'clamp(2rem, 1.2rem + 2.2vw, 3.25rem)' }}
      className={`font-display font-semibold leading-tight tracking-tight text-brown focus-visible:outline-none ${className}`.trim()}
    >
      {children}
    </h1>
  )
}
