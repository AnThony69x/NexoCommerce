import { Link } from 'react-router-dom'
import CatalogProductCard from '../catalog/CatalogProductCard'
import { ApiErrorState } from '../common/RequestState'
import { ArrowRightIcon } from '../icons/arrow-right'
import IconoVivo from '../ui-tienda/IconoAnimado'
import type { Product } from '../../types/product'

function badgeDeProducto(
  esProductoDePortada: boolean,
  sublimacion: boolean,
  agotado: boolean,
): string | undefined {
  if (agotado) return undefined
  if (esProductoDePortada) return 'Más pedido'
  if (sublimacion) return 'Personalizado'
  return undefined
}

/** Esqueleto de carga: ocupa el mismo espacio que las tarjetas para que la página no salte. */
function EsqueletoDestacados() {
  return (
    <div
      role="status"
      aria-label="Cargando destacados"
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
    >
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="motion-safe:animate-pulse">
          <div className="aspect-square rounded-2xl bg-cream-soft" />
          <div className="mt-4 h-3 w-1/3 rounded bg-cream-soft" />
          <div className="mt-2 h-5 w-3/4 rounded bg-cream-soft" />
          <div className="mt-2 h-4 w-1/4 rounded bg-cream-soft" />
        </div>
      ))}
    </div>
  )
}

type FeaturedProductsSectionProps = {
  destacados: Product[]
  productoDePortadaId?: number
  loading: boolean
  error: string | null
  recargar: () => void
}

export default function FeaturedProductsSection({
  destacados,
  productoDePortadaId,
  loading,
  error,
  recargar,
}: FeaturedProductsSectionProps) {
  return (
    <section className="bg-cream-rose px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
      <div className="mx-auto">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-3 inline-block rounded-full bg-rose-soft px-3 py-1 text-xs font-semibold uppercase tracking-[0.16em] text-rose-brand-ink">
              Favoritos de la semana
            </p>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-brown sm:text-4xl">
              Pequeños lujos para compartir
            </h2>
          </div>
          <Link
            to="/catalogo"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-rose-brand-dark transition-colors hover:text-rose-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/50"
          >
            Ver todos los productos
            <IconoVivo Icono={ArrowRightIcon} size={16} />
          </Link>
        </div>

        {loading ? (
          <EsqueletoDestacados />
        ) : error ? (
          <ApiErrorState mensaje={error} onReintentar={recargar} />
        ) : destacados.length === 0 ? (
          <p role="status" className="rounded-2xl bg-white p-8 text-center text-sm text-brown-soft">
            Estamos preparando nuestros favoritos. Mientras tanto, explora el catálogo completo.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {destacados.map((producto) => (
              <CatalogProductCard
                key={producto.id}
                id={producto.id}
                nombre={producto.nombre}
                precio={producto.precio}
                imagen={producto.imagen}
                categoría={producto.categoria.nombre}
                personalizar={producto.tipo === 'SUBLIMACION'}
                stock={producto.stock}
                badge={badgeDeProducto(
                  producto.id === productoDePortadaId,
                  producto.tipo === 'SUBLIMACION',
                  producto.stock !== null && producto.stock <= 0,
                )}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
