import { useId, useState, type FormEvent } from 'react'
import { subirImagenInicio, urlImagenPublica } from '../../services/homeImagesService'
import type { AdminFeedbackMessage } from '../../types/admin'
import type { CategoryImagen } from '../../types/category'
import AdminFeedback from './AdminFeedback'

type HomeImageFormProps = {
  titulo: string
  imagenActual: string | null
  destino: 'portada' | 'categorias'
  onGuardar?: (imagen: CategoryImagen) => Promise<string | null>
}

export default function HomeImageForm({ titulo, imagenActual, destino, onGuardar }: HomeImageFormProps) {
  const inputId = useId()
  const [imagen, setImagen] = useState(imagenActual)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [subida, setSubida] = useState<CategoryImagen | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState<AdminFeedbackMessage | null>(null)

  async function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formulario = event.currentTarget
    if (guardando || !archivo?.size) return

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type) || archivo.size > 5 * 1024 * 1024) {
      setMensaje({ tipo: 'error', texto: 'Selecciona una imagen JPG, PNG o WebP de hasta 5 MB.' })
      return
    }

    setMensaje(null)
    setGuardando(true)
    try {
      const imagenSubida = subida ?? await subirImagenInicio(archivo, destino)
      setSubida(imagenSubida)
      setImagen(onGuardar
        ? await onGuardar(imagenSubida)
        : imagenSubida.url ?? urlImagenPublica(imagenSubida.ruta_archivo))
      setSubida(null)
      setArchivo(null)
      formulario.reset()
      setMensaje({ tipo: 'exito', texto: 'Foto guardada en el inicio de la tienda.' })
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error instanceof Error ? error.message : 'No se pudo guardar la foto.' })
    } finally {
      setGuardando(false)
    }
  }

  return (
    <form onSubmit={guardar} aria-labelledby={`${inputId}-titulo`} className="space-y-4 rounded-xl border border-stone-200 bg-white p-4">
      <h3 id={`${inputId}-titulo`} className="font-semibold text-stone-800">{titulo}</h3>
      {imagen && <img src={imagen} alt={`Foto actual de ${titulo}`} className="aspect-video w-full max-w-xs rounded-lg object-cover" />}
      <div className="space-y-2">
        <label htmlFor={inputId} className="block text-sm font-medium text-stone-700">Nueva foto</label>
        <input
          id={inputId}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          disabled={guardando}
          onChange={(event) => {
            setArchivo(event.currentTarget.files?.[0] ?? null)
            setSubida(null)
            setMensaje(null)
          }}
          aria-describedby={`${inputId}-ayuda`}
          className="block w-full text-sm text-stone-700 file:mr-3 file:rounded-lg file:border-0 file:bg-stone-100 file:px-3 file:py-2"
        />
        <p id={`${inputId}-ayuda`} className="text-xs text-stone-600">JPG, PNG o WebP. Máximo 5 MB.</p>
      </div>
      <button type="submit" disabled={guardando || !archivo} className="rounded-lg bg-stone-800 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
        {guardando ? 'Guardando…' : 'Guardar foto'}
      </button>
      <AdminFeedback mensaje={mensaje} />
    </form>
  )
}
