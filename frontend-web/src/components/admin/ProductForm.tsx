import { useRef, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import CampoFormulario, { CLASE_CONTROL } from '../formularios/CampoFormulario'
import AlertaError from '../formularios/AlertaError'
import { aplicarErroresServidor, mensajeDeError } from '../../utils/validaciones'
import type { AdminCategory, AdminProduct, ProductoTipo } from '../../types/admin'
import SelectorImagenesProducto from './SelectorImagenesProducto'
import { useAdminResource } from '../../contexts/AdminContext'

export type ProductFormValues = {
  nombre: string
  descripcion: string
  categoriaId: string
  tipo: ProductoTipo
  precio_base: string
  activo: boolean
  tamano: string
  porciones: string
  sabor: string
  stock: string
  tipo_material: string
}

type ProductFormProps = {
  inicial?: AdminProduct
  categorias: AdminCategory[]
  onGuardar: (dato: Omit<AdminProduct, 'id'>) => Promise<void>
  onCancelar: () => void
}

function textoRequerido(valor: string, maximo: number) {
  const texto = valor.trim()
  if (!texto) return 'Completa este campo.'
  return [...texto].length <= maximo || `Usa hasta ${maximo} caracteres.`
}

function entero(valor: string, minimo: number) {
  return (/^\d+$/.test(valor) && Number(valor) >= minimo && Number(valor) <= 2147483647)
    || `Ingresa un entero entre ${minimo} y 2147483647.`
}

export default function ProductForm({
  inicial,
  categorias,
  onGuardar,
  onCancelar,
}: ProductFormProps) {
  const {
    register,
    handleSubmit,
    control,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<ProductFormValues>({
    defaultValues: {
      nombre: inicial?.nombre ?? '',
      descripcion: inicial?.descripcion ?? '',
      categoriaId: inicial?.categoriaId ?? categorias[0]?.id ?? '',
      tipo: inicial?.tipo ?? 'TORTA',
      precio_base: inicial?.precio_base === undefined ? '' : String(inicial.precio_base),
      activo: inicial?.activo ?? true,
      tamano: inicial?.tamano ?? '',
      porciones: inicial?.porciones === undefined ? '' : String(inicial.porciones),
      sabor: inicial?.sabor ?? '',
      stock: inicial?.stock === undefined ? '' : String(inicial.stock),
      tipo_material: inicial?.tipo_material ?? '',
    },
  })
  const [imagenes, setImagenes] = useState<string[]>(inicial?.imagenes ?? [])
  const multimedia = useAdminResource('multimedia').data ?? []

  const tipoSeleccionado = useWatch({ control, name: 'tipo' })

  const enviando = useRef(false)
  const [aviso, setAviso] = useState<{ mensaje: string; errores: string[]; enfocar: boolean }>()

  async function guardar(valores: ProductFormValues) {
    setAviso(undefined)
    try {
      const categoria = categorias.find((item) => item.id === valores.categoriaId)
      await onGuardar({
        nombre: valores.nombre.trim(),
        descripcion: valores.descripcion.trim(),
        categoriaId: valores.categoriaId,
        categoriaNombre: categoria?.nombre ?? 'Sin categoría',
        tipo: valores.tipo,
        precio_base: Number(valores.precio_base),
        activo: inicial?.activo ?? valores.activo,
        imagenes,
        imagenIds: imagenes.map((url) => {
          const indiceInicial = inicial?.imagenes.indexOf(url) ?? -1
          if (indiceInicial >= 0 && inicial?.imagenIds?.[indiceInicial]) {
            return inicial.imagenIds[indiceInicial]
          }
          const subida = multimedia.find((item) => item.url === url)
          return subida ? Number(subida.id) : Number.NaN
        }).filter(Number.isFinite),
        tamano: valores.tipo === 'TORTA' ? valores.tamano.trim() : undefined,
        porciones:
          valores.tipo === 'TORTA' ? Number(valores.porciones) : undefined,
        sabor: valores.tipo === 'TORTA' ? valores.sabor.trim() : undefined,
        stock: valores.tipo === 'DETALLE' ? Number(valores.stock) : undefined,
        tipo_material:
          valores.tipo === 'SUBLIMACION'
            ? valores.tipo_material.trim()
            : undefined,
      })
    } catch (error) {
      const campos = new Set<keyof ProductFormValues>()
      const errores = aplicarErroresServidor<keyof ProductFormValues>((campo, detalle) => {
        campos.add(campo)
        setError(campo, detalle)
      }, error, {
        nombre: 'nombre', categoria_id: 'categoriaId', descripcion: 'descripcion', precio_base: 'precio_base',
        ...(inicial ? {} : { activo: 'activo' as const, tipo: 'tipo' as const }),
        ...(tipoSeleccionado === 'TORTA' ? {
          'torta.tamano': 'tamano' as const, 'torta.porciones': 'porciones' as const, 'torta.sabor': 'sabor' as const,
        } : {}),
        ...(tipoSeleccionado === 'DETALLE' ? { 'detalle.stock': 'stock' as const } : {}),
        ...(tipoSeleccionado === 'SUBLIMACION' ? { 'sublimacion.tipo_material': 'tipo_material' as const } : {}),
      })
      const primero = (['nombre', 'categoriaId', 'descripcion', 'tipo', 'precio_base', 'activo',
        'tamano', 'porciones', 'sabor', 'stock', 'tipo_material'] as const).find((campo) => campos.has(campo))
      if (primero) requestAnimationFrame(() => setFocus(primero))
      if (!primero || errores.length) {
        setAviso({ mensaje: mensajeDeError(error, 'No se pudo guardar el producto.'), errores, enfocar: !primero })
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
        <CampoFormulario id="prod-nombre" etiqueta="Nombre" obligatorio error={errors.nombre?.message}>
          {(control) => <input {...control} className={CLASE_CONTROL}
            {...register('nombre', { validate: (valor) => textoRequerido(valor, 150) })} />}
        </CampoFormulario>
        <CampoFormulario id="prod-categoria" etiqueta="Categoría" obligatorio error={errors.categoriaId?.message}>
          {(control) => <select {...control} className={CLASE_CONTROL} {...register('categoriaId', {
            validate: (valor) => categorias.some((item) => item.id === valor) || 'Selecciona una categoría disponible.',
          })}>
            <option value="">Selecciona una categoría</option>
            {categorias.map((item) => <option key={item.id} value={item.id}>{item.nombre}</option>)}
          </select>}
        </CampoFormulario>
      </div>
      <CampoFormulario id="prod-descripcion" etiqueta="Descripción" error={errors.descripcion?.message}>
        {(control) => <textarea {...control} rows={3} className={CLASE_CONTROL} {...register('descripcion')} />}
      </CampoFormulario>
      <div className="grid gap-4 sm:grid-cols-3">
        {inicial ? (
          <div><input type="hidden" {...register('tipo')} /><p>Tipo: {inicial.tipo}</p></div>
        ) : (
          <CampoFormulario id="prod-tipo" etiqueta="Tipo" obligatorio error={errors.tipo?.message}>
            {(control) => <select {...control} className={CLASE_CONTROL} {...register('tipo', {
              validate: (valor) => ['TORTA', 'DETALLE', 'SUBLIMACION'].includes(valor) || 'Selecciona un tipo válido.',
            })}>
              <option value="TORTA">Torta</option>
              <option value="DETALLE">Detalle</option>
              <option value="SUBLIMACION">Sublimación</option>
            </select>}
          </CampoFormulario>
        )}
        <CampoFormulario id="prod-precio" etiqueta="Precio base" obligatorio error={errors.precio_base?.message}
          ayuda="Usa hasta dos decimales, separados por un punto.">
          {(control) => <input {...control} inputMode="decimal" className={CLASE_CONTROL} {...register('precio_base', {
            validate: (valor) => (/^\d+(?:\.\d{1,2})?$/.test(valor) && Number(valor) <= 99999999.99)
              || 'Ingresa un precio entre 0 y 99999999.99 con hasta dos decimales.',
          })} />}
        </CampoFormulario>
        {inicial ? <p>Estado: {inicial.activo ? 'Activo' : 'Inactivo'}</p> : (
          <CampoFormulario id="prod-activo" etiqueta="Activo" error={errors.activo?.message}>
            {(control) => <input {...control} type="checkbox" className="size-5" {...register('activo')} />}
          </CampoFormulario>
        )}
      </div>
      {tipoSeleccionado === 'TORTA' && (
        <div className="grid gap-4 sm:grid-cols-3">
          <CampoFormulario id="prod-tamano" etiqueta="Tamaño" obligatorio error={errors.tamano?.message}>
            {(control) => <input {...control} className={CLASE_CONTROL}
              {...register('tamano', { validate: (valor) => textoRequerido(valor, 50) })} />}
          </CampoFormulario>
          <CampoFormulario id="prod-porciones" etiqueta="Porciones" obligatorio error={errors.porciones?.message}>
            {(control) => <input {...control} inputMode="numeric" className={CLASE_CONTROL}
              {...register('porciones', { validate: (valor) => entero(valor, 1) })} />}
          </CampoFormulario>
          <CampoFormulario id="prod-sabor" etiqueta="Sabor" obligatorio error={errors.sabor?.message}>
            {(control) => <input {...control} className={CLASE_CONTROL}
              {...register('sabor', { validate: (valor) => textoRequerido(valor, 100) })} />}
          </CampoFormulario>
        </div>
      )}
      {tipoSeleccionado === 'DETALLE' && (
        <CampoFormulario id="prod-stock" etiqueta="Stock" obligatorio error={errors.stock?.message}>
          {(control) => <input {...control} inputMode="numeric" className={CLASE_CONTROL}
            {...register('stock', { validate: (valor) => entero(valor, 0) })} />}
        </CampoFormulario>
      )}
      {tipoSeleccionado === 'SUBLIMACION' && (
        <CampoFormulario id="prod-material" etiqueta="Tipo de material" obligatorio error={errors.tipo_material?.message}>
          {(control) => <input {...control} className={CLASE_CONTROL}
            {...register('tipo_material', { validate: (valor) => textoRequerido(valor, 100) })} />}
        </CampoFormulario>
      )}

      <SelectorImagenesProducto seleccionadas={imagenes} onCambiar={setImagenes} />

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
          {isSubmitting ? 'Guardando…' : 'Guardar producto'}
        </button>
      </div>
    </form>
  )
}
