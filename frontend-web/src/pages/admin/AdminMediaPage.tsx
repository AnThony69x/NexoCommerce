import AdminResourceState from '../../components/admin/AdminResourceState'
import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import AdminEmptyState from '../../components/admin/AdminEmptyState'
import AdminFeedback from '../../components/admin/AdminFeedback'
import AdminSectionHeader from '../../components/admin/AdminSectionHeader'
import AdminStatusBadge from '../../components/admin/AdminStatusBadge'
import AdminConfirmModal from '../../components/admin/AdminConfirmModal'
import { useAdminResource } from '../../contexts/AdminContext'
import type { AdminMedia } from '../../types/admin'
import CampoFormulario from '../../components/formularios/CampoFormulario'
import AlertaError from '../../components/formularios/AlertaError'
import { DESTINOS_MULTIMEDIA, useAdminMediaActions } from '../../hooks/useAdminMediaActions'
import { resolverUrlMultimedia } from '../../utils/multimedia'

export default function AdminMediaPage() {
  const recurso = useAdminResource('multimedia')
  const multimedia = recurso.data ?? []
  const { destino, cambiarDestino, subida, subir, vistaPrevia, mensajeEstado, cambiarEstado, puedeAdministrar } =
    useAdminMediaActions()
  const [confirmando, setConfirmando] = useState<AdminMedia>()
  const archivoRef = useRef<HTMLInputElement>(null)
  const destinoRef = useRef<HTMLSelectElement>(null)
  const procesando = subida.estado === 'procesando'
  const error = subida.estado === 'error' ? subida : undefined

  useEffect(() => {
    if (error?.campos.archivo) archivoRef.current?.focus()
    else if (error?.campos.destino) destinoRef.current?.focus()
  }, [error])

  function manejarSeleccion(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.currentTarget.files?.[0]
    evento.currentTarget.value = ''
    if (archivo) void subir(archivo)
  }

  return (
    <AdminResourceState recurso={recurso} nombre="Multimedia">
    <div className="space-y-6">
      <AdminSectionHeader
        titulo="Multimedia"
        descripcion="Consulta y administra los archivos multimedia de la tienda."
        accion={puedeAdministrar && (
          <div className="flex flex-wrap items-end gap-2" aria-busy={procesando}>
            <CampoFormulario id="media-destino" etiqueta="Destino del archivo" error={error?.campos.destino}>
              {(control) => (
                <select {...control} ref={destinoRef} value={destino} disabled={procesando}
                  onChange={(evento) => cambiarDestino(evento.target.value)}
                  className="min-h-10 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-700">
                  {DESTINOS_MULTIMEDIA.map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
                </select>
              )}
            </CampoFormulario>
            <button type="button" onClick={recurso.recargar} disabled={recurso.loading || procesando} className="min-h-10 rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 disabled:opacity-50">Actualizar</button>
            <CampoFormulario id="media-archivo" etiqueta="Seleccionar archivo"
              error={error?.campos.archivo} ayuda="JPG, PNG o WebP. PDF solo para comprobantes. Máximo 5 MB.">
              {(control) => (
                <input {...control} ref={archivoRef} type="file" disabled={procesando}
                  accept=".jpg,.jpeg,.png,.webp,.pdf,image/jpeg,image/png,image/webp,application/pdf"
                  className="max-w-full text-sm text-stone-700 file:mr-2 file:rounded-lg file:border-0 file:bg-stone-800 file:px-4 file:py-2 file:text-white focus-visible:ring-2 focus-visible:ring-stone-600"
                  onChange={manejarSeleccion} />
              )}
            </CampoFormulario>
          </div>
        )}
      />

      {procesando && <p role="status">Subiendo archivo…</p>}
      {error?.mensaje && <AlertaError mensaje={error.mensaje} errores={error.errores} enfocar={!error.campos.archivo && !error.campos.destino} />}
      <AdminFeedback mensaje={subida.estado === 'exito' ? { tipo: 'exito', texto: subida.mensaje } : null} />
      <AdminFeedback mensaje={mensajeEstado ? { tipo: 'exito', texto: mensajeEstado } : null} />

      {vistaPrevia && (
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <h2 className="text-base font-semibold text-stone-800">
            Previsualización
          </h2>
          <img
            loading="lazy"
            src={vistaPrevia}
            alt="Vista previa del archivo subido"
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
                const src = item.tipoMime.startsWith('image/') ? resolverUrlMultimedia(item.url) : null
                return src ? (
                  <img
                    loading="lazy"
                    src={src}
                    alt={item.nombre}
                    className="aspect-video w-full border-b border-stone-100 object-cover"
                  />
                ) : (
                  <div className="flex aspect-video w-full items-center justify-center border-b border-stone-100 bg-stone-50 text-xs text-stone-400">
                    {item.tipoMime === 'application/pdf' ? 'PDF' : 'Sin vista previa'}
                  </div>
                )
              })()}
              <div className="p-5">
              <h2 className="text-sm font-semibold text-stone-800">
                {item.nombre}
              </h2>
              <dl className="mt-3 space-y-1 text-sm text-stone-600">
                <div className="flex justify-between gap-2"><dt>ID</dt><dd>#{item.id}</dd></div>
                <div className="flex justify-between gap-2">
                  <dt>MIME</dt>
                  <dd>{item.tipoMime}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Tamaño</dt>
                  <dd>{item.tamanoKb} KB</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Dimensiones</dt>
                  <dd>
                    {item.ancho && item.alto
                      ? `${item.ancho}x${item.alto}`
                      : '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt>Destino</dt>
                  <dd>{item.destino}</dd>
                </div>
                {item.rutaArchivo && <div className="flex justify-between gap-2"><dt>Ruta</dt><dd className="max-w-40 truncate" title={item.rutaArchivo}>{item.rutaArchivo}</dd></div>}
              </dl>
              <div className="mt-3 flex items-center justify-between">
                <AdminStatusBadge estado={item.activo ? 'ACTIVO' : 'INACTIVO'} />
                <button
                  type="button"
                  onClick={() => setConfirmando(item)}
                  disabled={!puedeAdministrar || procesando}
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
        onConfirmar={async () => {
          if (!confirmando) return
          await cambiarEstado(confirmando)
          setConfirmando(undefined)
        }}
      />
    </div>
    </AdminResourceState>
  )
}
