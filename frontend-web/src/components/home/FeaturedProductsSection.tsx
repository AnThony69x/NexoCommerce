import { Link } from 'react-router-dom'
import ProductCard from './ProductCard'
import { ApiErrorState, LoadingState } from '../common/RequestState'
import { CATEGORIA_SUBLIMACION } from '../../services/productsRepository'
import type { Product } from '../../types/product'
import { imagenProducto } from '../../utils/imagenProducto'

function badgeDeProducto(
  esProductoDePortada: boolean,
  categoria: string,
  agotado: boolean,
): string | undefined {
  if (agotado) return undefined
  if (esProductoDePortada) return 'Más pedido'
  if (categoria === CATEGORIA_SUBLIMACION) return 'Personalizado'
  return undefined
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
            <p className="mb-3 inline-block rounded-full bg-rose-soft px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-brand-ink">
              Favoritos de la semana
            </p>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-brown sm:text-4xl">
              Pequeños lujos para compartir
            </h2>
          </div>
          <Link
            to="/catalogo"
            className="text-sm font-medium text-rose-brand-dark transition-colors hover:text-rose-brand"
          >
            Ver todos los productos →
          </Link>
        </div>

        {loading ? (
          <LoadingState mensaje="Cargando destacados…" />
        ) : error ? (
          <ApiErrorState mensaje={error} onReintentar={recargar} />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {destacados.map((producto) => (
              <ProductCard
                key={producto.id}
                id={producto.id}
                nombre={producto.nombre}
                precio={producto.precio}
                imagen={imagenProducto(producto.imagen)}
                categoria={producto.categoria.nombre}
                stock={producto.stock}
                badge={badgeDeProducto(
                  producto.id === productoDePortadaId,
                  producto.categoria.nombre,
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
