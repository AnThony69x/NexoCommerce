import { useRef, useState } from 'react'
import { useAdmin } from '../contexts/AdminContext'
import { useAuth } from './useAuth'
import type { AdminMedia } from '../types/admin'
import { aplicarErroresServidor, mensajeDeError, validarComprobante, validarImagen } from '../utils/validaciones'

export const DESTINOS_MULTIMEDIA = [
  ['productos', 'Productos'],
  ['publicaciones', 'Publicaciones'],
  ['categorias', 'Categorías'],
  ['tienda', 'Tienda'],
  ['disenos', 'Diseños'],
  ['personalizaciones', 'Personalizaciones'],
  ['comprobantes', 'Comprobantes'],
] as const

type Destino = typeof DESTINOS_MULTIMEDIA[number][0]
type Campo = 'archivo' | 'destino'
type ResultadoSubida =
  | { estado: 'inicial' | 'procesando' }
  | { estado: 'exito'; mensaje: string }
  | { estado: 'error'; campos: Partial<Record<Campo, string>>; errores: string[]; mensaje?: string }

export function validarSubidaMultimedia(archivo: File, destino: string): Partial<Record<Campo, string>> {
  if (!DESTINOS_MULTIMEDIA.some(([valor]) => valor === destino)) return { destino: 'Selecciona un destino válido.' }
  if (archivo.type === 'application/pdf' && destino !== 'comprobantes') {
    return { destino: 'Los archivos PDF solo pueden registrarse como comprobantes.' }
  }
  const validacion = destino === 'comprobantes' ? validarComprobante(archivo) : validarImagen(archivo, 'El archivo')
  return validacion === true ? {} : { archivo: validacion }
}

export function useAdminMediaActions() {
  const { subirMultimedia, alternarMultimedia } = useAdmin()
  const { user } = useAuth()
  const puedeAdministrar = user?.role === 'ADMIN'
  const [destino, setDestino] = useState<Destino>('productos')
  const [subida, setSubida] = useState<ResultadoSubida>({ estado: 'inicial' })
  const [vistaPrevia, setVistaPrevia] = useState<string>()
  const [mensajeEstado, setMensajeEstado] = useState<string>()
  const ocupado = useRef(false)

  function cambiarDestino(valor: string) {
    if (ocupado.current || !DESTINOS_MULTIMEDIA.some(([opcion]) => opcion === valor)) return
    setDestino(valor as Destino)
    setSubida({ estado: 'inicial' })
  }

  async function subir(archivo: File) {
    if (!puedeAdministrar || ocupado.current) return
    const campos = validarSubidaMultimedia(archivo, destino)
    if (campos.archivo || campos.destino) {
      setSubida({ estado: 'error', campos, errores: [] })
      return
    }

    ocupado.current = true
    setSubida({ estado: 'procesando' })
    try {
      const resultado = await subirMultimedia(archivo, destino)
      setVistaPrevia(resultado.tipoMime.startsWith('image/') ? resultado.url : undefined)
      setSubida({ estado: 'exito', mensaje: `Archivo "${archivo.name}" subido.` })
    } catch (error) {
      const campos: Partial<Record<Campo, string>> = {}
      const errores = aplicarErroresServidor<Campo>((campo, detalle) => {
        campos[campo] = detalle.message
      }, error, { archivo: 'archivo', destino: 'destino' })
      const mensaje = !campos.archivo && !campos.destino || errores.length
        ? mensajeDeError(error, 'No se pudo subir el archivo.')
        : undefined
      setSubida({ estado: 'error', campos, errores, mensaje })
    } finally {
      ocupado.current = false
    }
  }

  async function cambiarEstado(item: AdminMedia) {
    if (!puedeAdministrar) throw new Error('No tienes permisos para cambiar el estado del archivo.')
    setMensajeEstado(undefined)
    try {
      await alternarMultimedia(item.id)
      setMensajeEstado(`Archivo ${item.activo ? 'desactivado' : 'activado'}.`)
    } catch (error) {
      throw new Error(mensajeDeError(error, 'No se pudo cambiar el estado del archivo.'), { cause: error })
    }
  }

  return { destino, cambiarDestino, subida, subir, vistaPrevia, mensajeEstado, cambiarEstado, puedeAdministrar }
}
