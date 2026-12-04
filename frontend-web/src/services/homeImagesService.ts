import { config } from '../config/app'
import type { ApiEnvelope } from '../types/api'
import type { CategoryImagen } from '../types/category'
import { apiClient } from './api'

type ImagenPublica = Pick<CategoryImagen, 'url' | 'ruta_archivo'>

export function urlImagenPublica(referencia: string | null | undefined): string | null {
  if (!referencia) return null
  if (/^https?:\/\//i.test(referencia) || referencia.startsWith('/')) return referencia
  if (!config.apiUrl) return null

  const ruta = referencia.split('/').map(encodeURIComponent).join('/')
  return `${config.apiUrl.replace(/\/$/, '')}/multimedia/publico/${ruta}`
}

export async function obtenerPortada(): Promise<string | null> {
  if (config.mockMode) return null

  const { data } = await apiClient.get<ApiEnvelope<ImagenPublica | null>>('/tienda/portada')
  return data.data?.url ?? urlImagenPublica(data.data?.ruta_archivo)
}

export async function subirImagenInicio(
  archivo: File,
  destino: 'portada' | 'categorias',
): Promise<CategoryImagen> {
  const formulario = new FormData()
  formulario.append('archivo', archivo)
  formulario.append('destino', destino)
  const { data } = await apiClient.post<ApiEnvelope<CategoryImagen>>('/multimedia', formulario, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data.data
}

export async function guardarImagenCategoria(categoriaId: number, imagen: CategoryImagen): Promise<string | null> {
  await apiClient.patch(`/admin/categorias/${categoriaId}/imagen`, {
    imagen_id: imagen.id,
  })
  return imagen.url ?? urlImagenPublica(imagen.ruta_archivo)
}
