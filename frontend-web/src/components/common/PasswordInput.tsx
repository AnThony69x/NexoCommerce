import { useState, type ComponentProps } from 'react'
import IconoVivo from '../icons/IconoVivo'
import { EyeIcon } from '../icons/eye'
import { EyeOffIcon } from '../icons/eye-off'

/**
 * Ojo abierto (mostrar): almendra con pupila y pestañas.
 */
const ICONO_OJO = <IconoVivo Icono={EyeIcon} size={20} />

/**
 * Ojo tachado (ocultar).
 */
const ICONO_OJO_TACHADO = <IconoVivo Icono={EyeOffIcon} size={20} />

const CLASE_INPUT =
  'min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 pr-12 text-stone-700 outline-none placeholder:text-stone-400 focus:border-stone-500 aria-invalid:border-rose-700'

type PasswordInputProps = ComponentProps<'input'>

/**
 * Campo de contraseña con boton de ojo para mostrar u ocultar el valor.
 * Acepta las mismas props que un input (incluido el spread de React Hook
 * Form), asi que se usa igual que un input normal.
 */
export default function PasswordInput({
  className = '',
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? 'text' : 'password'}
        className={`${CLASE_INPUT} ${className}`}
      />
      <button
        type="button"
        onClick={() => setVisible((actual) => !actual)}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
        title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-brand/40"
      >
        {visible ? ICONO_OJO_TACHADO : ICONO_OJO}
      </button>
    </div>
  )
}
