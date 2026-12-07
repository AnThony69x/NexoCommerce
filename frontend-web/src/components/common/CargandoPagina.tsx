import Esqueleto from '../ui-tienda/Esqueleto'
import EsqueletoSeccionProductos from '../ui-tienda/EsqueletoProductos'

/**
 * Estado de carga de una pagina (carga diferida de rutas). Se muestra dentro del layout, de modo que
 * el header y el footer no desaparecen mientras baja el trozo de JavaScript de la seccion. Tiene la
 * forma de una pagina de seccion (portada + cuadricula) y una altura minima fija, para que no salte.
 */
export default function CargandoPagina() {
  return (
    <div role="status" className="min-h-[80vh]">
      <span className="sr-only">Cargando…</span>
      {/* Portada de 280 px (la de Repostería, Detalles y Sublimación) y fila de filtros: el contenido real empieza en el mismo punto. */}
      <div aria-hidden="true" className="flex h-[17.5rem] items-center border-b border-stone-200 bg-cream-rose px-4 sm:px-6 lg:px-8">
        <div className="mx-auto w-full max-w-[90rem] space-y-4">
          <Esqueleto className="h-8 w-40 !rounded-full" />
          <Esqueleto className="h-14 w-80 max-w-full !rounded-xl" />
          <Esqueleto className="h-5 w-2/3 max-w-xl !rounded" />
        </div>
      </div>
      <div aria-hidden="true" className="mx-auto flex w-full max-w-[90rem] gap-2 px-4 pt-8 sm:px-6 lg:px-8">
        {Array.from({ length: 3 }, (_, i) => (
          <Esqueleto key={i} className="h-10 w-28 !rounded-full" />
        ))}
      </div>
      <EsqueletoSeccionProductos />
    </div>
  )
}
