import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import AuthTabs from '../../components/auth/AuthTabs'
import PasswordInput from '../../components/common/PasswordInput'
import { useAuth } from '../../hooks/useAuth'
import AlertaError from '../../components/formularios/AlertaError'
import {
  aplicarErroresServidor,
  mensajeDeError,
  escrituraNombre,
  escrituraTelefonoEcuador,
  normalizarCorreo,
  normalizarEspacios,
  validarConfirmacionPassword,
  validarCorreo,
  validarNombrePersona,
  validarPasswordNueva,
} from '../../utils/validaciones'
import { paisesTelefono, telefonoRegistro } from './telefonoRegistro'

type RegisterFormData = {
  fullName: string
  email: string
  phoneCountry: string
  phone: string
  password: string
  confirmPassword: string
  termsAccepted: boolean
}

export default function RegisterPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { registrar } = useAuth()
  const [registerError, setRegisterError] = useState<{ mensaje: string; errores: string[]; enfocar: boolean }>()
  const [enviando, setEnviando] = useState(false)
  const {
    control,
    register,
    getValues,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors },
  } = useForm<RegisterFormData>({ mode: 'onTouched', defaultValues: { phoneCountry: 'EC' } })
  const paisTelefono = useWatch({ control, name: 'phoneCountry' })

  const campoNombre = register('fullName', { validate: (valor) => validarNombrePersona(valor, 'El nombre completo') })
  const campoCorreo = register('email', { validate: (valor) => validarCorreo(valor) })
  const campoTelefono = register('phone', {
    validate: (valor, datos) => telefonoRegistro(valor, datos.phoneCountry).error ?? true,
  })

  async function handleRegister(data: RegisterFormData) {
    const telefono = telefonoRegistro(data.phone, data.phoneCountry)
    if (telefono.error) {
      setError('phone', { type: 'validate', message: telefono.error }, { shouldFocus: true })
      return
    }

    setRegisterError(undefined)
    setEnviando(true)
    try {
      // El registro público siempre crea CLIENTE.
      await registrar({
        nombre_completo: normalizarEspacios(data.fullName),
        correo: normalizarCorreo(data.email),
        telefono: telefono.numero ?? null,
        password: data.password,
      })
      setRegisterError(undefined)
      // Conserva el destino original (ej. /checkout): quien llegó al registro
      // bloqueado vuelve a su flujo en vez de caer siempre en el inicio.
      const destino =
        (location.state as { from?: string } | null)?.from ?? '/'
      navigate(destino, { replace: true })
    } catch (error) {
      const campos = new Set<keyof RegisterFormData>()
      const errores = aplicarErroresServidor<keyof RegisterFormData>((campo, detalle) => {
        campos.add(campo)
        setError(campo, detalle)
      }, error, { nombre_completo: 'fullName', correo: 'email', email: 'email', telefono: 'phone', password: 'password', password_confirmation: 'confirmPassword' })
      const primero = (['fullName', 'email', 'phone', 'password', 'confirmPassword'] as const).find((campo) => campos.has(campo))
      if (primero) requestAnimationFrame(() => setFocus(primero))
      if (!primero || errores.length) {
        setRegisterError({ mensaje: mensajeDeError(error, 'No se pudo crear la cuenta. Intenta nuevamente.'), errores, enfocar: !primero })
      }
    } finally {
      setEnviando(false)
    }
  }

  return (
    <AuthLayout>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-rose-700">
        Únete a nosotros
      </p>
      <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-stone-800">
        Crea tu cuenta
      </h1>
      <p className="mt-3 text-sm leading-6 text-stone-600">
        Regístrate para guardar tus datos y continuar tus compras.
      </p>

      <AuthTabs variante="registro" />

      {registerError && <AlertaError {...registerError} className="mt-6" />}

      <form
        onSubmit={handleSubmit(handleRegister)}
        className="mt-6 space-y-5"
        noValidate
      >
        <label className="flex flex-col gap-2 text-sm text-stone-600">
          <span>Nombre completo</span>
          <input
            id="register-fullname"
            type="text"
            placeholder="Nombre del cliente"
            autoComplete="name"
            aria-invalid={!!errors.fullName}
            aria-describedby={
              errors.fullName ? 'register-error-fullname' : undefined
            }
            {...campoNombre}
            onChange={(event) => {
              event.target.value = escrituraNombre(getValues('fullName') ?? '', event.target.value)
              void campoNombre.onChange(event)
            }}
            className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 text-stone-700 outline-none placeholder:text-stone-400 focus:border-stone-500 aria-invalid:border-rose-700"
          />
          {errors.fullName && (
            <span
              id="register-error-fullname"
              role="alert"
              className="text-xs text-rose-700"
            >
              {errors.fullName.message}
            </span>
          )}
        </label>

        <label className="flex flex-col gap-2 text-sm text-stone-600">
          <span>Correo electrónico</span>
          <input
            id="register-email"
            type="email"
            placeholder="correo@ejemplo.com"
            autoComplete="email"
            aria-invalid={!!errors.email}
            aria-describedby={
              errors.email ? 'register-error-email' : undefined
            }
            {...campoCorreo}
            className="min-h-11 rounded-lg border border-stone-300 bg-white px-3 text-stone-700 outline-none placeholder:text-stone-400 focus:border-stone-500 aria-invalid:border-rose-700"
          />
          {errors.email && (
            <span
              id="register-error-email"
              role="alert"
              className="text-xs text-rose-700"
            >
              {errors.email.message}
            </span>
          )}
        </label>

        <div className="flex flex-col gap-2 text-sm text-stone-600">
          <label htmlFor="register-phone">Teléfono (opcional)</label>
          <div className="flex flex-wrap gap-2 sm:flex-nowrap">
            <select
              aria-label="País y prefijo telefónico"
              autoComplete="off"
              {...register('phoneCountry', { deps: 'phone' })}
              className="min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 text-stone-700 focus:border-stone-500 sm:w-2/5"
            >
              {paisesTelefono.map(({ codigo, prefijo, nombre }) => (
                <option key={codigo} value={codigo}>{nombre} ({prefijo})</option>
              ))}
            </select>
            <input
              id="register-phone"
              type="tel"
              inputMode={paisTelefono === 'EC' ? 'numeric' : 'tel'}
              placeholder={paisTelefono === 'EC' ? '991234567' : 'Número de teléfono'}
              autoComplete="tel-national"
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? 'register-error-phone' : 'register-help-phone'}
              {...campoTelefono}
              onChange={(event) => {
                if (getValues('phoneCountry') === 'EC') {
                  event.target.value = escrituraTelefonoEcuador(getValues('phone') ?? '', event.target.value)
                }
                void campoTelefono.onChange(event)
              }}
              className="min-h-11 min-w-0 flex-1 rounded-lg border border-stone-300 bg-white px-3 text-stone-700 outline-none placeholder:text-stone-400 focus:border-stone-500 aria-invalid:border-rose-700"
            />
          </div>
          <span id="register-help-phone" className="text-xs text-stone-600">
            {paisTelefono === 'EC'
              ? 'Móvil sin el 0 inicial: 9 dígitos que empiezan con 9.'
              : 'Escribe el número nacional o pega el número con su prefijo internacional.'}
          </span>
          {errors.phone && (
            <span id="register-error-phone" role="alert" className="text-xs text-rose-700">
              {errors.phone.message}
            </span>
          )}
        </div>

        <label className="flex flex-col gap-2 text-sm text-stone-600">
          <span>Contraseña</span>
          <PasswordInput
            id="register-password"
            placeholder="Mínimo 8 caracteres"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            aria-describedby={
              errors.password ? 'register-error-password' : undefined
            }
            {...register('password', { validate: (valor) => validarPasswordNueva(valor) })}
          />
          {errors.password && (
            <span
              id="register-error-password"
              role="alert"
              className="text-xs text-rose-700"
            >
              {errors.password.message}
            </span>
          )}
        </label>

        <label className="flex flex-col gap-2 text-sm text-stone-600">
          <span>Confirmar contraseña</span>
          <PasswordInput
            id="register-confirm-password"
            placeholder="Repite tu contraseña"
            autoComplete="new-password"
            aria-invalid={!!errors.confirmPassword}
            aria-describedby={
              errors.confirmPassword
                ? 'register-error-confirm-password'
                : undefined
            }
            {...register('confirmPassword', {
              validate: (value) => validarConfirmacionPassword(value, getValues('password')),
            })}
          />
          {errors.confirmPassword && (
            <span
              id="register-error-confirm-password"
              role="alert"
              className="text-xs text-rose-700"
            >
              {errors.confirmPassword.message}
            </span>
          )}
        </label>

        <label className="flex items-start gap-3 text-sm text-stone-600">
          <input
            id="register-terms"
            type="checkbox"
            aria-invalid={!!errors.termsAccepted}
            aria-describedby={
              errors.termsAccepted ? 'register-error-terms' : undefined
            }
            {...register('termsAccepted', {
              required: 'Debes aceptar los términos.',
            })}
            className="mt-1 h-4 w-4 rounded border-stone-300 accent-stone-800"
          />
          <span>
            Acepto los{' '}
            <Link
              to="/terminos"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-rose-700 underline underline-offset-2 transition-colors hover:text-rose-800"
            >
              términos y condiciones
            </Link>
            .
          </span>
        </label>
        {errors.termsAccepted && (
          <span
            id="register-error-terms"
            role="alert"
            className="-mt-3 block text-xs text-rose-700"
          >
            {errors.termsAccepted.message}
          </span>
        )}

        <button
          type="submit"
          disabled={enviando}
          className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-stone-800 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-stone-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {enviando ? 'Creando cuenta…' : 'Crear cuenta'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-stone-600">
        ¿Ya tienes cuenta?{' '}
        <Link
          to="/login"
          state={location.state ?? undefined}
          className="font-medium text-rose-700 transition-colors hover:text-rose-800"
        >
          Inicia sesión
        </Link>
      </p>
    </AuthLayout>
  )
}
