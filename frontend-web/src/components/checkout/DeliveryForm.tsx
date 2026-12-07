import { useFormContext } from 'react-hook-form'
import type { DeliveryFormData } from '../../types/checkout'
import { useAuth } from '../../hooks/useAuth'
import CampoFormulario, { CLASE_CONTROL } from '../formularios/CampoFormulario'
import { getMinimumDeliveryDate, validarFechaEntrega } from '../../utils/validation'
import { DIRECCION_MAX, validarDireccion, validarTelefono } from '../../utils/validaciones'

const SECCION = 'rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6'

export default function DeliveryForm() {
  const { user } = useAuth()
  const {
    register,
    watch,
    formState: { errors },
  } = useFormContext<DeliveryFormData>()
  const tipoEntrega = watch('tipoEntrega')

  return (
    <div className="space-y-6">
      <section className={SECCION}>
        <h2 className="font-display text-xl font-semibold text-brown">Datos de la cuenta</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="text-sm font-medium text-brown">Nombre completo</span>
            <span className="min-h-11 rounded-lg border border-stone-200 bg-stone-50 px-3 py-2.5 text-base text-brown">
              {user?.nombre_completo}
            </span>
            <span className="text-sm text-brown-soft">Tomado de tu cuenta.</span>
          </div>

          <CampoFormulario
            id="checkout-telefono"
            etiqueta="Teléfono"
            obligatorio
            ayuda="Solo números, por ejemplo 0991234567 o +593991234567."
            error={errors.telefono?.message}
            className="sm:col-span-2"
          >
            {(control) => (
              <input
                {...control}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                maxLength={20}
                placeholder="Número de contacto"
                {...register('telefono', { validate: (valor) => validarTelefono(valor) })}
                className={CLASE_CONTROL}
              />
            )}
          </CampoFormulario>
        </div>
      </section>

      <section className={SECCION}>
        <h2 className="font-display text-xl font-semibold text-brown">Información de entrega</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <CampoFormulario id="checkout-tipo-entrega" etiqueta="Tipo de entrega" className="sm:col-span-2">
            {(control) => (
              <select {...control} {...register('tipoEntrega')} className={CLASE_CONTROL}>
                <option value="RETIRO">Retiro en tienda</option>
                <option value="DOMICILIO">Entrega a domicilio</option>
              </select>
            )}
          </CampoFormulario>

          {tipoEntrega === 'DOMICILIO' && (
            <CampoFormulario
              id="checkout-direccion"
              etiqueta="Dirección"
              obligatorio
              error={errors.direccion?.message}
              className="sm:col-span-2"
            >
              {(control) => (
                <input
                  {...control}
                  type="text"
                  autoComplete="street-address"
                  maxLength={DIRECCION_MAX}
                  placeholder="Calle, número, sector y ciudad"
                  {...register('direccion', { validate: (valor) => validarDireccion(valor) })}
                  className={CLASE_CONTROL}
                />
              )}
            </CampoFormulario>
          )}
        </div>
      </section>

      <section className={SECCION}>
        <h2 className="font-display text-xl font-semibold text-brown">Fecha de entrega</h2>
        <CampoFormulario
          id="checkout-fecha"
          etiqueta="Selecciona una fecha"
          obligatorio
          ayuda="Los pedidos deben realizarse con mínimo 3 días de anticipación."
          error={errors.fechaEntrega?.message}
          className="mt-5 max-w-xs"
        >
          {(control) => (
            <input
              {...control}
              type="date"
              min={getMinimumDeliveryDate()}
              {...register('fechaEntrega', { validate: validarFechaEntrega })}
              className={CLASE_CONTROL}
            />
          )}
        </CampoFormulario>
      </section>
    </div>
  )
}
