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
  const productosConFoto = [...destacados, ...productos.filter((producto) => !idsDestacados.includes(producto.id))]
    .filter((producto) => producto.activo && producto.imagen && (producto.stock === null || producto.stock > 0))
  const portada = productosConFoto[0]

  return (
    <main>
      <HeroSection producto={portada} />

      <CategoriesSection productos={productosConFoto} />

      <FeaturedProductsSection
        destacados={destacados}
        productoDePortadaId={portada?.id}
        loading={loading}
        error={error}
        recargar={recargar}
      />

      <CustomizationSection />

      <BenefitsSection />
    </main>
  )
}
