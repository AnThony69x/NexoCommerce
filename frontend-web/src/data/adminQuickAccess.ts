import type { AdminQuickAccessItem } from '../types/admin'
import { SECCIONES_ADMIN } from './adminSecciones'

/** Accesos rápidos del Dashboard: todas las secciones menos el propio Dashboard. */
export const adminQuickAccess: AdminQuickAccessItem[] = SECCIONES_ADMIN
  .filter((seccion) => seccion.href !== '/admin')
  .map(({ titulo, descripcion, href }) => ({ titulo, descripcion, href }))
