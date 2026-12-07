import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import AccountNav from '../../components/account/AccountNav'
import BackButton from '../../components/common/BackButton'
import PasswordInput from '../../components/common/PasswordInput'
import { useAuth } from '../../hooks/useAuth'
import CampoFormulario, { CLASE_CONTROL } from '../../components/formularios/CampoFormulario'
import AlertaError from '../../components/formularios/AlertaError'
import {
  aplicarErroresServidor, mensajeDeError, normalizarEspacios, normalizarTelefono,
  validarNombrePersona, validarTelefono, validarPasswordNueva,
  validarPasswordLogin, validarConfirmacionPassword,
} from '../../utils/validaciones'

/** Etiquetas legibles para el rol (el enum no se muestra crudo). */
const ETIQUETA_ROL: Record<string, string> = {
  ADMIN: 'Administrador',
  CLIENTE: 'Cliente',
}

type PerfilFormData = {
  nombreCompleto: string
  telefono: string
}

type PasswordFormData = {
  passwordActual: string
  passwordNueva: string
  passwordNuevaConfirmacion: string
}

export default function PerfilPage() {
  const { user, actualizarPerfil, cambiarPassword, reenviarVerificacion } =
    useAuth()
  const [editando, setEditando] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [mensaje, setMensaje] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [verificando, setVerificando] = useState(false)
  const [cambiandoClave, setCambiandoClave] = useState(false)
  const envioPerfil = useRef(false)
  const envioClave = useRef(false)

  const {
    register: registerPerfil,
    handleSubmit: enviarPerfil,
    reset: resetPerfil,
    setError: errorPerfil,
    setFocus: focoPerfil,
    formState: { errors: erroresPerfil },
  } = useForm<PerfilFormData>({
    defaultValues: {
      nombreCompleto: user?.nombre_completo ?? '',
      telefono: user?.telefono ?? '',
    },
  })

  const {
    register: registerClave,
    handleSubmit: enviarClave,
    reset: resetClave,
    setError: errorClave,
    setFocus: focoClave,
    getValues: getValoresClave,
    formState: { errors: erroresClave },
  } = useForm<PasswordFormData>()

  // Protegida por ProtectedRoute: sin usuario no se renderiza contenido.
  if (!user) {
    return null
  }

  async function guardarPerfil(datos: PerfilFormData) {
    if (envioPerfil.current) return
    envioPerfil.current = true
    setGuardando(true)
    setError(null)
    setMensaje(null)
    try {
      await actualizarPerfil({
        nombre_completo: normalizarEspacios(datos.nombreCompleto),
        telefono: normalizarTelefono(datos.telefono) || null,
      })
      setMensaje('Tus datos quedaron actualizados.')
      setEditando(false)
    } catch (falla) {
      const campos: Array<keyof PerfilFormData> = []
      const sueltos = aplicarErroresServidor((campo: (typeof campos)[number], detalle) => {
        errorPerfil(campo, detalle)
        campos.push(campo)
      }, falla, { nombre_completo: 'nombreCompleto', telefono: 'telefono' })
      if (campos[0]) focoPerfil(campos[0])
      if (sueltos.length || !campos.length) {
        setError(sueltos.join(' ') || mensajeDeError(falla, 'No se pudieron guardar tus datos.'))
      }
    } finally {
      envioPerfil.current = false
      setGuardando(false)
    }
  }

  async function guardarClave(datos: PasswordFormData) {
    if (envioClave.current) return
    envioClave.current = true
    setCambiandoClave(true)
    setError(null)
    setMensaje(null)
    try {
      await cambiarPassword(datos.passwordActual, datos.passwordNueva, datos.passwordNuevaConfirmacion)
      setMensaje('Tu contraseña se actualizó correctamente.')
      resetClave()
    } catch (falla) {
      const campos: Array<keyof PasswordFormData> = []
      const sueltos = aplicarErroresServidor((campo: (typeof campos)[number], detalle) => {
        errorClave(campo, detalle)
        campos.push(campo)
      }, falla, { password_actual: 'passwordActual', password_nueva: 'passwordNueva', password_nueva_confirmation: 'passwordNuevaConfirmacion' })
      if (campos[0]) focoClave(campos[0])
      if (sueltos.length || !campos.length) {
        setError(sueltos.join(' ') || mensajeDeError(falla, 'No se pudo cambiar la contraseña.'))
      }
    } finally {
      envioClave.current = false
      setCambiandoClave(false)
    }
  }

  async function reenviarCodigo() {
    setVerificando(true)
    setError(null)
    setMensaje(null)
    try {
      await reenviarVerificacion()
      setMensaje(
        'Te enviamos un código nuevo a tu correo. Revisa también la carpeta de spam.',
      )
    } catch (falla) {
      setError(mensajeDeError(falla, 'No se pudo reenviar el código.'))
    } finally {
      setVerificando(false)
    }
  }

  return (
    <main className="min-h-screen bg-stone-50 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <BackButton fallback="/" />

        <div>
          <h1 className="text-3xl font-semibold text-stone-800">Mi perfil</h1>
          <p className="mt-2 text-sm text-stone-600">
            Tus datos de cuenta y cómo los usamos para tus pedidos.
          </p>
        </div>

        <AccountNav />

        {error && <AlertaError mensaje={error} />}

        {mensaje && (
          <p
            role="status"
            className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
          >
            {mensaje}
          </p>
        )}

        {!user.correo_verificado && (
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <div className="max-w-md">
              <h2 className="text-sm font-semibold text-amber-900">
                Tu correo aún no está verificado
              </h2>
              <p className="mt-1 text-sm text-amber-800">
                Verifícalo para recibir la confirmación de tus pedidos y avisos
                de pago.
              </p>
            </div>
            <button
              type="button"
              onClick={reenviarCodigo}
              disabled={verificando}
              className="inline-flex min-h-10 items-center justify-center rounded-lg bg-amber-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {verificando ? 'Enviando…' : 'Reenviar código'}
            </button>
          </section>
        )}

        <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-stone-800">
              Datos de la cuenta
            </h2>
            {!editando && (
              <button
                type="button"
                onClick={() => {
                  setMensaje(null)
                  setError(null)
                  setEditando(true)
                }}
                className="inline-flex min-h-10 items-center rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-stone-500"
              >
                Editar
              </button>
            )}
          </div>

          {editando ? (
            <form
              onSubmit={(evento) => void enviarPerfil(guardarPerfil)(evento)}
              className="mt-5 space-y-4"
              noValidate
            >
              <CampoFormulario id="perfil-nombre" etiqueta="Nombre completo" obligatorio error={erroresPerfil.nombreCompleto?.message}>
                {(control) => (
                  <input {...control} autoComplete="name" className={CLASE_CONTROL}
                    {...registerPerfil('nombreCompleto', { validate: (valor) => validarNombrePersona(valor) })} />
                )}
              </CampoFormulario>

              <CampoFormulario id="perfil-telefono" etiqueta="Teléfono" ayuda="Opcional. Puedes usar un número nacional o internacional." error={erroresPerfil.telefono?.message}>
                {(control) => (
                  <input {...control} type="tel" autoComplete="tel" placeholder="Número de contacto" className={CLASE_CONTROL}
                    {...registerPerfil('telefono', { validate: (valor) => validarTelefono(valor, { obligatorio: false }) })} />
                )}
              </CampoFormulario>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="submit"
                  disabled={guardando}
                  className="inline-flex min-h-10 items-center rounded-lg bg-stone-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {guardando ? 'Guardando…' : 'Guardar cambios'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    resetPerfil({
                      nombreCompleto: user.nombre_completo,
                      telefono: user.telefono ?? '',
                    })
                    setEditando(false)
                  }}
                  className="inline-flex min-h-10 items-center rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-stone-700 transition-colors hover:border-stone-500"
                >
                  Cancelar
                </button>
              </div>
            </form>
          ) : (
            <dl className="mt-4 text-sm">
              <div className="flex flex-wrap justify-between gap-2 border-b border-stone-100 py-3">
                <dt className="text-stone-500">Nombre completo</dt>
                <dd className="font-medium text-stone-800">
                  {user.nombre_completo}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-b border-stone-100 py-3">
                <dt className="text-stone-500">Correo</dt>
                <dd className="font-medium text-stone-800">{user.correo}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-b border-stone-100 py-3">
                <dt className="text-stone-500">Teléfono</dt>
                <dd className="font-medium text-stone-800">
                  {user.telefono ?? 'Sin teléfono'}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 border-b border-stone-100 py-3">
                <dt className="text-stone-500">Tipo de cuenta</dt>
                <dd className="font-medium text-stone-800">
                  {ETIQUETA_ROL[user.role] ?? user.role}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-3">
                <dt className="text-stone-500">Correo verificado</dt>
                <dd className="font-medium text-stone-800">
                  {user.correo_verificado ? 'Sí' : 'Pendiente'}
                </dd>
              </div>
            </dl>
          )}
        </section>

        <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-stone-800">Seguridad</h2>
          <p className="mt-1 text-sm text-stone-600">
            Cambia tu contraseña si crees que alguien más la conoce.
          </p>

          <form
            onSubmit={(evento) => void enviarClave(guardarClave)(evento)}
            className="mt-5 space-y-4"
            noValidate
          >
            <CampoFormulario id="perfil-clave-actual" etiqueta="Contraseña actual" obligatorio error={erroresClave.passwordActual?.message}>
              {(control) => (
                <PasswordInput {...control} placeholder="Contraseña actual" autoComplete="current-password"
                  {...registerClave('passwordActual', { validate: validarPasswordLogin })} />
              )}
            </CampoFormulario>

            <CampoFormulario id="perfil-clave-nueva" etiqueta="Nueva contraseña" obligatorio
              ayuda="Usa al menos 8 caracteres y hasta 72 bytes UTF-8." error={erroresClave.passwordNueva?.message}>
              {(control) => (
                <PasswordInput {...control} placeholder="Mínimo 8 caracteres" autoComplete="new-password"
                  {...registerClave('passwordNueva', {
                    validate: (valor) => {
                      const resultado = validarPasswordNueva(valor)
                      if (resultado !== true) return resultado
                      return valor !== getValoresClave('passwordActual') || 'Debe ser distinta de la contraseña actual.'
                    },
                  })} />
              )}
            </CampoFormulario>

            <CampoFormulario id="perfil-clave-confirmacion" etiqueta="Repite la nueva contraseña" obligatorio error={erroresClave.passwordNuevaConfirmacion?.message}>
              {(control) => (
                <PasswordInput {...control} placeholder="Repite la nueva contraseña" autoComplete="new-password"
                  {...registerClave('passwordNuevaConfirmacion', {
                    validate: (valor) => validarConfirmacionPassword(valor, getValoresClave('passwordNueva')),
                  })} />
              )}
            </CampoFormulario>

            <button
              type="submit"
              disabled={cambiandoClave}
              className="inline-flex min-h-10 items-center rounded-lg bg-stone-800 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {cambiandoClave ? 'Actualizando…' : 'Actualizar contraseña'}
            </button>
          </form>
        </section>
      </div>
    </main>
  )
}
