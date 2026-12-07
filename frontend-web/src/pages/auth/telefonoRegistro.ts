import { normalizarTelefono, telefonoEcuadorParaApi, validarTelefono, validarTelefonoEcuador } from '../../utils/validaciones'
import { planesTelefonicos } from './planesTelefonicos'

const nombres = new Intl.DisplayNames(['es'], { type: 'region' })
const orden = new Intl.Collator('es')

export const paisesTelefono = Object.entries(planesTelefonicos)
  .map(([codigo, { prefijo }]) => ({ codigo, prefijo, nombre: nombres.of(codigo) ?? codigo }))
  .sort((a, b) => orden.compare(a.nombre, b.nombre))

export function telefonoRegistro(valor: string, pais: string) {
  if (!valor.trim()) return { numero: null }

  if (pais === 'EC') {
    const validacion = validarTelefonoEcuador(valor, { obligatorio: false })
    return validacion === true ? { numero: telefonoEcuadorParaApi(valor) } : { error: validacion }
  }

  const plan = Object.hasOwn(planesTelefonicos, pais) ? planesTelefonicos[pais] : undefined
  if (!plan) return { error: 'Selecciona el país de tu teléfono.' }

  const normalizado = normalizarTelefono(valor)
  if (!/^\+?\d+$/.test(normalizado)) return { error: 'Ingresa un número de teléfono válido.' }

  const internacional = normalizado.startsWith('+')
  if (internacional && !normalizado.startsWith(plan.prefijo)) {
    return { error: 'Selecciona el país que corresponde al prefijo del número.' }
  }

  let nacional = internacional ? normalizado.slice(plan.prefijo.length) : normalizado
  if (!internacional && plan.quitarCero && nacional.startsWith('0') && !plan.longitudes.includes(nacional.length)
    && plan.longitudes.includes(nacional.length - 1)) {
    nacional = nacional.slice(1)
  }

  const numero = plan.prefijo + nacional
  if (!plan.longitudes.includes(nacional.length) || validarTelefono(numero) !== true) {
    return { error: 'Revisa la longitud del teléfono para el país seleccionado.' }
  }

  return { numero }
}
