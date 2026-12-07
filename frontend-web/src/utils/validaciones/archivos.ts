import type { Resultado } from './texto'

/** Límite del backend para subidas (`SubirMultimediaRequest`: 5 MB). */
export const ARCHIVO_MAX_BYTES = 5 * 1024 * 1024

export const TIPOS_IMAGEN = ['image/jpeg', 'image/png', 'image/webp'] as const
export const TIPOS_COMPROBANTE = [...TIPOS_IMAGEN, 'application/pdf'] as const

const EXTENSIONES: Record<string, string[]> = {
  'image/jpeg': ['jpg', 'jpeg'],
  'image/png': ['png'],
  'image/webp': ['webp'],
  'application/pdf': ['pdf'],
}

interface OpcionesArchivo {
  tipos: readonly string[]
  /** Texto para el mensaje: "JPG, PNG o WebP". */
  descripcionTipos: string
  nombreCampo?: string
}

function validarArchivo(archivo: File | null | undefined, opciones: OpcionesArchivo): Resultado {
  const campo = opciones.nombreCampo ?? 'El archivo'
  if (!archivo) return `Falta ${campo.toLowerCase()}.`
  if (archivo.size === 0) return `${campo} está vacío.`
  if (archivo.size > ARCHIVO_MAX_BYTES) return `${campo} no puede superar los 5 MB.`
  if (!opciones.tipos.includes(archivo.type)) return `${campo} debe ser ${opciones.descripcionTipos}.`
  // El tipo MIME lo declara el navegador; se contrasta con la extensión del nombre.
  const extension = archivo.name.split('.').pop()?.toLowerCase() ?? ''
  if (!EXTENSIONES[archivo.type]?.includes(extension)) {
    return `La extensión de ${archivo.name} no coincide con su formato.`
  }
  return true
}

/** Imagen JPG, PNG o WebP de hasta 5 MB. `nombreCampo` personaliza el mensaje ("La imagen", "La portada"…). */
export function validarImagen(archivo: File | null | undefined, nombreCampo = 'La imagen'): Resultado {
  return validarArchivo(archivo, { tipos: TIPOS_IMAGEN, descripcionTipos: 'una imagen JPG, PNG o WebP', nombreCampo })
}

/** Imagen del diseño que sube el cliente al personalizar. */
export function validarImagenDiseno(archivo: File | null | undefined): Resultado {
  return validarImagen(archivo, 'El diseño')
}

export function validarComprobante(archivo: File | null | undefined): Resultado {
  return validarArchivo(archivo, {
    tipos: TIPOS_COMPROBANTE,
    descripcionTipos: 'JPG, PNG, WebP o PDF',
    nombreCampo: 'El comprobante',
  })
}
