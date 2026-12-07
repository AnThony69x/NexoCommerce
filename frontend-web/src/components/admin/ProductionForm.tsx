import { useState } from 'react'
import CampoFormulario, { CLASE_CONTROL } from '../formularios/CampoFormulario'
import AlertaError from '../formularios/AlertaError'
import { aplicarErroresServidor, mensajeDeError } from '../../utils/validaciones'
import { useForm } from 'react-hook-form'
import type {
  AdminCategory,
  AdminProductionConfig,
} from '../../types/admin'

export type ProductionFormValues = {
  fecha: string
  categoriaId: string
  capacidad_maxima: string
  activo: boolean
}

type ProductionFormProps = {
  inicial?: AdminProductionConfig
  categorias: AdminCategory[]
  onGuardar: (dato: Omit<AdminProductionConfig, 'id'>) => Promise<void>
  onCancelar: () => void
}

export default function ProductionForm({
  inicial,
  categorias,
  onGuardar,
  onCancelar,
}: ProductionFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ProductionFormValues>({
    defaultValues: {
      fecha: inicial?.fecha ?? new Date().toISOString().slice(0, 10),
      categoriaId: inicial?.categoriaId ?? '',
      capacidad_maxima: String(inicial?.capacidad_maxima ?? 10),
      activo: inicial?.activo ?? true,
    },
  })

  const [aviso, setAviso] = useState<{ mensaje: string; errores: string[]; enfocar: boolean }>()

  async function guardar(valores: ProductionFormValues) {
    setAviso(undefined)
    const categoria = categorias.find((item) => item.id === valores.categoriaId)
    try {
      await onGuardar({
        fecha: valores.fecha,
        categoriaId: valores.categoriaId,
        categoriaNombre: categoria?.nombre ?? 'Todas',
        capacidad_maxima: Number(valores.capacidad_maxima),
        capacidad_ocupada: inicial?.capacidad_ocupada ?? 0,
        activo: inicial?.activo ?? valores.activo,
      })
    } catch (error) {
      const campos = new Set<keyof ProductionFormValues>()
      const errores = aplicarErroresServidor<keyof ProductionFormValues>((campo, detalle) => {
        campos.add(campo)
        setError(campo, detalle)
      }, error, {
        fecha: 'fecha', categoria_id: 'categoriaId', capacidad_maxima: 'capacidad_maxima',
        ...(!inicial ? { activo: 'activo' as const } : {}),
      })
      const primero = (['fecha', 'categoriaId', 'capacidad_maxima', 'activo'] as const)
        .find((campo) => campos.has(campo))
      if (primero) requestAnimationFrame(() => setFocus(primero))
      if (!primero || errores.length) {
        setAviso({ mensaje: mensajeDeError(error, 'No se pudo guardar la configuración.'), errores, enfocar: !primero })
      }
    }
  }

  return (
    <form
      noValidate
      aria-busy={isSubmitting}
      onSubmit={(evento) => { void handleSubmit(guardar, () => setAviso(undefined))(evento) }}
      className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5"
    >
      {aviso && <AlertaError {...aviso} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoFormulario id="cap-fecha" etiqueta="Fecha" obligatorio error={errors.fecha?.message}>
          {(control) => <input {...control} type="date" className={CLASE_CONTROL}
            {...register('fecha', { validate: (valor) => /^\d{4}-\d{2}-\d{2}$/.test(valor) || 'Ingresa una fecha válida.' })} />}
        </CampoFormulario>
        <CampoFormulario id="cap-categoria" etiqueta="Categoría" error={errors.categoriaId?.message}>
          {(control) => <select {...control} className={CLASE_CONTROL} {...register('categoriaId', {
            validate: (valor) => !valor || categorias.some((item) => item.id === valor) || 'Selecciona una categoría disponible.',
          })}>
            <option value="">Todas las categorías</option>
            {categorias.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}
          </select>}
        </CampoFormulario>
        <CampoFormulario id="cap-max" etiqueta="Capacidad máxima" obligatorio error={errors.capacidad_maxima?.message}
          ayuda="La capacidad ocupada se calcula desde los pedidos.">
          {(control) => <input {...control} inputMode="numeric" className={CLASE_CONTROL}
            {...register('capacidad_maxima', {
              validate: (valor) => {
                const total = Number(valor)
                if (!/^\d+$/.test(valor) || total < 1 || total > 2147483647) return 'Ingresa un entero entre 1 y 2147483647.'
                return total >= (inicial?.capacidad_ocupada ?? 0) || 'La capacidad máxima no puede ser menor que la ocupada.'
              },
            })} />}
        </CampoFormulario>
        {inicial ? <p>Estado: {inicial.activo ? 'Activo' : 'Inactivo'}</p> : (
          <CampoFormulario id="cap-activo" etiqueta="Activo" error={errors.activo?.message}>
            {(control) => <input {...control} type="checkbox" className="size-5" {...register('activo')} />}
          </CampoFormulario>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancelar}
          className="inline-flex min-h-10 items-center rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:border-stone-500"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-10 items-center rounded-lg bg-stone-800 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700"
        >
          {isSubmitting ? 'Guardando…' : 'Guardar configuración'}
        </button>
      </div>
    </form>
  )
}
