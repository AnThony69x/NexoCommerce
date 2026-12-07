import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import type { StoreConfiguration } from '../../types/admin'
import CampoFormulario, { CLASE_CONTROL } from '../formularios/CampoFormulario'
import AlertaError from '../formularios/AlertaError'
import { aplicarErroresServidor, mensajeDeError, validarCorreo } from '../../utils/validaciones'

type Campo = keyof StoreConfiguration

const campos: {
  clave: Campo
  etiqueta: string
  maximo: number
  obligatorio?: boolean
  tipo?: 'email' | 'tel'
  ayuda?: string
}[] = [
  { clave: 'nombre_tienda', etiqueta: 'Nombre de tienda', maximo: 150, obligatorio: true },
  { clave: 'telefono', etiqueta: 'Teléfono', maximo: 20, tipo: 'tel' },
  { clave: 'correo', etiqueta: 'Correo', maximo: 150, tipo: 'email' },
  { clave: 'direccion', etiqueta: 'Dirección', maximo: 255 },
  { clave: 'logoUrl', etiqueta: 'Ruta multimedia del logo', maximo: 500, ayuda: 'Usa la ruta de un archivo existente en Multimedia.' },
  { clave: 'faviconUrl', etiqueta: 'Ruta multimedia del favicon', maximo: 500, ayuda: 'Usa la ruta de un archivo existente en Multimedia.' },
  { clave: 'color_primario', etiqueta: 'Color primario', maximo: 20, obligatorio: true },
  { clave: 'color_secundario', etiqueta: 'Color secundario', maximo: 20, obligatorio: true },
  { clave: 'color_acento', etiqueta: 'Color de acento', maximo: 20 },
  { clave: 'color_fondo', etiqueta: 'Color de fondo', maximo: 20 },
  { clave: 'color_texto', etiqueta: 'Color de texto', maximo: 20 },
]

const camposApi: Record<string, Campo> = {
  nombre_tienda: 'nombre_tienda', telefono: 'telefono', correo: 'correo', direccion: 'direccion',
  logo_url: 'logoUrl', favicon_url: 'faviconUrl', color_primario: 'color_primario',
  color_secundario: 'color_secundario', color_acento: 'color_acento',
  color_fondo: 'color_fondo', color_texto: 'color_texto',
}

export default function StoreConfigForm({ inicial, onGuardar }: {
  inicial: StoreConfiguration
  onGuardar: (dato: StoreConfiguration) => Promise<void>
}) {
  const { register, handleSubmit, reset, setError, setFocus, formState: { errors, isSubmitting } } =
    useForm<StoreConfiguration>({ defaultValues: inicial })
  const enviando = useRef(false)
  const [aviso, setAviso] = useState<{ mensaje: string; errores: string[]; enfocar: boolean }>()

  useEffect(() => reset(inicial), [inicial, reset])

  async function guardar(valores: StoreConfiguration) {
    setAviso(undefined)
    const datos = { ...valores }
    for (const { clave } of campos) datos[clave] = valores[clave].trim()
    try {
      await onGuardar(datos)
    } catch (error) {
      const marcados = new Set<Campo>()
      const errores = aplicarErroresServidor<Campo>((campo, detalle) => {
        marcados.add(campo)
        setError(campo, detalle)
      }, error, camposApi)
      const primero = campos.find(({ clave }) => marcados.has(clave))
      if (primero) requestAnimationFrame(() => setFocus(primero.clave))
      if (!primero || errores.length) {
        setAviso({ mensaje: mensajeDeError(error, 'No se pudo guardar la configuración.'), errores, enfocar: !primero })
      }
    }
  }

  return (
    <form noValidate aria-busy={isSubmitting}
      onSubmit={(evento) => {
        evento.preventDefault()
        if (enviando.current) return
        enviando.current = true
        void handleSubmit(guardar, () => setAviso(undefined))(evento).finally(() => { enviando.current = false })
      }}
      className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
      {aviso && <AlertaError {...aviso} />}
      <div className="grid gap-4 sm:grid-cols-2">
        {campos.map(({ clave, etiqueta, maximo, obligatorio, tipo, ayuda }) => (
          <CampoFormulario key={clave} id={`tienda-${clave}`} etiqueta={etiqueta}
            obligatorio={obligatorio} error={errors[clave]?.message} ayuda={ayuda}>
            {(control) => (
              <input {...control} type={tipo === 'email' ? 'text' : tipo} inputMode={tipo}
                readOnly={isSubmitting} className={CLASE_CONTROL}
                {...register(clave, { validate: (valor) => {
                  const texto = valor.trim()
                  if (!texto) return obligatorio ? 'Completa este campo.' : true
                  if ([...texto].length > maximo) return `Usa hasta ${maximo} caracteres.`
                  return clave === 'correo' ? validarCorreo(texto) : true
                } })} />
            )}
          </CampoFormulario>
        ))}
      </div>
      <div className="flex justify-end">
        <button type="submit" disabled={isSubmitting}
          className="min-h-11 rounded-lg bg-stone-800 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 focus-visible:ring-2 focus-visible:ring-stone-600 focus-visible:ring-offset-2 disabled:opacity-70">
          {isSubmitting ? 'Guardando…' : 'Guardar cambios'}
        </button>
      </div>
    </form>
  )
}
