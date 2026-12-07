import { useState, type ChangeEvent } from 'react'
import AlertaError from '../formularios/AlertaError'
import { mensajeDeError, validarComentario, validarImagenDiseno, COMENTARIO_MAX } from '../../utils/validaciones'
import type { CartItemConfiguration } from '../../contexts/CartContext'
import type { ProductDetalle } from '../../types/product'
import { crearDisenoPersonalizado } from '../../services/personalizationService'
import { formatPrice } from '../../utils/formatPrice'
import CampoFormulario, { CLASE_CONTROL } from '../formularios/CampoFormulario'

type ProductCustomizationProps = {
  product: ProductDetalle
  value: CartItemConfiguration
  autenticado: boolean
  onChange: (value: CartItemConfiguration) => void
}


export default function ProductCustomization({
  product,
  value,
  autenticado,
  onChange,
}: ProductCustomizationProps) {
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const errorComentario = validarComentario(value.comentario ?? '')

  function seleccionarDiseno(id: number | undefined) {
    onChange({
      ...value,
      diseno_torta_id: product.tipo === 'TORTA' ? id : undefined,
      plantilla_diseno_id: product.tipo === 'SUBLIMACION' ? id : undefined,
      diseno_personalizado_id: undefined,
    })
  }

  async function subirDiseno(event: ChangeEvent<HTMLInputElement>) {
    const archivo = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    setError(null)
    if (!archivo) return
    const falloArchivo = validarImagenDiseno(archivo)
    if (falloArchivo !== true) {
      setError(falloArchivo)
      return
    }
    if (!autenticado) {
      setError('Inicia sesión como cliente para guardar tu diseño personalizado.')
      return
    }

    setSubiendo(true)
    try {
      const id = await crearDisenoPersonalizado(product.id, archivo, value.comentario ?? '')
      onChange({
        ...value,
        plantilla_diseno_id: undefined,
        diseno_personalizado_id: id,
      })
    } catch (fallo) {
      setError(mensajeDeError(fallo, 'No se pudo guardar el diseño.'))
    } finally {
      setSubiendo(false)
    }
  }

  const disenosTorta = product.torta?.disenos.filter((diseno) => diseno.activo) ?? []
  const plantillas = product.sublimacion?.plantillas.filter((plantilla) => plantilla.activo) ?? []
  const costoExtra = product.tipo === 'TORTA'
    ? disenosTorta.find((diseno) => diseno.id === value.diseno_torta_id)?.costo_adicional ?? 0
    : plantillas.find((plantilla) => plantilla.id === value.plantilla_diseno_id)?.costo_adicional ?? 0

  return (
    <section className="rounded-2xl border border-rose-brand/20 bg-cream-rose p-5 sm:p-6">
      <h2 className="font-display text-xl font-semibold text-brown sm:text-2xl">
        Personaliza tu producto
      </h2>
      <p className="mt-3 text-base leading-7 text-brown-soft">
        Las opciones disponibles corresponden a las configuraciones registradas para este producto.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        {product.torta && (
          <>
            <p className="text-sm text-brown-soft">Sabor: <span className="font-medium text-brown">{product.torta.sabor}</span></p>
            <p className="text-sm text-brown-soft">Tamaño: <span className="font-medium text-brown">{product.torta.tamano}</span> · {product.torta.porciones} porciones</p>
            <label className="flex flex-col gap-2 text-sm text-brown-soft sm:col-span-2">
              <span>Diseño de torta</span>
              <select
                value={value.diseno_torta_id ?? ''}
                onChange={(event) => seleccionarDiseno(event.target.value ? Number(event.target.value) : undefined)}
                className={CLASE_CONTROL}
              >
                <option value="">Sin diseño adicional</option>
                {disenosTorta.map((diseno) => (
                  <option key={diseno.id} value={diseno.id}>
                    {diseno.nombre}{diseno.costo_adicional > 0 ? ` (+${formatPrice(diseno.costo_adicional)})` : ''}
                  </option>
                ))}
              </select>
              {disenosTorta.length === 0 && <span className="text-sm text-brown-soft">No hay diseños adicionales activos para esta torta.</span>}
            </label>
          </>
        )}

        {product.sublimacion && (
          <>
            <p className="text-sm text-brown-soft sm:col-span-2">Material: <span className="font-medium text-brown">{product.sublimacion.tipo_material}</span></p>
            <label className="flex flex-col gap-2 text-sm text-brown-soft sm:col-span-2">
              <span>Plantilla</span>
              <select
                value={value.plantilla_diseno_id ?? ''}
                onChange={(event) => seleccionarDiseno(event.target.value ? Number(event.target.value) : undefined)}
                className={CLASE_CONTROL}
              >
                <option value="">Sin plantilla</option>
                {plantillas.map((plantilla) => (
                  <option key={plantilla.id} value={plantilla.id}>
                    {plantilla.nombre}{plantilla.costo_adicional > 0 ? ` (+${formatPrice(plantilla.costo_adicional)})` : ''}
                  </option>
                ))}
              </select>
            </label>
            {(
              <label className="flex flex-col gap-2 text-sm text-brown-soft sm:col-span-2">
                <span>O sube tu propio diseño (JPG, PNG o WebP; máximo 5 MB)</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={subiendo || !autenticado}
                  onChange={subirDiseno}
                  className="block w-full text-sm text-brown-soft file:mr-3 file:min-h-10 file:rounded-lg file:border-0 file:bg-stone-100 file:px-4 file:font-medium file:text-brown hover:file:bg-stone-200 disabled:opacity-60"
                />
                {value.diseno_personalizado_id && <span className="text-sm text-emerald-700">Diseño personalizado guardado y listo para agregar al carrito.</span>}
                {!autenticado && <span className="text-sm text-brown-soft">Inicia sesión como cliente para usar esta opción.</span>}
              </label>
            )}
          </>
        )}

        <CampoFormulario
          id="personalizacion-comentario"
          etiqueta="Indicaciones adicionales"
          ayuda={`Hasta ${COMENTARIO_MAX} caracteres.`}
          error={errorComentario === true ? undefined : errorComentario}
          className="sm:col-span-2"
        >
          {(control) => (
            <textarea
              {...control}
              rows={3}
              value={value.comentario ?? ''}
              onChange={(event) => onChange({ ...value, comentario: event.target.value })}
              maxLength={COMENTARIO_MAX}
              placeholder="Escribe detalles para preparar este producto."
              className={CLASE_CONTROL}
            />
          )}
        </CampoFormulario>
      </div>
      {costoExtra > 0 && <p className="mt-4 text-sm text-brown-soft">Costo adicional del diseño seleccionado: <span className="font-semibold text-brown">{formatPrice(costoExtra)}</span>. El carrito mostrará el precio calculado por el servidor.</p>}
      {subiendo && <p role="status" className="mt-3 text-sm text-brown-soft">Subiendo y registrando tu diseño…</p>}
      {error && <AlertaError titulo="No pudimos guardar tu diseño" mensaje={error} className="mt-3" />}
    </section>
  )
}
