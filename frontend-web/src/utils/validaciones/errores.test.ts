import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../types/api'
import { aplicarErroresServidor, erroresDeServidor, mensajeDeError } from './errores'

describe('mensajeDeError', () => {
  it('prioriza el código de negocio', () => {
    const error = new ApiError(400, 'Price changed', undefined, 'PED_PRECIO_CAMBIADO')
    expect(mensajeDeError(error)).toContain('precio')
    expect(mensajeDeError(new ApiError(400, 'x', undefined, 'CAR_SIN_STOCK'))).toContain('stock')
  })

  it('usa un mensaje propio para red y errores del servidor', () => {
    expect(mensajeDeError(new ApiError(0, 'Network Error'))).toContain('conexión')
    expect(mensajeDeError(new ApiError(500, 'SQLSTATE[HY000] ...'))).not.toContain('SQLSTATE')
    expect(mensajeDeError(new ApiError(503, 'Service Unavailable'))).toContain('mantenimiento')
  })

  it('en 422 no muestra el texto crudo del backend', () => {
    expect(mensajeDeError(new ApiError(422, 'The given data was invalid.'))).toContain('Revisa los datos')
  })

  it('en 4xx no muestra el texto crudo del backend: usa el del estado o el de por defecto', () => {
    expect(mensajeDeError(new ApiError(409, 'SQLSTATE[23505] llave duplicada en users_email_key'))).toBe(
      'Esta acción ya se realizó o entra en conflicto con otra. Recarga e inténtalo de nuevo.',
    )
    expect(mensajeDeError(new ApiError(400, 'Detalle interno'), 'Texto propio')).toBe('Texto propio')
  })

  it('con código de negocio usa el texto del catálogo, no el del servidor', () => {
    expect(mensajeDeError(new ApiError(400, 'Stock insuficiente.', undefined, 'CAR_SIN_STOCK'))).toContain('stock')
    expect(mensajeDeError(new ApiError(400, 'Texto interno', undefined, 'PAG_PEDIDO_NO_PENDIENTE'))).toBe('El pedido ya no está pendiente.')
  })

  it('con un código desconocido usa el texto del estado', () => {
    expect(mensajeDeError(new ApiError(409, 'Detalle interno', undefined, 'CODIGO_NUEVO'))).toContain('conflicto')
  })

  it.each(['constructor', '__proto__', 'toString', 'hasOwnProperty'])(
    'un codigo_error como "%s" no devuelve propiedades del prototipo',
    (codigo) => {
      const texto = mensajeDeError(new ApiError(400, 'x', undefined, codigo), 'Por defecto')
      expect(typeof texto).toBe('string')
      expect(texto).toBe('Por defecto')
    },
  )

  it('maneja errores que no son de la API', () => {
    expect(mensajeDeError(new Error('Falló algo'))).toBe('No se pudo completar la acción. Inténtalo de nuevo.')
    expect(mensajeDeError('???', 'Por defecto')).toBe('Por defecto')
  })
})

const G = 'El valor ingresado no es válido.'
const K = 'El archivo es obligatorio.'

describe('erroresDeServidor', () => {
  it('conserva los mensajes del catálogo, reemplaza el resto y descarta los vacíos', () => {
    const e = new ApiError(422, 'x', { archivo: [K, 'Texto cualquiera'], nombre: [] })
    expect(erroresDeServidor(e)).toEqual({ archivo: [K, G] })
  })

  it('traduce los mensajes propios del backend (por su texto exacto)', () => {
    const e = new ApiError(422, 'x', { correo: ['El correo electronico ya esta registrado.'] })
    expect(erroresDeServidor(e)).toEqual({ correo: ['Ya existe una cuenta con ese correo.'] })
  })

  it('ignora cuerpos con forma inesperada sin lanzar', () => {
    const raro = (errors: unknown) => new ApiError(422, 'x', errors as Record<string, string[]>)
    expect(erroresDeServidor(raro(null))).toEqual({})
    expect(erroresDeServidor(raro(['a']))).toEqual({})
    expect(erroresDeServidor(raro({ a: null, b: 5, c: 'texto', d: [null, K] }))).toEqual({ c: [G], d: [K] })
  })

  it('reemplaza los mensajes técnicos o sin traducir del servidor', () => {
    const e = new ApiError(422, 'x', { a: ['The a field is required.', 'SQLSTATE[23505] duplicado'] })
    expect(erroresDeServidor(e)).toEqual({ a: [G, G] })
  })

  it.each(['constructor', '__proto__', 'toString'])('un mensaje de campo "%s" se reemplaza por el genérico', (mensaje) => {
    expect(erroresDeServidor(new ApiError(422, 'x', { a: [mensaje] }))).toEqual({ a: [G] })
  })

  it('solo lee errores de campo en 422', () => {
    expect(erroresDeServidor(new ApiError(400, 'x', { a: ['b'] }))).toEqual({})
  })

  it('devuelve vacío si no hay errores por campo', () => {
    expect(erroresDeServidor(new ApiError(422, 'x'))).toEqual({})
    expect(erroresDeServidor(new Error('x'))).toEqual({})
  })
})

describe('aplicarErroresServidor', () => {
  it('pasa cada error a su campo y devuelve los que no tienen campo', () => {
    const setError = vi.fn()
    const e = new ApiError(422, 'x', {
      telefono_contacto: [K],
      fecha_entrega: ['The fecha field is invalid.'],
      otro_campo: [K],
    })
    const huerfanos = aplicarErroresServidor(setError, e, {
      telefono_contacto: 'telefono',
      fecha_entrega: 'fechaEntrega',
    })
    expect(setError).toHaveBeenCalledWith('telefono', { type: 'server', message: K })
    expect(setError).toHaveBeenCalledWith('fechaEntrega', { type: 'server', message: G })
    expect(huerfanos).toEqual([K])
  })

  it('junta los mensajes de varios nombres del backend hacia el mismo campo', () => {
    const setError = vi.fn()
    aplicarErroresServidor(setError, new ApiError(422, 'x', { correo: [K], email: ['Otro'] }), { correo: 'email', email: 'email' })
    expect(setError).toHaveBeenCalledTimes(1)
    expect(setError).toHaveBeenCalledWith('email', { type: 'server', message: `${K} ${G}` })
  })

  it('soporta rutas anidadas con comodín y recibe los índices', () => {
    const setError = vi.fn()
    const e = new ApiError(422, 'x', {
      'items.0.cantidad': [K],
      'items.2.cantidad': ['Otro'],
      'items.1.nombre': [K],
    })
    const huerfanos = aplicarErroresServidor(setError, e, {
      'items.*.cantidad': (i) => `cantidad_${i[0]}`,
    })
    expect(setError).toHaveBeenCalledWith('cantidad_0', { type: 'server', message: K })
    expect(setError).toHaveBeenCalledWith('cantidad_2', { type: 'server', message: G })
    expect(huerfanos).toEqual([K])
  })

  it('una ruta exacta tiene prioridad sobre el comodín', () => {
    const setError = vi.fn()
    aplicarErroresServidor(setError, new ApiError(422, 'x', { 'items.0.cantidad': [K] }), {
      'items.0.cantidad': 'primera',
      'items.*.cantidad': 'cualquiera',
    })
    expect(setError).toHaveBeenCalledWith('primera', { type: 'server', message: K })
  })
})
