import CatalogProductCard from './CatalogProductCard'
import { SearchIcon } from '../icons/search'
import Boton from '../ui-tienda/Boton'
import EstadoVacio from '../ui-tienda/EstadoVacio'
import IconoAnimado from '../ui-tienda/IconoAnimado'
import type { Product } from '../../types/product'

type ProductGridProps = {
  productos: Product[]
  /** Badge "Más pedido" para el producto id 1 (torta jardín del catálogo). */
  badgeDestacado: boolean
  /** Si se da, el estado vacío ofrece quitar los filtros. */
  onLimpiarFiltros?: () => void
}

export default function ProductGrid({
  productos,
  badgeDestacado,
  onLimpiarFiltros,
}: ProductGridProps) {
  if (productos.length === 0) {
    return (
      <div role="status">
        <EstadoVacio
          icono={<IconoAnimado Icono={SearchIcon} size={36} />}
          titulo="No encontramos productos"
          texto="Prueba con otra búsqueda o quita algunos filtros para ver más opciones."
          acciones={onLimpiarFiltros ? <Boton onClick={onLimpiarFiltros}>Quitar filtros</Boton> : undefined}
        />
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {productos.map((producto) => {
        const agotado = producto.stock !== null && producto.stock <= 0
        let badge: string | undefined
        if (!agotado) {
          if (badgeDestacado && producto.id === 1) {
            badge = 'Más pedido'
          } else if (producto.tipo === 'SUBLIMACION') {
            badge = 'Personalizado'
          }
        }

        return (
          <CatalogProductCard
            key={producto.id}
            id={producto.id}
            nombre={producto.nombre}
            precio={producto.precio}
            imagen={producto.imagen}
            categoría={producto.categoria.nombre}
            stock={producto.stock}
            badge={badge}
            personalizar={producto.tipo === 'SUBLIMACION'}
          />
        )
      })}
    </div>
  )
}
