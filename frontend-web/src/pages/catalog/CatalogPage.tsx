import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import CatalogFilters, {
  type RangoPrecio,
} from '../../components/catalog/CatalogFilters'
import CatalogPagination from '../../components/catalog/CatalogPagination'
import CatalogSearch from '../../components/catalog/CatalogSearch'
import ProductGrid from '../../components/catalog/ProductGrid'
import { ApiErrorState } from '../../components/common/RequestState'
import EncabezadoPagina from '../../components/ui-tienda/EncabezadoPagina'
import Esqueleto from '../../components/ui-tienda/Esqueleto'
import { useAsync } from '../../hooks/useAsync'
import { listarCategorias } from '../../services/categoriesRepository'
import { listarProductos } from '../../services/productsRepository'
import type { Product } from '../../types/product'
import { incluirCategoriasActivas } from '../../utils/categoryTree'
import IconoVivo from '../../components/ui-tienda/IconoAnimado'
import { LayoutGridIcon } from '../../components/icons/layout-grid'

type OrdenCatalogo = 'destacados' | 'precio-asc' | 'precio-desc'

const OPCIONES_ORDEN: Array<{ valor: OrdenCatalogo; etiqueta: string }> = [
  { valor: 'destacados', etiqueta: 'Más destacados' },
  { valor: 'precio-asc', etiqueta: 'Precio: menor a mayor' },
  { valor: 'precio-desc', etiqueta: 'Precio: mayor a menor' },
]

const ETIQUETAS_PRECIO: Record<RangoPrecio, string> = {
  todos: '',
  'menos-20': 'Menos de $20',
  '20-40': '$20 – $40',
  'mas-40': 'Más de $40',
}

const PRODUCTOS_POR_PAGINA = 9

function coincidePrecio(precio: number, rango: RangoPrecio): boolean {
  switch (rango) {
    case 'menos-20':
      return precio < 20
    case '20-40':
      return precio >= 20 && precio <= 40
    case 'mas-40':
      return precio > 40
    case 'todos':
      return true
  }
}

function ordenar(lista: Product[], orden: OrdenCatalogo): Product[] {
  if (orden === 'precio-asc') {
    return [...lista].sort((a, b) => a.precio - b.precio)
  }
  if (orden === 'precio-desc') {
    return [...lista].sort((a, b) => b.precio - a.precio)
  }
  return lista
}

