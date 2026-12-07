import { useAsync } from '../../hooks/useAsync'
import { listarCategorias } from '../../services/categoriesRepository'
import {
  CATEGORIA_DETALLES,
  CATEGORIA_REPOSTERIA,
  CATEGORIA_SUBLIMACION,
} from '../../services/productsRepository'
import type { CategoryNode } from '../../types/category'
import type { Product } from '../../types/product'
import { incluirCategoriasActivas } from '../../utils/categoryTree'
import { ApiErrorState } from '../common/RequestState'
import Esqueleto from '../ui-tienda/Esqueleto'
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

/**
 * Foto de cada categoría: la de su primer producto o la propia de la categoría. Si no tiene,
 * toma una foto real de otro producto que ninguna otra tarjeta esté usando (así no se repiten).
 */
function imagenesDeCategorias(categorias: CategoryNode[], productos: Product[]) {
  const propias = categorias.map((categoria) => {
    const ids = new Set<number>()
    incluirCategoriasActivas(categoria, ids)
    const producto = productos.find((item) => ids.has(item.categoria.id))
    return producto?.imagen ?? categoria.imagen?.url ?? undefined
  })
  const usadas = new Set(propias.filter(Boolean))
  const libres = productos.flatMap((item) => (item.imagen && !usadas.has(item.imagen) ? [item.imagen] : []))
  let siguiente = 0
  return categorias.map((categoria, i) => ({
    categoria,
    imagen: propias[i] ?? libres[siguiente++ % Math.max(libres.length, 1)],
  }))
}

/** Columnas según cuántas categorías hay, para no dejar una tarjeta huérfana en la última fila. */
function columnasPara(total: number): string {
  if (total <= 1) return 'mx-auto max-w-md'
  if (total === 2) return 'sm:grid-cols-2'
  if (total === 4) return 'sm:grid-cols-2 lg:grid-cols-4'
  return 'sm:grid-cols-2 lg:grid-cols-3'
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
      <div className="mx-auto w-full max-w-[90rem]">
        <h2 className="mb-8 font-display text-3xl font-semibold tracking-tight text-brown sm:text-4xl">
          Elige cómo quieres celebrar
        </h2>

        {loading ? (
          <div role="status" aria-label="Cargando categorías" className={`grid gap-6 sm:grid-cols-2 lg:grid-cols-4`}>
            {Array.from({ length: 4 }, (_, i) => (
              <Esqueleto key={i} className="aspect-[4/3] rounded-3xl lg:aspect-[3/4]" />
            ))}
          </div>
        ) : error ? (
          <ApiErrorState mensaje={error} onReintentar={recargar} />
        ) : categorias && categorias.length > 0 ? (
          <div className={`grid gap-6 ${columnasPara(categorias.length)}`}>
            {imagenesDeCategorias(categorias, productos).map(({ categoria, imagen }) => (
              <CategoryCard
                key={categoria.id}
                title={categoria.nombre}
                description={categoria.descripcion ?? ''}
                image={imagen}
                vertical={categorias.length === 4}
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
