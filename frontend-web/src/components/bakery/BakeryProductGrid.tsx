import CatalogProductCard from '../catalog/CatalogProductCard'
import type { Product } from '../../types/product'

type BakeryProductGridProps = {
  products: Product[]
}

export default function BakeryProductGrid({
  products,
}: BakeryProductGridProps) {
  return (
    <section className="px-4 pb-14 pt-6 sm:px-6 sm:pb-16 lg:px-8 lg:pb-20">
      <div className="mx-auto w-full max-w-[90rem]">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="font-display text-2xl font-semibold tracking-tight text-brown sm:text-3xl">
            Productos de repostería
          </h2>
          <span className="text-sm text-brown-soft">{products.length} {products.length === 1 ? 'producto' : 'productos'}</span>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <CatalogProductCard
              key={product.id}
              id={product.id}
              nombre={product.nombre}
              precio={product.precio}
              imagen={product.imagen}
              categoría={product.categoria.nombre}
              stock={product.stock}
              personalizar={product.tipo === 'TORTA'}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
