import { useRef, useState } from 'react'
import CampoFormulario, { CLASE_CONTROL } from '../formularios/CampoFormulario'
import AlertaError from '../formularios/AlertaError'
import { aplicarErroresServidor, mensajeDeError } from '../../utils/validaciones'
import { useForm } from 'react-hook-form'
import type { AdminCategory } from '../../types/admin'

export type CategoryFormValues = {
  nombre: string
  descripcion: string
  categoria_padre_id: string
  activo: boolean
}

type CategoryFormProps = {
  inicial?: AdminCategory
  categorias: AdminCategory[]
  onGuardar: (dato: Omit<AdminCategory, 'id'>) => Promise<void>
  onCancelar: () => void
}

const claseLabel = 'block text-sm font-medium text-stone-700'

export default function CategoryForm({
  inicial,
  categorias,
  onGuardar,
  onCancelar,
}: CategoryFormProps) {
  const padresDisponibles = categorias.filter((item) => {
    const visitados = new Set<string>()
    let id: string | null = item.id
    while (id !== null) {
      if (id === inicial?.id || visitados.has(id)) return false
      visitados.add(id)
      id = categorias.find((categoria) => categoria.id === id)?.categoria_padre_id ?? null
    }
    return true
  })
  const enviando = useRef(false)
  const [aviso, setAviso] = useState<{ mensaje: string; errores: string[]; enfocar: boolean }>()
  const {
    register,
    setError,
    setFocus,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    defaultValues: {
      nombre: inicial?.nombre ?? '',
      descripcion: inicial?.descripcion ?? '',
      categoria_padre_id: inicial?.categoria_padre_id ?? '',
      activo: inicial?.activo ?? true,
    },
  })

  async function guardar(valores: CategoryFormValues) {
    setAviso(undefined)
    try {
      await onGuardar({
        nombre: valores.nombre.trim(),
        descripcion: valores.descripcion.trim(),
        categoria_padre_id: valores.categoria_padre_id || null,
        activo: inicial?.activo ?? valores.activo,
      })
    } catch (error) {
      const campos = new Set<keyof CategoryFormValues>()
      const errores = aplicarErroresServidor<keyof CategoryFormValues>((campo, detalle) => {
        campos.add(campo)
        setError(campo, detalle)
      }, error, {
        nombre: 'nombre',
        descripcion: 'descripcion',
        categoria_padre_id: 'categoria_padre_id',
        ...(!inicial ? { activo: 'activo' as const } : {}),
      })
      const primero = (['nombre', 'categoria_padre_id', 'descripcion', 'activo'] as const)
        .find((campo) => campos.has(campo))
      if (primero) requestAnimationFrame(() => setFocus(primero))
      if (!primero || errores.length) {
        setAviso({ mensaje: mensajeDeError(error, 'No se pudo guardar la categoría.'), errores, enfocar: !primero })
      }
    }
  }

  return (
    <form
      noValidate
      aria-busy={isSubmitting}
      onSubmit={(evento) => {
        evento.preventDefault()
        if (enviando.current) return
        enviando.current = true
        void handleSubmit(guardar, () => setAviso(undefined))(evento).finally(() => {
          enviando.current = false
        })
      }}
      className="space-y-4 rounded-2xl border border-stone-200 bg-white p-5"
    >
      {aviso && <AlertaError {...aviso} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoFormulario id="cat-nombre" etiqueta="Nombre" obligatorio error={errors.nombre?.message}>
          {(control) => <input {...control} className={CLASE_CONTROL} {...register('nombre', {
            validate: (valor) => {
              const nombre = valor.trim()
              if (!nombre) return 'El nombre es obligatorio.'
              return [...nombre].length <= 100 || 'El nombre admite hasta 100 caracteres.'
            },
          })} />}
        </CampoFormulario>
        <CampoFormulario id="cat-padre" etiqueta="Categoría padre" error={errors.categoria_padre_id?.message}>
          {(control) => <select {...control} className={CLASE_CONTROL} {...register('categoria_padre_id', {
            validate: (valor) => !valor || padresDisponibles.some((item) => item.id === valor)
              || 'Selecciona una categoría padre disponible.',
          })}>
            <option value="">Sin padre (principal)</option>
            {padresDisponibles.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}
          </select>}
        </CampoFormulario>
      </div>
      <CampoFormulario id="cat-descripcion" etiqueta="Descripción" error={errors.descripcion?.message}>
        {(control) => <textarea {...control} rows={2} className={CLASE_CONTROL} {...register('descripcion')} />}
      </CampoFormulario>

      <div className="flex items-center gap-2">
        {inicial ? (
          <span className={claseLabel}>Estado: {inicial.activo ? 'Activo' : 'Inactivo'}</span>
        ) : (
          <>
            <input id="cat-activo" type="checkbox" {...register('activo')} />
            <label htmlFor="cat-activo" className={claseLabel}>
            Activa
            </label>
          </>
        )}
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancelar}
          disabled={isSubmitting}
          className="inline-flex min-h-10 items-center rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 hover:border-stone-500"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-10 items-center rounded-lg bg-stone-800 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700"
        >
          {isSubmitting ? 'Guardando…' : 'Guardar categoría'}
        </button>
      </div>
    </form>
  )
}
