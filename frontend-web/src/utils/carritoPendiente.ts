import type { CartItemConfiguration } from '../contexts/CartContext'

/**
 * Lo que la persona quería agregar al carrito cuando aún no había iniciado sesión. Vive en la
 * pestaña (sessionStorage) y caduca pronto: al volver del ingreso se agrega solo y se borra.
 */
export type CarritoPendiente = { productoId: number; cantidad: number; configuracion: CartItemConfiguration }

const CLAVE = 'nexocommerce.carritoPendiente.v1'
const VIGENCIA_MS = 30 * 60 * 1000

export function guardarPendiente(pendiente: CarritoPendiente): void {
  try {
    sessionStorage.setItem(CLAVE, JSON.stringify({ ...pendiente, en: Date.now() }))
  } catch {
    // Sin almacenamiento: al volver tendrá que pulsar Agregar otra vez.
  }
}

/** Devuelve lo pendiente si es de este producto y no caducó; en cualquier otro caso, `null`. */
export function leerPendiente(productoId: number): CarritoPendiente | null {
  try {
    const crudo = sessionStorage.getItem(CLAVE)
    if (!crudo) return null
    const dato = JSON.parse(crudo) as CarritoPendiente & { en: number }
    if (dato.productoId !== productoId || Date.now() - dato.en > VIGENCIA_MS) return null
    return { productoId: dato.productoId, cantidad: dato.cantidad, configuracion: dato.configuracion ?? {} }
  } catch {
    return null
  }
}

export function borrarPendiente(): void {
  try {
    sessionStorage.removeItem(CLAVE)
  } catch {
    // Nada que borrar.
  }
}
