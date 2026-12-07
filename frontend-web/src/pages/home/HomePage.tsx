import CategoriesSection from '../../components/home/CategoriesSection'
import BenefitsSection from '../../components/home/BenefitsSection'
import CustomizationSection from '../../components/home/CustomizationSection'
import FeaturedProductsSection from '../../components/home/FeaturedProductsSection'
import HeroSection from '../../components/home/HeroSection'
import { useAsync } from '../../hooks/useAsync'
import { listarProductos } from '../../services/productsRepository'

const idsDestacados = [1, 5, 8, 2]

export default function HomePage() {
  const { data, loading, error, recargar } = useAsync(listarProductos)
  const productos = data ?? []
  const destacados = idsDestacados.flatMap((id) => {
    const producto = productos.find((item) => item.id === id && item.activo)
    return producto ? [producto] : []
  })
  const disponibles = productos.filter((producto) =>
    producto.activo && !idsDestacados.includes(producto.id) && (producto.stock === null || producto.stock > 0),
  )
  const productosPriorizados = [...destacados, ...disponibles]
  const productosConFoto = productosPriorizados.filter(
    (producto) => producto.imagen && (producto.stock === null || producto.stock > 0),
  )
  const portada = productosConFoto[0]
  const fotoDetalles = (
    productosConFoto.find((item) => item.tipo === 'DETALLE' && item.id !== portada?.id) ??
    productosConFoto.find((item) => item.tipo === 'DETALLE')
  )?.imagen

  return (
    <main>
      <HeroSection productos={productosConFoto} cargando={loading} />

      <CategoriesSection productos={productosConFoto} />

      <FeaturedProductsSection
        destacados={productosPriorizados.slice(0, idsDestacados.length)}
        productoDePortadaId={portada?.id}
        loading={loading}
        error={error}
        recargar={recargar}
      />

      <CustomizationSection imagen={fotoDetalles ?? undefined} />

      <BenefitsSection />
    </main>
  )
}
