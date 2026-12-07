import type { ComponentProps } from 'react'
import { BoxIcon } from '../components/icons/box'
import { ClipboardCheckIcon } from '../components/icons/clipboard-check'
import { CookingPotIcon } from '../components/icons/cooking-pot'
import { CreditCardIcon } from '../components/icons/credit-card'
import { FileTextIcon } from '../components/icons/file-text'
import { GalleryThumbnailsIcon } from '../components/icons/gallery-thumbnails'
import { LayersIcon } from '../components/icons/layers'
import { LayoutGridIcon } from '../components/icons/layout-grid'
import { SettingsIcon } from '../components/icons/settings'
import { UsersIcon } from '../components/icons/users'
import type IconoAnimado from '../components/ui-tienda/IconoAnimado'

export type IconoAdmin = ComponentProps<typeof IconoAnimado>['Icono']

/**
 * Colores de un área del panel. Son clases completas (no se arman con texto) para que Tailwind
 * las encuentre al compilar. Cada área conserva siempre el mismo color: así se reconoce de un vistazo.
 */
export type TonoAdmin = {
  /** Cuadro del icono sobre fondo claro (tarjetas, encabezados). */
  icono: string
  /** Cuadro del icono sobre la barra lateral oscura. */
  iconoOscuro: string
  /** Barra o acento sólido. */
  barra: string
  /** Punto pequeño junto al título de un grupo. */
  punto: string
  /** Fondo suave de la cabecera de una tabla. */
  encabezado: string
  /** Texto de énfasis (cifras, vínculos). */
  texto: string
  /** Borde al pasar el cursor sobre una tarjeta. */
  borde: string
}

const TONOS = {
  ambar: { icono: 'bg-amber-100 text-amber-700', iconoOscuro: 'bg-amber-400/15 text-amber-300', barra: 'bg-amber-500', punto: 'bg-amber-400', encabezado: 'bg-amber-50', texto: 'text-amber-800', borde: 'hover:border-amber-300' },
  verde: { icono: 'bg-emerald-100 text-emerald-700', iconoOscuro: 'bg-emerald-400/15 text-emerald-300', barra: 'bg-emerald-500', punto: 'bg-emerald-400', encabezado: 'bg-emerald-50', texto: 'text-emerald-800', borde: 'hover:border-emerald-300' },
  azul: { icono: 'bg-sky-100 text-sky-700', iconoOscuro: 'bg-sky-400/15 text-sky-300', barra: 'bg-sky-500', punto: 'bg-sky-400', encabezado: 'bg-sky-50', texto: 'text-sky-800', borde: 'hover:border-sky-300' },
  rosa: { icono: 'bg-rose-100 text-rose-700', iconoOscuro: 'bg-rose-400/15 text-rose-300', barra: 'bg-rose-500', punto: 'bg-rose-400', encabezado: 'bg-rose-50', texto: 'text-rose-800', borde: 'hover:border-rose-300' },
  violeta: { icono: 'bg-violet-100 text-violet-700', iconoOscuro: 'bg-violet-400/15 text-violet-300', barra: 'bg-violet-500', punto: 'bg-violet-400', encabezado: 'bg-violet-50', texto: 'text-violet-800', borde: 'hover:border-violet-300' },
  neutro: { icono: 'bg-stone-200 text-stone-700', iconoOscuro: 'bg-white/10 text-stone-300', barra: 'bg-stone-500', punto: 'bg-stone-400', encabezado: 'bg-stone-100', texto: 'text-stone-800', borde: 'hover:border-stone-400' },
} satisfies Record<string, TonoAdmin>

export type GrupoAdmin = 'Resumen' | 'Operaciones' | 'Catálogo y contenido' | 'Administración'

export type SeccionAdmin = {
  titulo: string
  href: string
  descripcion: string
  grupo: GrupoAdmin
  Icono: IconoAdmin
  tono: TonoAdmin
}

/** Una sola fuente de verdad: barra lateral, encabezados, tablas y accesos rápidos salen de aquí. */
export const SECCIONES_ADMIN: SeccionAdmin[] = [
  { titulo: 'Dashboard', href: '/admin', descripcion: 'Resumen de la tienda', grupo: 'Resumen', Icono: LayoutGridIcon, tono: TONOS.rosa },
  { titulo: 'Pedidos', href: '/admin/pedidos', descripcion: 'Seguimiento y estados', grupo: 'Operaciones', Icono: ClipboardCheckIcon, tono: TONOS.ambar },
  { titulo: 'Pagos', href: '/admin/pagos', descripcion: 'Verificación y comprobantes', grupo: 'Operaciones', Icono: CreditCardIcon, tono: TONOS.verde },
  { titulo: 'Producción', href: '/admin/produccion', descripcion: 'Capacidad y cupos', grupo: 'Operaciones', Icono: CookingPotIcon, tono: TONOS.azul },
  { titulo: 'Productos', href: '/admin/productos', descripcion: 'Catálogo y personalización', grupo: 'Catálogo y contenido', Icono: BoxIcon, tono: TONOS.rosa },
  { titulo: 'Categorías', href: '/admin/categorias', descripcion: 'Árbol y organización', grupo: 'Catálogo y contenido', Icono: LayersIcon, tono: TONOS.rosa },
  { titulo: 'Publicaciones', href: '/admin/publicaciones', descripcion: 'Contenido editorial', grupo: 'Catálogo y contenido', Icono: FileTextIcon, tono: TONOS.violeta },
  { titulo: 'Multimedia', href: '/admin/multimedia', descripcion: 'Imágenes y archivos', grupo: 'Catálogo y contenido', Icono: GalleryThumbnailsIcon, tono: TONOS.violeta },
  { titulo: 'Usuarios', href: '/admin/usuarios', descripcion: 'Clientes y roles', grupo: 'Administración', Icono: UsersIcon, tono: TONOS.neutro },
  { titulo: 'Configuración', href: '/admin/configuracion', descripcion: 'Datos de la tienda', grupo: 'Administración', Icono: SettingsIcon, tono: TONOS.neutro },
]

export const GRUPOS_ADMIN: GrupoAdmin[] = ['Resumen', 'Operaciones', 'Catálogo y contenido', 'Administración']

/** Sección a la que pertenece una ruta: `/admin/pedidos/12` es Pedidos; `/admin` solo es el Dashboard. */
export function seccionDeRuta(pathname: string): SeccionAdmin | undefined {
  const ruta = pathname.replace(/\/+$/, '') || '/'
  return SECCIONES_ADMIN
    .filter((s) => (s.href === '/admin' ? ruta === '/admin' : ruta === s.href || ruta.startsWith(`${s.href}/`)))
    .sort((a, b) => b.href.length - a.href.length)[0]
}
