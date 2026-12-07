import type { PaymentMethod } from '../../types/checkout'
import CampoFormulario, { CLASE_CONTROL } from '../formularios/CampoFormulario'
import { ARCHIVO_MAX_BYTES, REFERENCIA_MAX } from '../../utils/validaciones'

export type { PaymentMethod }

type PaymentMethodSelectorProps = {
  paymentMethod: PaymentMethod
  onPaymentMethodChange: (paymentMethod: PaymentMethod) => void
  referenciaPasarela: string
  onReferenciaChange: (referencia: string) => void
  comprobante: File | null
  onComprobanteChange: (comprobante: File | null) => void
  /** Error general (lo usa también el detalle del pedido, de la zona de cuenta). */
  error?: string | undefined
  errorReferencia?: string | undefined
  errorComprobante?: string | undefined
}

export default function PaymentMethodSelector({
  paymentMethod,
  onPaymentMethodChange,
  referenciaPasarela,
  onReferenciaChange,
  comprobante,
  onComprobanteChange,
  error,
  errorReferencia,
  errorComprobante,
}: PaymentMethodSelectorProps) {

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="font-display text-xl font-semibold text-brown">Método de pago</h2>

      <fieldset className="mt-5 space-y-3 text-sm text-stone-600">
        <legend className="sr-only">Selecciona un método de pago</legend>
        <label className="flex items-center gap-3 rounded-lg border border-stone-200 p-3">
          <input
            type="radio"
            name="paymentMethod"
            value="PASARELA"
            checked={paymentMethod === 'PASARELA'}
            onChange={() => onPaymentMethodChange('PASARELA')}
          />
          <span>Referencia de pago para revisión manual</span>
        </label>
        <label className="flex items-center gap-3 rounded-lg border border-stone-200 p-3">
          <input
            type="radio"
            name="paymentMethod"
            value="TRANSFERENCIA"
            checked={paymentMethod === 'TRANSFERENCIA'}
            onChange={() => onPaymentMethodChange('TRANSFERENCIA')}
          />
          <span>Transferencia</span>
        </label>
      </fieldset>

      {paymentMethod === 'TRANSFERENCIA' ? (
        <div className="mt-5 rounded-lg border border-dashed border-stone-300 p-4">
          <CampoFormulario
            id="checkout-comprobante"
            etiqueta="Comprobante de transferencia"
            obligatorio
            ayuda={`JPG, PNG, WebP o PDF; máximo ${ARCHIVO_MAX_BYTES / 1024 / 1024} MB.`}
            error={errorComprobante}
          >
            {(control) => (
              <input
                {...control}
                type="file"
                accept="image/jpeg,image/png,image/webp,.pdf"
                onChange={(event) => onComprobanteChange(event.target.files?.[0] ?? null)}
                className="block w-full text-base text-stone-600 file:mr-4 file:rounded-lg file:border-0 file:bg-stone-100 file:px-4 file:py-2 file:text-sm file:font-medium file:text-stone-700"
              />
            )}
          </CampoFormulario>
          {comprobante && <p className="mt-2 text-sm text-brown-soft">{comprobante.name}</p>}
        </div>
      ) : (
        <CampoFormulario
          id="checkout-referencia"
          etiqueta="Referencia de pago"
          obligatorio
          ayuda="El pago quedará pendiente de revisión manual."
          error={errorReferencia}
          className="mt-5"
        >
          {(control) => (
            <input
              {...control}
              value={referenciaPasarela}
              onChange={(event) => onReferenciaChange(event.target.value)}
              maxLength={REFERENCIA_MAX}
              className={CLASE_CONTROL}
            />
          )}
        </CampoFormulario>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-rose-700">
          {error}
        </p>
      )}
    </section>
  )
}
