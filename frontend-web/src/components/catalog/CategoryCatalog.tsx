import { useState, type ComponentType } from 'react'
import { ApiErrorState } from '../common/RequestState'
import Boton from '../ui-tienda/Boton'
import EstadoVacio from '../ui-tienda/EstadoVacio'
import Esqueleto from '../ui-tienda/Esqueleto'
import IconoAnimado from '../ui-tienda/IconoAnimado'
import { SearchIcon } from '../icons/search'
import { useAsync } from '../../hooks/useAsync'
import { listarCategorias } from '../../services/categoriesRepository'
import { listarProductos } from '../../services/productsRepository'
import type { Product } from '../../types/product'
import { incluirCategoriasActivas } from '../../utils/categoryTree'

async function cargarCatalogo(nombreCategoria: string) {
  const [categorias, catalogo] = await Promise.all([listarCategorias(), listarProductos()])
  const raiz = categorias.find(
    (categoria) => categoria.activo
      && categoria.categoria_padre_id === null
      && categoria.nombre === nombreCategoria,
  )
  const ids = new Set<number>()
  if (raiz) incluirCategoriasActivas(raiz, ids)

  return {
    subcategorias: raiz?.subcategorias.filter((categoria) => categoria.activo) ?? [],
    productos: catalogo.filter((producto) => ids.has(producto.categoria.id)),
  }
}

type CategoryCatalogProps = {
  categoria: string
  seccion: string
  verTodos: string
  ProductGrid: ComponentType<{ products: Product[] }>
}

export default function CategoryCatalog({ categoria, seccion, verTodos, ProductGrid }: CategoryCatalogProps) {
  const { data, loading, error, recargar } = useAsync(() => cargarCatalogo(categoria), [categoria])
  const [categoriaId, setCategoriaId] = useState<number | null>(null)
  const seleccion = data?.subcategorias.find((categoria) => categoria.id === categoriaId)
  const productos = data?.productos ?? []
  const idsSeleccionados = new Set<number>()
  if (seleccion) incluirCategoriasActivas(seleccion, idsSeleccionados)
  const visibles = seleccion
    ? productos.filter((producto) => idsSeleccionados.has(producto.categoria.id))
    : productos

  return (
    <>
      <div className="mx-auto w-full max-w-[90rem] px-4 pt-8 sm:px-6 lg:px-8">
        {loading ? (
          <div role="status">
            <span className="sr-only">Cargando {seccion}…</span>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 3 }, (_, i) => (
                <Esqueleto key={i} className="h-10 w-28 rounded-full" />
              ))}
            </div>
            <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }, (_, i) => (
                <Esqueleto key={i} className="aspect-square rounded-2xl" />
              ))}
            </div>
          </div>
        ) : error ? (
          <ApiErrorState mensaje={error} onReintentar={recargar} />
        ) : (
          <>
            <div role="group" aria-label={`Subcategorías de ${seccion}`} className="flex flex-wrap gap-2">
              <FiltroCategoria activo={!seleccion} onClick={() => setCategoriaId(null)}>
                Todas
              </FiltroCategoria>
              {data?.subcategorias.map((categoria) => (
                <FiltroCategoria
                  key={categoria.id}
                  activo={seleccion?.id === categoria.id}
                  onClick={() => setCategoriaId(categoria.id)}
                >
                  {categoria.nombre}
                </FiltroCategoria>
              ))}
            </div>

            {visibles.length === 0 && (
              <EstadoVacio
                className="my-8"
                icono={<IconoAnimado Icono={SearchIcon} size={36} />}
                titulo={productos.length === 0 ? `Aún no hay productos de ${seccion}` : 'Aún no hay productos en esta subcategoría'}
                texto={productos.length === 0 ? 'Estamos preparando esta sección. Mientras tanto, explora el resto de la tienda.' : 'Prueba con otra subcategoría o mira todo lo que tenemos.'}
                acciones={
                  productos.length === 0 ? (
                    <Boton to="/catalogo">Explorar catálogo</Boton>
                  ) : (
                    <Boton onClick={() => setCategoriaId(null)}>{verTodos}</Boton>
                  )
                }
              />
            )}
          </>
        )}
      </div>

      {!loading && !error && visibles.length > 0 && <ProductGrid products={visibles} />}
    </>
  )
}

function FiltroCategoria({ activo, children, onClick }: {
  activo: boolean
  children: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-pressed={activo}
      onClick={onClick}
      className={`min-h-10 rounded-full border px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/50 ${
        activo
          ? 'border-rose-brand-dark bg-rose-brand-dark text-white'
          : 'border-stone-300 bg-white text-brown hover:border-rose-brand hover:text-rose-brand-dark'
      }`}
    >
      {children}
    </button>
  )
}
