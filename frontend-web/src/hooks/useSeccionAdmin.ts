import { useContext } from 'react'
import { UNSAFE_LocationContext } from 'react-router-dom'
import { seccionDeRuta, type SeccionAdmin } from '../data/adminSecciones'

/**
 * Sección del panel que se está viendo (icono, color y nombre), según la ruta. Si el componente se
 * dibuja fuera de un Router (por ejemplo en una prueba) devuelve `undefined` y se ve con los colores neutros.
 */
export function useSeccionAdmin(): SeccionAdmin | undefined {
  const contexto = useContext(UNSAFE_LocationContext)
  return contexto ? seccionDeRuta(contexto.location.pathname) : undefined
}