export default function CatalogPage() {
  const [searchParams] = useSearchParams()
  const [searchTerm, setSearchTerm] = useState(
    () => searchParams.get('search') ?? '',
  )
  const [categoriasSeleccionadas, setCategoriasSeleccionadas] = useState<
    string[]
  >([])
  const [rangoPrecio, setRangoPrecio] = useState<RangoPrecio>('todos')
  const [soloDisponible, setSoloDisponible] = useState(false)
  const [orden, setOrden] = useState<OrdenCatalogo>('destacados')
  const [currentPage, setCurrentPage] = useState(1)
  const [filtrosAbiertos, setFiltrosAbiertos] = useState(false)

  // Sincroniza la búsqueda que llega desde el header
  // (navigate('/catalogo?search=x')) estando ya en el catálogo: sin esto la
  // URL cambiaba pero los resultados no, y el paginador quedaba en una página
  // sin productos. Patrón de React "adjust state during render".
  const busquedaUrl = searchParams.get('search') ?? ''
  const [busquedaPrevia, setBusquedaPrevia] = useState(busquedaUrl)
  if (busquedaUrl !== busquedaPrevia) {
    setBusquedaPrevia(busquedaUrl)
    setSearchTerm(busquedaUrl)
    setCurrentPage(1)
  }

  const {
    data: productos,
    loading,
    error,
    recargar,
  } = useAsync(listarProductos)

  // Categorías del sidebar.
  const {
    data: categorias,
    loading: cargandoCategorias,
    error: errorCategorias,
    recargar: recargarCategorias,
  } = useAsync(listarCategorias, [])

  const categoriasActivas = (categorias ?? []).filter((categoria) => categoria.activo)
  const nombresCategorias = categoriasActivas.map((categoria) => categoria.nombre)
  const idsCategoriasSeleccionadas = new Set<number>()
  for (const categoria of categoriasActivas) {
    if (categoriasSeleccionadas.includes(categoria.nombre)) {
      incluirCategoriasActivas(categoria, idsCategoriasSeleccionadas)
    }
  }

  const normalizedSearchTerm = searchTerm.trim().toLowerCase()
  const filteredProducts = (productos ?? []).filter((product) => {
    const matchesName = product.nombre
      .toLowerCase()
      .includes(normalizedSearchTerm)
    const matchesCategory =
      categoriasSeleccionadas.length === 0 ||
      idsCategoriasSeleccionadas.has(product.categoria.id)
    const matchesPrice = coincidePrecio(product.precio, rangoPrecio)
    // stock null = sin control de inventario → disponible.
    const matchesAvailability =
      !soloDisponible ||
      (product.activo && (product.stock === null || product.stock > 0))

    return matchesName && matchesCategory && matchesPrice && matchesAvailability
  })
  const orderedProducts = ordenar(filteredProducts, orden)
  const totalPages = Math.max(
    1,
    Math.ceil(orderedProducts.length / PRODUCTOS_POR_PAGINA),
  )
  const paginatedProducts = orderedProducts.slice(
    (currentPage - 1) * PRODUCTOS_POR_PAGINA,
    currentPage * PRODUCTOS_POR_PAGINA,
  )

  const hayFiltrosActivos =
    categoriasSeleccionadas.length > 0 ||
    rangoPrecio !== 'todos' ||
    soloDisponible

  function limpiarFiltros() {
    setCategoriasSeleccionadas([])
    setRangoPrecio('todos')
    setSoloDisponible(false)
    setCurrentPage(1)
  }

  return (
    <main className="min-h-screen bg-cream">
      <EncabezadoPagina
        etiqueta="Todo el catálogo"
        titulo="Tienda"
        descripcion="Tortas, regalos personalizados y sublimación en un solo lugar. Filtra, ordena y encuentra lo ideal."
        volverA="/"
      />
      <div className="mx-auto w-full max-w-[90rem] space-y-8 px-4 py-10 sm:px-6 lg:px-8">
        {/* Buscador + orden */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
          <CatalogSearch
            searchTerm={searchTerm}
            onSearchChange={(value) => {
              setSearchTerm(value)
              setCurrentPage(1)
            }}
          />

          <div className="sm:w-64">
            <label
              htmlFor="orden-catalogo"
              className="block text-sm font-semibold uppercase tracking-[0.14em] text-brown-soft"
            >
              Ordenar por
            </label>
            <select
              id="orden-catalogo"
              value={orden}
              onChange={(event) => {
                setOrden(event.target.value as OrdenCatalogo)
                setCurrentPage(1)
              }}
              className="mt-2 min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 py-3 text-base text-brown outline-none transition-colors focus:border-rose-brand focus-visible:ring-2 focus-visible:ring-rose-brand/30"
            >
              {OPCIONES_ORDEN.map((opcion) => (
                <option key={opcion.valor} value={opcion.valor}>
                  {opcion.etiqueta}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Chips de filtros activos */}
        <div className="flex flex-wrap items-center gap-2">
          {categoriasSeleccionadas.map((nombre) => (
            <button
              key={nombre}
              type="button"
              onClick={() => {
                setCategoriasSeleccionadas((actuales) =>
                  actuales.filter((actual) => actual !== nombre),
                )
                setCurrentPage(1)
              }}
              aria-label={`Quitar filtro ${nombre}`}
              className="inline-flex items-center gap-2 rounded-full bg-rose-brand-dark px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-rose-brand-ink"
            >
              {nombre}
              <span aria-hidden="true">×</span>
            </button>
          ))}

          {rangoPrecio !== 'todos' && (
            <button
              type="button"
              onClick={() => {
                setRangoPrecio('todos')
                setCurrentPage(1)
              }}
              aria-label="Quitar filtro de precio"
              className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-brown-soft transition-colors hover:border-rose-brand hover:text-rose-brand-dark"
            >
              {ETIQUETAS_PRECIO[rangoPrecio]}
              <span aria-hidden="true">×</span>
            </button>
          )}

          {soloDisponible && (
            <button
              type="button"
              onClick={() => {
                setSoloDisponible(false)
                setCurrentPage(1)
              }}
              aria-label="Quitar filtro de disponibilidad"
              className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-brown-soft transition-colors hover:border-rose-brand hover:text-rose-brand-dark"
            >
              Disponible ahora
              <span aria-hidden="true">×</span>
            </button>
          )}

          {hayFiltrosActivos && (
            <button
              type="button"
              onClick={limpiarFiltros}
              className="ml-1 text-sm font-medium text-brown-soft underline underline-offset-2 transition-colors hover:text-rose-brand-dark"
            >
              Limpiar filtros
            </button>
          )}
        </div>

        {/* Sidebar + resultados */}
        <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
          <button
            type="button"
            onClick={() => setFiltrosAbiertos((abierto) => !abierto)}
            aria-expanded={filtrosAbiertos}
            aria-controls="filtros-catalogo"
            className="flex min-h-12 items-center justify-between rounded-2xl border border-stone-200 bg-white px-5 text-base font-semibold text-brown shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/40 lg:hidden"
          >
            Filtros
            <span aria-hidden="true">{filtrosAbiertos ? '−' : '+'}</span>
          </button>
          <div id="filtros-catalogo" className={`${filtrosAbiertos ? 'block' : 'hidden'} lg:block`}>
          <CatalogFilters
            categorias={nombresCategorias}
            categoriasSeleccionadas={categoriasSeleccionadas}
            onCategoriasChange={(nombres) => {
              setCategoriasSeleccionadas(nombres)
              setCurrentPage(1)
            }}
            categoriasCargando={cargandoCategorias}
            categoriasError={errorCategorias}
            onReintentarCategorias={recargarCategorias}
            rangoPrecio={rangoPrecio}
            onRangoPrecioChange={(valor) => {
              setRangoPrecio(valor)
              setCurrentPage(1)
            }}
            soloDisponible={soloDisponible}
            onSoloDisponibleChange={(valor) => {
              setSoloDisponible(valor)
              setCurrentPage(1)
            }}
          />
          </div>

          <div>
            {loading ? (
              <div role="status">
                <span className="sr-only">Cargando catálogo…</span>
                <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                  {Array.from({ length: 6 }, (_, i) => (
                    <div key={i}>
                      <Esqueleto className="aspect-square rounded-2xl" />
                      <Esqueleto className="mt-4 h-3 w-1/3 rounded" />
                      <Esqueleto className="mt-2 h-5 w-3/4 rounded" />
                      <Esqueleto className="mt-2 h-4 w-1/4 rounded" />
                    </div>
                  ))}
                </div>
              </div>
            ) : error ? (
              <ApiErrorState mensaje={error} onReintentar={recargar} />
            ) : (
              <>
                <div className="mb-6 flex items-center justify-between gap-4">
                  <p className="text-base text-brown-soft">
                    {orderedProducts.length} producto
                    {orderedProducts.length === 1 ? '' : 's'}
                  </p>
                  <span className="flex items-center gap-1.5 text-sm text-brown-soft">
                    Cuadrícula
                    <IconoVivo Icono={LayoutGridIcon} size={16} />
                  </span>
                </div>

                <ProductGrid
                  productos={paginatedProducts}
                  badgeDestacado={orden === 'destacados'}
                  onLimpiarFiltros={hayFiltrosActivos ? limpiarFiltros : undefined}
                />

                <div className="mt-10">
                  <CatalogPagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={setCurrentPage}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}
