import { useEffect, useRef } from 'react'
import AdminDialog from './AdminDialog'
import CampoFormulario, { CLASE_CONTROL } from '../formularios/CampoFormulario'
import AlertaError from '../formularios/AlertaError'
import type { useAdminPaymentReview } from '../../hooks/useAdminPaymentReview'

export default function PaymentReviewDialog({ revision }: { revision: ReturnType<typeof useAdminPaymentReview> }) {
  const { confirmando, ocupado, comentario, errorComentario, error, cerrar, confirmar, setComentario } = revision
  const campo = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (errorComentario && !ocupado) campo.current?.focus()
  }, [errorComentario, ocupado])

  if (!confirmando) return null
  const accion = confirmando.estado === 'APROBADO' ? 'Aprobar' : 'Rechazar'

  return (
    <AdminDialog titulo={`${accion} pago`} onCerrar={cerrar} ocupado={ocupado}>
      <p className="text-sm text-stone-600">¿Confirmas cambiar el pago de {confirmando.pago.pedidoNumero} a {confirmando.estado}?</p>
      {confirmando.pago.metodo === 'TRANSFERENCIA' && (
        <CampoFormulario id="comentario-revision" etiqueta="Comentario de revisión (opcional)"
          className="mt-3" error={errorComentario}>
          {(control) => <textarea {...control} ref={campo} className={CLASE_CONTROL} rows={3}
            value={comentario} readOnly={ocupado} onChange={(evento) => setComentario(evento.target.value)} />}
        </CampoFormulario>
      )}
      {error && <AlertaError mensaje={error} enfocar={!errorComentario} className="mt-3" />}
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" disabled={ocupado} onClick={cerrar} className="rounded-lg border px-4 py-2">Cancelar</button>
        <button type="button" disabled={ocupado} onClick={() => void confirmar()} className="rounded-lg bg-stone-800 px-4 py-2 text-white disabled:opacity-50">
          {ocupado ? 'Guardando…' : accion}
        </button>
      </div>
    </AdminDialog>
  )
}
