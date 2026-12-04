import placeholderGenerico from '../../assets/hero-placeholder.svg'
import { useAsync } from '../../hooks/useAsync'
import { listarCategorias } from '../../services/categoriesRepository'
import {
  CATEGORIA_DETALLES,
  CATEGORIA_REPOSTERIA,
  CATEGORIA_SUBLIMACION,
} from '../../services/productsRepository'
import type { CategoryNode } from '../../types/category'
import type { Product } from '../../types/product'
import { ApiErrorState, LoadingState } from '../common/RequestState'
import CategoryCard from './CategoryCard'

/**
 * Rutas fijas del catálogo vertical por nombre de categoría. Las categorías
 * que el backend no reconoce (o sin ruta propia) llevan al catálogo general.
 */
const RUTAS_CATEGORIAS: Record<string, string> = {
  [CATEGORIA_REPOSTERIA]: '/reposteria',
  [CATEGORIA_DETALLES]: '/detalles',
  [CATEGORIA_SUBLIMACION]: '/sublimacion',
}

function rutaDeCategoria(categoria: CategoryNode): string {
  return RUTAS_CATEGORIAS[categoria.nombre] ?? '/catalogo'
}

function incluyeCategoria(categoria: CategoryNode, id: number): boolean {
  return categoria.id === id || categoria.subcategorias.some((hija) => incluyeCategoria(hija, id))
}

export default function CategoriesSection({ productos }: { productos: Product[] }) {
  const {
    data: categorias,
    loading,
    error,
    recargar,
  } = useAsync(listarCategorias, [])

  return (
    <section className="bg-white px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
      <div className="mx-auto">
        <h2 className="mb-8 font-display text-3xl font-semibold tracking-tight text-brown sm:text-4xl">
          Elige cómo quieres celebrar
        </h2>

        {loading ? (
          <LoadingState mensaje="Cargando categorías…" />
        ) : error ? (
          <ApiErrorState mensaje={error} onReintentar={recargar} />
        ) : categorias && categorias.length > 0 ? (
          <div className="grid gap-6 md:grid-cols-3">
            {categorias.map((categoria) => (
              <CategoryCard
                key={categoria.id}
                title={categoria.nombre}
                description={categoria.descripcion ?? ''}
                image={productos.find((producto) => incluyeCategoria(categoria, producto.categoria.id))?.imagen
                  ?? categoria.imagen?.url
                  ?? placeholderGenerico}
                href={rutaDeCategoria(categoria)}
              />
            ))}
          </div>
        ) : (
          <p
            role="status"
            className="rounded-xl border border-stone-200 bg-white p-8 text-center text-sm text-stone-500"
          >
            No hay categorías disponibles por el momento.
          </p>
        )}
      </div>
    </section>
  )
}
