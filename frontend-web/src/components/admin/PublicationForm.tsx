import { useState } from 'react'
import CampoFormulario, { CLASE_CONTROL } from '../formularios/CampoFormulario'
import AlertaError from '../formularios/AlertaError'
import { aplicarErroresServidor, mensajeDeError } from '../../utils/validaciones'
import { useForm } from 'react-hook-form'
import type {
  AdminCategory,
  AdminProduct,
  AdminPublication,
} from '../../types/admin'

export type PublicationFormValues = {
  titulo: string
  descripcion: string
  categoriaId: string
  productoId: string
  multimediaUrl: string
  activo: boolean
}

type PublicationFormProps = {
  inicial?: AdminPublication
  categorias: AdminCategory[]
  productos: AdminProduct[]
  onGuardar: (dato: Omit<AdminPublication, 'id'>) => Promise<void>
  onCancelar: () => void
}

export default function PublicationForm({
  inicial,
  categorias,
  productos,
  onGuardar,
  onCancelar,
}: PublicationFormProps) {
  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<PublicationFormValues>({
    defaultValues: {
      titulo: inicial?.titulo ?? '',
      descripcion: inicial?.descripcion ?? '',
      categoriaId: inicial?.categoriaId ?? '',
      productoId: inicial?.productoId ?? '',
      multimediaUrl: inicial?.multimediaUrl ?? '',
      activo: inicial?.activo ?? true,
    },
  })

  const [aviso, setAviso] = useState<{ mensaje: string; errores: string[]; enfocar: boolean }>()

  async function guardar(valores: PublicationFormValues) {
    setAviso(undefined)
    const categoria = categorias.find((item) => item.id === valores.categoriaId)
    const producto = productos.find((item) => item.id === valores.productoId)
    try {
      await onGuardar({
        titulo: valores.titulo.trim(),
        descripcion: valores.descripcion.trim(),
        categoriaId: valores.categoriaId === '' ? undefined : valores.categoriaId,
        categoriaNombre: categoria?.nombre,
        productoId: valores.productoId === '' ? undefined : valores.productoId,
        productoNombre: producto?.nombre,
        multimediaUrl:
          valores.multimediaUrl.trim() === ''
            ? undefined
            : valores.multimediaUrl.trim(),
        activo: inicial?.activo ?? valores.activo,
      })
    } catch (error) {
      const campos = new Set<keyof PublicationFormValues>()
      const errores = aplicarErroresServidor<keyof PublicationFormValues>((campo, detalle) => {
        campos.add(campo)
        setError(campo, detalle)
      }, error, {
        titulo: 'titulo', descripcion: 'descripcion', categoria_id: 'categoriaId', producto_id: 'productoId',
        imagenes: 'multimediaUrl', 'imagenes.*.multimedia_id': 'multimediaUrl',
        ...(!inicial ? { activo: 'activo' as const } : {}),
      })
      const primero = (['titulo', 'descripcion', 'categoriaId', 'productoId', 'multimediaUrl', 'activo'] as const)
        .find((campo) => campos.has(campo))
      if (primero) requestAnimationFrame(() => setFocus(primero))
      if (!primero || errores.length) {
        setAviso({ mensaje: mensajeDeError(error, 'No se pudo guardar la publicación.'), errores, enfocar: !primero })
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
      <CampoFormulario id="pub-titulo" etiqueta="Título" obligatorio error={errors.titulo?.message}>
        {(control) => <input {...control} className={CLASE_CONTROL} {...register('titulo', {
          validate: (valor) => {
            const titulo = valor.trim()
            if (!titulo) return 'El título es obligatorio.'
            return [...titulo].length <= 150 || 'El título admite hasta 150 caracteres.'
          },
        })} />}
      </CampoFormulario>
      <CampoFormulario id="pub-descripcion" etiqueta="Descripción" error={errors.descripcion?.message}>
        {(control) => <textarea {...control} rows={3} className={CLASE_CONTROL} {...register('descripcion')} />}
      </CampoFormulario>
      <div className="grid gap-4 sm:grid-cols-2">
        <CampoFormulario id="pub-categoria" etiqueta="Categoría" error={errors.categoriaId?.message}>
          {(control) => <select {...control} className={CLASE_CONTROL} {...register('categoriaId', {
            validate: (valor) => !valor || categorias.some((item) => item.id === valor) || 'Selecciona una categoría disponible.',
          })}>
            <option value="">Sin categoría</option>
            {categorias.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}
          </select>}
        </CampoFormulario>
        <CampoFormulario id="pub-producto" etiqueta="Producto" error={errors.productoId?.message}>
          {(control) => <select {...control} className={CLASE_CONTROL} {...register('productoId', {
            validate: (valor) => !valor || productos.some((item) => item.id === valor) || 'Selecciona un producto disponible.',
          })}>
            <option value="">Sin producto</option>
            {productos.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}
          </select>}
        </CampoFormulario>
      </div>
      <CampoFormulario id="pub-media" etiqueta="ID de multimedia" error={errors.multimediaUrl?.message}
        ayuda="Opcional. Usa el ID que aparece en la ficha del archivo subido.">
        {(control) => <input {...control} inputMode="numeric" className={CLASE_CONTROL} {...register('multimediaUrl', {
          validate: (valor) => {
            const id = valor.trim()
            return !id || (/^\d+$/.test(id) && Number.isSafeInteger(Number(id)) && Number(id) > 0)
              || 'Ingresa un ID numérico válido.'
          },
        })} />}
      </CampoFormulario>
      {inicial ? <p>Estado: {inicial.activo ? 'Activa' : 'Inactiva'}</p> : (
        <CampoFormulario id="pub-activo" etiqueta="Activa" error={errors.activo?.message}>
          {(control) => <input {...control} type="checkbox" className="size-5" {...register('activo')} />}
        </CampoFormulario>
      )}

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
          {isSubmitting ? 'Guardando…' : 'Guardar publicación'}
        </button>
      </div>
    </form>
  )
}
