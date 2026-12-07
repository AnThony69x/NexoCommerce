import Esqueleto from './Esqueleto'

/** Misma forma que `CatalogProductCard`: imagen cuadrada, categoría, nombre, precio y botón. Medidas fijas: no hay saltos al llegar los datos. */
export function EsqueletoTarjetaProducto() {
  return (
    <div>
      <Esqueleto className="aspect-square !rounded-2xl" />
      <div className="mt-4 flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <Esqueleto className="h-4 w-1/3 !rounded" />
          {/* El nombre suele ocupar dos líneas junto al botón: se reserva su alto para que no salte. */}
          <div className="mt-1 h-[3.125rem] space-y-2.5">
            <Esqueleto className="h-5 w-3/4 !rounded" />
            <Esqueleto className="h-5 w-1/2 !rounded" />
          </div>
          <Esqueleto className="mt-1 h-6 w-1/4 !rounded" />
        </div>
        <Esqueleto className="mt-5 h-10 w-10 shrink-0 !rounded-full" />
      </div>
    </div>
  )
}

/**
 * Esqueleto de una sección de productos (Repostería, Detalles, Sublimación): mismo espaciado, mismo
 * encabezado y misma cuadrícula que `*ProductGrid`, para que la página no se mueva al cargar.
 */
export default function EsqueletoSeccionProductos({ cantidad = 4 }: { cantidad?: number }) {
  return (
    <section aria-hidden="true" className="px-4 pb-14 pt-6 sm:px-6 sm:pb-16 lg:px-8 lg:pb-20">
      <div className="mx-auto w-full max-w-[90rem]">
        <div className="mb-6 flex items-end justify-between gap-4">
          <Esqueleto className="h-9 w-72 max-w-[70%] !rounded-lg" />
          <Esqueleto className="h-5 w-24 !rounded" />
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: cantidad }, (_, i) => (
            <EsqueletoTarjetaProducto key={i} />
          ))}
        </div>
      </div>
    </section>
  )
}
