import { Link } from 'react-router-dom'

export type Miga = { etiqueta: string; to?: string }

/** Migas de pan: Inicio › Sección › Producto. La última (sin enlace) es la página actual. */
export default function Migas({ items, className = '' }: { items: Miga[]; className?: string }) {
  return (
    <nav aria-label="Migas de pan" className={className}>
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-brown-soft">
        {items.map((miga, indice) => {
          const ultima = indice === items.length - 1
          return (
            <li key={`${miga.etiqueta}-${indice}`} className="inline-flex items-center gap-2">
              {miga.to && !ultima ? (
                <Link
                  to={miga.to}
                  className="rounded transition-colors hover:text-rose-brand-dark hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/50"
                >
                  {miga.etiqueta}
                </Link>
              ) : (
                <span aria-current={ultima ? 'page' : undefined} className={ultima ? 'font-medium text-brown' : undefined}>
                  {miga.etiqueta}
                </span>
              )}
              {!ultima && (
                <span aria-hidden="true" className="text-stone-400">
                  ›
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
