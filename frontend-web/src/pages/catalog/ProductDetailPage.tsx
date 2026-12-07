import { useEffect, useRef, useState } from 'react'
import { useSeo } from '../../hooks/useSeo'
import { useLocation, useParams } from 'react-router-dom'
import BackButton from '../../components/common/BackButton'
import Dialog from '../../components/common/Dialog'
import ProductGallery from '../../components/catalog/ProductGallery'
import ProductCustomization from '../../components/catalog/ProductCustomization'
import ProductInfo from '../../components/catalog/ProductInfo'
import RelatedProducts from '../../components/catalog/RelatedProducts'
import { ApiErrorState } from '../../components/common/RequestState'
import AlertaError from '../../components/formularios/AlertaError'
import { SearchIcon } from '../../components/icons/search'
import Boton from '../../components/ui-tienda/Boton'
import EstadoVacio from '../../components/ui-tienda/EstadoVacio'
import Esqueleto from '../../components/ui-tienda/Esqueleto'
import IconoAnimado from '../../components/ui-tienda/IconoAnimado'
import Migas from '../../components/ui-tienda/Migas'
import { useAsync } from '../../hooks/useAsync'
import { useCart } from '../../hooks/useCart'
import { STOCK_CARRITO_SIN_LIMITE } from '../../contexts/CartContext'
import { obtenerProducto } from '../../services/productsRepository'
import { imagenProducto } from '../../utils/imagenProducto'
import { useAuth } from '../../hooks/useAuth'
import type { CartItemConfiguration, CartProduct } from '../../contexts/CartContext'
import type { ProductDetalle, ProductoTipo } from '../../types/product'
import { borrarPendiente, guardarPendiente, leerPendiente } from '../../utils/carritoPendiente'

const MAIN = 'min-h-screen bg-stone-50 px-4 py-6 pb-28 sm:px-6 sm:py-8 lg:px-8 lg:pb-14'
const CONTENEDOR = 'mx-auto w-full max-w-[90rem]'

/** Sección de la tienda a la que pertenece cada tipo de producto (para las migas de pan). */
const SECCION: Record<ProductoTipo, { etiqueta: string; to: string }> = {
  TORTA: { etiqueta: 'Repostería', to: '/reposteria' },
  DETALLE: { etiqueta: 'Detalles personalizados', to: '/detalles' },
  SUBLIMACION: { etiqueta: 'Sublimación', to: '/sublimacion' },
}

/** Marcador de espacio mientras llega el producto: misma forma que la página final. */
function EsqueletoDetalle() {
  return (
    <div role="status" className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-12">
      <span className="sr-only">Cargando producto…</span>
      <Esqueleto className="aspect-square rounded-3xl" />
      <div className="space-y-5">
        <Esqueleto className="h-4 w-32" />
        <Esqueleto className="h-12 w-3/4" />
        <Esqueleto className="h-10 w-40" />
        <Esqueleto className="h-24 w-full" />
        <Esqueleto className="h-40 w-full rounded-2xl" />
        <Esqueleto className="h-14 w-full rounded-full" />
      </div>
    </div>
  )
}

/** Lo que el carrito necesita saber del producto que se agrega. */
function productoParaCarrito(product: ProductDetalle): Omit<CartProduct, 'cantidad'> {
  return {
    id: String(product.id),
    nombre: product.nombre,
    imagen: imagenProducto(product.imagenes[0]?.url),
    precioUnitario: product.precio,
    categoría: product.categoria.nombre ?? product.tipo,
    stock: product.stock ?? STOCK_CARRITO_SIN_LIMITE,
  }
}

