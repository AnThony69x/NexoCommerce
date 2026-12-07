import CatalogProductCard from './CatalogProductCard'
import { ApiErrorState } from '../common/RequestState'
import Esqueleto from '../ui-tienda/Esqueleto'
import { useAsync } from '../../hooks/useAsync'
import { listarRelacionados } from '../../services/productsRepository'

type RelatedProductsProps = {
  /** Categoría del producto actual (para traer productos del mismo tipo). */
  categoriaId: number
  /** Id del producto actual, que se excluye de la lista. */
  excluirId: number
}

export default function RelatedProducts({
  categoriaId,
  excluirId,
}: RelatedProductsProps) {
  const {
    data: relacionados,
    loading,
    error,
    recargar,
  } = useAsync(() => listarRelacionados(categoriaId, excluirId, 4), [
    categoriaId,
    excluirId,
  ])

  return (
    <section>
      <h2 className="font-display text-2xl font-semibold tracking-tight text-brown sm:text-3xl">
        También te puede gustar
      </h2>

      {loading ? (
        <div role="status" className="mt-6 grid grid-cols-2 gap-6 lg:grid-cols-4">
          <span className="sr-only">Cargando relacionados…</span>
          {Array.from({ length: 4 }, (_, i) => (
            <Esqueleto key={i} className="aspect-square rounded-2xl" />
          ))}
        </div>
      ) : error ? (
        <div className="mt-4">
          <ApiErrorState mensaje={error} onReintentar={recargar} />
        </div>
      ) : (relacionados ?? []).length === 0 ? null : (
        <div className="mt-6 grid grid-cols-2 gap-6 lg:grid-cols-4">
          {(relacionados ?? []).map((producto) => (
            <CatalogProductCard
              key={producto.id}
              id={producto.id}
              nombre={producto.nombre}
              precio={producto.precio}
              imagen={producto.imagen}
              categoría={producto.categoria.nombre}
              stock={producto.stock}
            />
          ))}
        </div>
      )}
    </section>
  )
}
