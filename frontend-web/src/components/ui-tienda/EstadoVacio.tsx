import type { ReactNode } from 'react'

type Props = {
  /** Icono grande (se recomienda uno animado de `components/icons/` dentro de `IconoAnimado`). */
  icono?: ReactNode
  titulo: string
  texto?: string
  /** Botones o enlaces de acción. */
  acciones?: ReactNode
  className?: string
}

/** Estado vacío de la tienda: carrito sin productos, sin resultados, página inexistente… */
export default function EstadoVacio({ icono, titulo, texto, acciones, className = '' }: Props) {
  return (
    <div className={`rounded-3xl border border-dashed border-rose-brand/30 bg-white px-6 py-12 text-center sm:py-16 ${className}`.trim()}>
      {icono && (
        <div aria-hidden="true" className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-rose-soft text-rose-brand-dark">
          {icono}
        </div>
      )}
      <h2 className="mt-6 font-display text-2xl font-semibold text-brown sm:text-3xl">{titulo}</h2>
      {texto && <p className="mx-auto mt-3 max-w-md text-base leading-7 text-brown-soft">{texto}</p>}
      {acciones && <div className="mt-8 flex flex-wrap justify-center gap-3">{acciones}</div>}
    </div>
  )
}
