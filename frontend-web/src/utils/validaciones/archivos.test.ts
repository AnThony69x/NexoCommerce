import { describe, expect, it } from 'vitest'
import { ARCHIVO_MAX_BYTES, validarComprobante, validarImagen, validarImagenDiseno } from './archivos'

const archivo = (nombre: string, tipo: string, bytes = 10) =>
  new File([new Uint8Array(bytes)], nombre, { type: tipo })

describe('validarImagenDiseno', () => {
  it('acepta JPG, PNG y WebP', () => {
    expect(validarImagenDiseno(archivo('a.jpg', 'image/jpeg'))).toBe(true)
    expect(validarImagenDiseno(archivo('a.JPEG', 'image/jpeg'))).toBe(true)
    expect(validarImagenDiseno(archivo('a.png', 'image/png'))).toBe(true)
    expect(validarImagenDiseno(archivo('a.webp', 'image/webp'))).toBe(true)
  })

  it('rechaza PDF, vacío, grande y extensión que no coincide', () => {
    expect(validarImagenDiseno(archivo('a.pdf', 'application/pdf')) as string).toContain('JPG, PNG o WebP')
    expect(validarImagenDiseno(archivo('a.png', 'image/png', 0)) as string).toContain('vacío')
    expect(validarImagenDiseno(archivo('a.png', 'image/png', ARCHIVO_MAX_BYTES + 1)) as string).toContain('5 MB')
    expect(validarImagenDiseno(archivo('virus.exe', 'image/png')) as string).toContain('no coincide')
    expect(validarImagenDiseno(null) as string).toContain('Falta')
  })
})

describe('validarComprobante', () => {
  it('acepta imágenes y PDF hasta 5 MB', () => {
    expect(validarComprobante(archivo('c.pdf', 'application/pdf'))).toBe(true)
    expect(validarComprobante(archivo('c.png', 'image/png', ARCHIVO_MAX_BYTES))).toBe(true)
  })

  it('rechaza otros tipos y archivos de más de 5 MB', () => {
    expect(validarComprobante(archivo('c.docx', 'application/msword')) as string).toContain('JPG, PNG, WebP o PDF')
    expect(validarComprobante(archivo('c.pdf', 'application/pdf', ARCHIVO_MAX_BYTES + 1)) as string).toContain('5 MB')
    expect(validarComprobante(undefined) as string).toContain('Falta')
  })
})

describe('validarImagen', () => {
  it('acepta JPG, PNG y WebP', () => {
    expect(validarImagen(archivo('a.jpg', 'image/jpeg'))).toBe(true)
    expect(validarImagen(archivo('a.webp', 'image/webp'))).toBe(true)
  })
  it('por defecto el mensaje habla de "La imagen", no de un diseño', () => {
    expect(validarImagen(archivo('a.pdf', 'application/pdf'))).toBe('La imagen debe ser una imagen JPG, PNG o WebP.')
    expect(validarImagen(null)).toBe('Falta la imagen.')
  })
  it('permite nombrar el campo', () => {
    expect(validarImagen(archivo('a.png', 'image/png', ARCHIVO_MAX_BYTES + 1), 'La portada')).toBe('La portada no puede superar los 5 MB.')
  })
  it('validarImagenDiseno conserva su mensaje', () => {
    expect(validarImagenDiseno(null)).toBe('Falta el diseño.')
  })
})