export default function ProductDetailPage() {
  const { addItem, totalItems, error: errorCarrito } = useCart()
  const { user } = useAuth()
  const [pedirIngreso, setPedirIngreso] = useState(false)
  // Unidades agregadas en la última compra: el aviso solo sale si el carrito realmente creció.
  const [agregadas, setAgregadas] = useState<number | null>(null)
  const unidadesAntes = useRef<number | null>(null)
  const location = useLocation()
  const { id } = useParams()
  // Si se vuelve del ingreso, la configuración elegida (plantilla, comentario) se recupera de lo guardado.
  const [configuracion, setConfiguracion] = useState<CartItemConfiguration>(
    () => leerPendiente(Number(id ?? ''))?.configuracion ?? {},
  )
  useEffect(() => {
    if (unidadesAntes.current === null || totalItems <= unidadesAntes.current) return
    setAgregadas(totalItems - unidadesAntes.current)
    unidadesAntes.current = null
  }, [totalItems])
  const idProducto = Number(id ?? '')
  const {
    data: product,
    loading,
    error,
    recargar,
  } = useAsync(() => obtenerProducto(idProducto), [id])

  // Al volver del ingreso se agrega solo lo que la persona había elegido, sin que pulse otra vez.
  useEffect(() => {
    if (!user || !product) return
    const pendiente = leerPendiente(product.id)
    if (!pendiente) return
    borrarPendiente()
    unidadesAntes.current = totalItems
    void addItem(productoParaCarrito(product), pendiente.cantidad, pendiente.configuracion)
  }, [user, product, totalItems, addItem])

  const stockProducto = product?.detalle?.stock
  useSeo(
    product
      ? {
          titulo: product.nombre,
          descripcion: (product.descripcion ?? `${product.nombre}: repostería artesanal y regalos personalizados de Dulces Aesca.`).slice(0, 160),
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'Product',
            name: product.nombre,
            description: product.descripcion ?? undefined,
            image: product.imagenes.map((imagen) => imagenProducto(imagen.url)),
            offers: {
              '@type': 'Offer',
              price: product.precio.toFixed(2),
              priceCurrency: 'USD',
              availability:
                stockProducto !== undefined && stockProducto <= 0 ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
            },
          },
        }
      : null,
  )

  if (loading) {
    return (
      <main className={MAIN}>
        <div className={`${CONTENEDOR} space-y-8`}>
          <BackButton fallback="/catalogo" />
          <EsqueletoDetalle />
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main className={MAIN}>
        <div className={`${CONTENEDOR} space-y-8`}>
          <BackButton fallback="/catalogo" />
          <ApiErrorState mensaje={error} onReintentar={recargar} />
        </div>
      </main>
    )
  }

  if (!product) {
    return (
      <main className={MAIN}>
        <div className={`${CONTENEDOR} space-y-8`}>
          <BackButton fallback="/catalogo" />
          <EstadoVacio
            icono={<IconoAnimado Icono={SearchIcon} size={40} />}
            titulo="Producto no encontrado"
            texto="El producto solicitado no existe o no está disponible."
            acciones={
              <Boton to="/catalogo" tamano="lg" animado>
                Ver el catálogo
              </Boton>
            }
          />
        </div>
      </main>
    )
  }

  // Etiqueta de categoría: nombre resuelto; si falta, se usa el tipo.
  const etiquetaCategoria = product.categoria.nombre ?? product.tipo
  const seccion = SECCION[product.tipo]

  // Galería desde las imágenes del producto (mínimo una para la galería).
  const imagenesGaleria =
    product.imagenes.length > 0
      ? product.imagenes.map((imagen, indice) => ({
          src: imagenProducto(imagen.url),
          alt: `${product.nombre} — imagen ${indice + 1}`,
        }))
      : [{ src: imagenProducto(null), alt: product.nombre }]

  return (
    <main className={MAIN}>
      <div className={`${CONTENEDOR} space-y-12`}>
        <Migas
          items={[
            { etiqueta: 'Inicio', to: '/' },
            { etiqueta: seccion.etiqueta, to: seccion.to },
            { etiqueta: product.nombre },
          ]}
        />

        <section className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-12">
          <div className="lg:sticky lg:top-24 lg:self-start">
            <ProductGallery images={imagenesGaleria} />
          </div>

          <div>
            <ProductInfo
              nombre={product.nombre}
              categoría={etiquetaCategoria}
              precio={product.precio}
              stock={product.stock}
              requiereConfiguracion={product.tipo === 'SUBLIMACION'
                && !configuracion.plantilla_diseno_id
                && !configuracion.diseno_personalizado_id}
              descripción={product.descripcion}
              agregadas={agregadas}
              onCerrarAviso={() => setAgregadas(null)}
              onAddToCart={(quantity) => {
                // Sin sesión no hay carrito: se pide ingresar y se vuelve a este producto.
                if (!user) {
                  guardarPendiente({ productoId: product.id, cantidad: quantity, configuracion })
                  setPedirIngreso(true)
                  return
                }
                unidadesAntes.current = totalItems
                setAgregadas(null)
                return addItem(productoParaCarrito(product), quantity, configuracion)
              }}
            >
              <ProductCustomization
                product={product}
                value={configuracion}
                autenticado={user?.role === 'CLIENTE'}
                onChange={setConfiguracion}
              />
            </ProductInfo>
            {errorCarrito && (
              <AlertaError titulo="No pudimos agregar el producto" mensaje={errorCarrito} className="mt-4" />
            )}
            {pedirIngreso && (
              <Dialog titulo="Inicia sesión para agregar al carrito" onCerrar={() => setPedirIngreso(false)}>
                <p className="text-base leading-7 text-brown-soft">
                  Guardamos tu selección de <strong className="text-brown">{product.nombre}</strong>. Al ingresar volverás aquí y se agregará a tu carrito.
                </p>
                <div className="mt-6 flex flex-wrap justify-end gap-2">
                  <Boton variante="fantasma" onClick={() => setPedirIngreso(false)}>
                    Seguir viendo
                  </Boton>
                  <Boton variante="secundario" to="/registro" estado={{ from: location.pathname + location.search }}>
                    Crear cuenta
                  </Boton>
                  <Boton to="/login" estado={{ from: location.pathname + location.search }} animado>
                    Iniciar sesión
                  </Boton>
                </div>
              </Dialog>
            )}
          </div>
        </section>

        <RelatedProducts categoriaId={product.categoria.id} excluirId={product.id} />
      </div>
    </main>
  )
}
