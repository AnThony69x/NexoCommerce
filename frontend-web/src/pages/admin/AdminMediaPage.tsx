import AdminResourceState from '../../components/admin/AdminResourceState'
import { useState } from 'react'
import type { ChangeEvent } from 'react'
import AdminEmptyState from '../../components/admin/AdminEmptyState'
import AdminFeedback from '../../components/admin/AdminFeedback'
import AdminSectionHeader from '../../components/admin/AdminSectionHeader'
import AdminStatusBadge from '../../components/admin/AdminStatusBadge'
import AdminConfirmModal from '../../components/admin/AdminConfirmModal'
import { useAdmin, useAdminResource } from '../../contexts/AdminContext'
import type { AdminFeedbackMessage, AdminMedia } from '../../types/admin'
import { FileTextIcon } from '../../components/icons/file-text'
import { GalleryThumbnailsIcon } from '../../components/icons/gallery-thumbnails'
import IconoAnimado from '../../components/ui-tienda/IconoAnimado'
import { resolverUrlMultimedia } from '../../utils/multimedia'

export default function AdminMediaPage() {
  const recurso = useAdminResource('multimedia')
  const multimedia = recurso.data ?? []
  const { subirMultimedia, alternarMultimedia } = useAdmin()
  const [mensaje, setMensaje] = useState<AdminFeedbackMessage | null>(null)
  const [vistaPrevia, setVistaPrevia] = useState<string | null>(null)
  const [destino, setDestino] = useState('productos')
  const [confirmando, setConfirmando] = useState<AdminMedia | undefined>()

  async function confirmarCambioEstado() {
    if (!confirmando) return
    const proximoEstado = !confirmando.activo
    try {
      await alternarMultimedia(confirmando.id)
      setMensaje({
        tipo: 'exito',
        texto: `Archivo ${proximoEstado ? 'activado' : 'desactivado'}.`,
      })
      setConfirmando(undefined)
    } catch (error) {
      throw error instanceof Error ? error : new Error('No se pudo cambiar el estado del archivo.')
    }
  }

  async function manejarSeleccion(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0]
    setVistaPrevia(null)
    if (!archivo) return

    try {
      const destinoSubida = archivo.type === 'application/pdf' ? 'comprobantes' : destino
      const subido = await subirMultimedia(archivo, destinoSubida)
      if (archivo.type.startsWith('image/')) setVistaPrevia(subido.url)
      setMensaje({ tipo: 'exito', texto: `Archivo "${archivo.name}" subido.` })
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error instanceof Error ? error.message : 'No se pudo subir el archivo.' })
    } finally {
      evento.target.value = ''
    }
  }

  return (
    <AdminResourceState recurso={recurso} nombre="Multimedia">
    <div className="space-y-6">
      <AdminSectionHeader
        titulo="Multimedia"
        descripcion="Consulta y administra los archivos multimedia de la tienda."
        accion={
          <div className="flex flex-wrap items-center gap-2">
            <select value={destino} onChange={(event) => setDestino(event.target.value)} aria-label="Destino del archivo" className="min-h-10 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-700">
              <option value="productos">Productos</option>
              <option value="publicaciones">Publicaciones</option>
              <option value="categorias">Categorías</option>
              <option value="tienda">Tienda</option>
              <option value="disenos">Diseños</option>
              <option value="comprobantes">Comprobantes</option>
            </select>
            <button type="button" onClick={recurso.recargar} disabled={recurso.loading} className="min-h-10 rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 disabled:opacity-50">Actualizar</button>
            <label className="inline-flex min-h-10 cursor-pointer items-center rounded-lg bg-stone-800 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700">
              Seleccionar archivo
              <input type="file" accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={manejarSeleccion} />
            </label>
          </div>
        }
      />

      <AdminFeedback mensaje={mensaje} />

      {vistaPrevia && (
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <h2 className="text-base font-semibold text-stone-800">
            Previsualización
          </h2>
          <img
            loading="lazy"
            src={vistaPrevia}
            alt="Vista previa local del archivo seleccionado"
            className="mt-3 max-h-64 rounded-xl border border-stone-200 object-contain"
          />
        </div>
      )}

      {multimedia.length === 0 && recurso.loading ? (
        <p role="status" className="rounded-xl border border-stone-200 bg-white p-4 text-sm text-stone-600">Cargando biblioteca multimedia…</p>
      ) : multimedia.length === 0 ? (
        <AdminEmptyState
          titulo="Sin archivos"
          descripcion="No hay archivos para mostrar con el estado actual."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {multimedia.map((item) => (
            <article
              key={item.id}
              className="overflow-hidden rounded-2xl border border-stone-200 bg-white"
            >
              {(() => {
                const src = resolverUrlMultimedia(item.url)
                return src ? (
                  <img
                    loading="lazy"
                    src={src}
                    alt={item.nombre}
                    className="aspect-video w-full border-b border-stone-100 object-cover"
                  />
                ) : (
                  <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 border-b border-stone-100 bg-violet-50 text-violet-700">
                    <span aria-hidden="true"><IconoAnimado Icono={item.tipoMime === 'application/pdf' ? FileTextIcon : GalleryThumbnailsIcon} size={36} continuo={false} /></span>
                    <span className="text-xs font-medium">{item.tipoMime === 'application/pdf' ? 'Documento PDF' : 'Sin vista previa'}</span>
                  </div>
                )
              })()}
              <div className="p-5">
              <h2 className="text-sm font-semibold text-stone-800" title={item.tipoMime}>
                {item.nombre}
              </h2>
              <p className="mt-2 text-sm text-stone-600">
                #{item.id} · {item.tamanoKb} KB{item.ancho && item.alto ? ` · ${item.ancho}×${item.alto}` : ''}
              </p>
              <p className="mt-2">
                <span className="inline-flex items-center rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-800" title={item.rutaArchivo ?? undefined}>
                  {item.destino}
                </span>
              </p>
              <div className="mt-3 flex items-center justify-between">
                <AdminStatusBadge estado={item.activo ? 'ACTIVO' : 'INACTIVO'} />
                <button
                  type="button"
                  onClick={() => setConfirmando(item)}
                  className="text-sm font-medium text-stone-800 hover:underline"
                >
                  {item.activo ? 'Desactivar' : 'Activar'}
                </button>
              </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <AdminConfirmModal
        abierto={confirmando !== undefined}
        titulo={`${confirmando?.activo ? 'Desactivar' : 'Activar'} archivo`}
        descripcion={`¿Confirmas cambiar el estado de "${confirmando?.nombre}"?`}
        textoConfirmar={confirmando?.activo ? 'Desactivar' : 'Activar'}
        onCancelar={() => setConfirmando(undefined)}
        onConfirmar={confirmarCambioEstado}
      />
    </div>
    </AdminResourceState>
  )
}
