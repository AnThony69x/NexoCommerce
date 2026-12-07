import BackButton from '../common/BackButton'
import TituloPagina from './TituloPagina'

type Props = {
  titulo: string
  etiqueta?: string
  descripcion?: string
  /** Ruta a la que vuelve "Volver" si no hay historial. */
  volverA?: string
}

/** Encabezado de las secciones de la tienda (Repostería, Detalles, Sublimación…): mismo estilo que el Inicio. */
export default function EncabezadoPagina({ titulo, etiqueta, descripcion, volverA = '/' }: Props) {
  return (
    <section className="relative overflow-hidden border-b border-stone-200 bg-cream-rose px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-rose-soft/80 blur-3xl" />
      <div className="relative mx-auto flex w-full max-w-[90rem] flex-col items-start gap-3">
        <BackButton fallback={volverA} />
        {etiqueta && (
          <p className="inline-block rounded-full bg-rose-soft px-3.5 py-1.5 text-sm font-semibold uppercase tracking-[0.16em] text-rose-brand-ink">
            {etiqueta}
          </p>
        )}
        <TituloPagina>{titulo}</TituloPagina>
        {descripcion && <p className="max-w-2xl text-base leading-7 text-brown-soft sm:text-lg sm:leading-8">{descripcion}</p>}
      </div>
    </section>
  )
}
