import { useRef, useState } from 'react'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import type { CartProduct } from '../../contexts/CartContext'
import BackButton from '../../components/common/BackButton'
import CartItem from '../../components/cart/CartItem'
import CartSummary from '../../components/cart/CartSummary'
import { useCart } from '../../hooks/useCart'
import { CartIcon } from '../../components/icons/cart'
import Boton from '../../components/ui-tienda/Boton'
import EstadoVacio from '../../components/ui-tienda/EstadoVacio'
import Esqueleto from '../../components/ui-tienda/Esqueleto'
import IconoAnimado from '../../components/ui-tienda/IconoAnimado'
import TituloPagina from '../../components/ui-tienda/TituloPagina'

export default function CartPage() {
  const { items, cargando, error, recargar, removeItem, clearCart } = useCart()

  const [accion, setAccion] = useState<{ tipo: 'eliminar'; producto: CartProduct } | { tipo: 'vaciar' }>()
  const titulo = useRef<HTMLHeadingElement>(null)

  async function confirmar() {
    if (!accion) return
    const fallo = await (accion.tipo === 'eliminar' ? removeItem(accion.producto.id) : clearCart())
    if (fallo !== null) throw new Error(fallo)
    setAccion(undefined)
    requestAnimationFrame(() => titulo.current?.focus())
  }

  // El esqueleto es solo para la primera carga: al sumar, restar o quitar se mantiene la lista a la vista.
  if (cargando && items.length === 0 && !accion) {
    return (
      <main className="min-h-screen bg-stone-50 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div role="status" className="mx-auto max-w-6xl space-y-6">
          <span className="sr-only">Cargando carrito…</span>
          <Esqueleto className="h-10 w-48" />
          <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
            <div className="space-y-4">
              <Esqueleto className="h-36 rounded-2xl" />
              <Esqueleto className="h-36 rounded-2xl" />
            </div>
            <Esqueleto className="h-64 rounded-2xl" />
          </div>
        </div>
      </main>
    )
  }

  if (items.length === 0 && !accion) {
    return (
      <main className="min-h-screen bg-stone-50 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <div className="mx-auto max-w-6xl space-y-8">
          <BackButton fallback="/" />
          <section>
            <TituloPagina ref={titulo} tabIndex={-1}>Carrito</TituloPagina>
          </section>

          {error && !accion && <div role="alert" className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">{error}<button className="ml-3 underline" onClick={() => void recargar()}>Reintentar</button></div>}

          <EstadoVacio
            icono={<IconoAnimado Icono={CartIcon} size={40} />}
            titulo="Tu carrito está vacío"
            texto="Explora el catálogo y agrega productos para verlos aquí."
            acciones={<Boton to="/catalogo" tamano="lg" animado>Explorar catálogo</Boton>}
          />
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-stone-50 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        <BackButton fallback="/" />
        <section>
          <TituloPagina ref={titulo} tabIndex={-1}>Carrito</TituloPagina>
        </section>

        {error && !accion && <div role="alert" className="rounded-lg bg-rose-50 p-4 text-sm text-rose-700">{error}<button className="ml-3 underline" onClick={() => void recargar()}>Reintentar</button></div>}

        <div className="grid gap-8 lg:grid-cols-[1fr_360px] lg:items-start">
          <section aria-busy={cargando} className={`space-y-4 transition-opacity duration-200 ${cargando ? 'opacity-70' : ''}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-brown">Lista de productos</h2>
              <Boton variante="secundario" onClick={() => setAccion({ tipo: 'vaciar' })} className="!min-h-10 !px-4 !py-2 text-rose-700">
                Vaciar carrito
              </Boton>
            </div>

            {items.map((producto) => (
              <CartItem key={producto.id} producto={producto} onEliminar={() => setAccion({ tipo: 'eliminar', producto })} />
            ))}
          </section>

          <aside className="space-y-3">
            <CartSummary />
            <Boton to="/catalogo" variante="secundario" className="mt-3 w-full">
              Continuar comprando
            </Boton>
          </aside>
        </div>
        {accion && (
          <ConfirmDialog
            abierto
            titulo={accion.tipo === 'eliminar' ? 'Eliminar producto' : 'Vaciar carrito'}
            descripcion={accion.tipo === 'eliminar'
              ? `¿Seguro que quieres quitar «${accion.producto.nombre}${accion.producto.configuracion?.nombre ? ` · ${accion.producto.configuracion.nombre}` : ''}» del carrito?`
              : '¿Seguro que quieres quitar todos los productos del carrito?'}
            textoConfirmar={accion.tipo === 'eliminar' ? 'Eliminar' : 'Vaciar carrito'}
            onConfirmar={confirmar}
            onCancelar={() => setAccion(undefined)}
          />
        )}
      </div>
    </main>
  )
}
