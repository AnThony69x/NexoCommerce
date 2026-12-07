import { useSyncExternalStore } from 'react'

/**
 * Indica si una media query se cumple y se actualiza al cambiar el tamaño de la pantalla.
 * Sin `matchMedia` (por ejemplo, en las pruebas) devuelve `true`, es decir, "pantalla grande".
 */
export function useMediaQuery(consulta: string): boolean {
  return useSyncExternalStore(
    (avisar) => {
      if (typeof window.matchMedia !== 'function') return () => {}
      const lista = window.matchMedia(consulta)
      lista.addEventListener('change', avisar)
      return () => lista.removeEventListener('change', avisar)
    },
    () => (typeof window.matchMedia === 'function' ? window.matchMedia(consulta).matches : true),
    () => true,
  )
}
