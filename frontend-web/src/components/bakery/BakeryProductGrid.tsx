import CatalogProductCard from '../catalog/CatalogProductCard'
import type { Product } from '../../types/product'

type BakeryProductGridProps = {
  products: Product[]
}

export default function BakeryProductGrid({
  products,
}: BakeryProductGridProps) {
  return (
    <section className="border-b border-stone-200 bg-white px-4 py-10 sm:px-6 sm:py-14 lg:px-8 lg:py-16">
      <div className="mx-auto w-full max-w-[90rem]">
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 className="text-2xl font-semibold tracking-tight text-stone-800 sm:text-3xl">
            Productos de repostería
          </h2>
          <span className="text-xs text-stone-500">Nuestra selección</span>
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
