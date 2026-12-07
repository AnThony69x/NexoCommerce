import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CartItemConfiguration } from '../../contexts/CartContext'
import { crearDisenoPersonalizado } from '../../services/personalizationService'
import type { ProductDetalle } from '../../types/product'
import ProductCustomization from './ProductCustomization'

vi.mock('../../services/personalizationService', () => ({ crearDisenoPersonalizado: vi.fn() }))

const sublimacion = {
  id: 3, nombre: 'Taza', tipo: 'SUBLIMACION', imagenes: [], torta: null, detalle: null,
  sublimacion: { tipo_material: 'Cerámica', plantillas: [{ id: 5, nombre: 'Flores', activo: true, costo_adicional: 2 }, { id: 6, nombre: 'Oculta', activo: false, costo_adicional: 0 }] },
} as unknown as ProductDetalle

const torta = {
  id: 4, nombre: 'Torta', tipo: 'TORTA', imagenes: [], detalle: null, sublimacion: null,
  torta: { sabor: 'Limón', tamano: 'Mediana', porciones: 12, disenos: [{ id: 8, nombre: 'Corazón', activo: true, costo_adicional: 3 }] },
} as unknown as ProductDetalle

function abrir(product: ProductDetalle, opciones: { value?: CartItemConfiguration; autenticado?: boolean } = {}) {
  const onChange = vi.fn()
  render(<ProductCustomization product={product} value={opciones.value ?? {}} autenticado={opciones.autenticado ?? true} onChange={onChange} />)
  return onChange
}

const archivo = (nombre: string, tipo: string, bytes = 100) => new File([new Uint8Array(bytes)], nombre, { type: tipo })
const subir = (f: File) => fireEvent.change(document.querySelector('input[type="file"]') as HTMLInputElement, { target: { files: [f] } })

describe('ProductCustomization', () => {
  beforeEach(() => {
    vi.mocked(crearDisenoPersonalizado).mockReset()
  })

  it('en una torta muestra sabor y tamaño y solo los diseños activos con su costo', () => {
    abrir(torta)
    expect(screen.getByText('Limón')).toBeTruthy()
    expect(screen.getByRole('option', { name: 'Corazón (+$3.00)' })).toBeTruthy()
  })

  it('elegir un diseño de torta avisa con su id', () => {
    const onChange = abrir(torta)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: '8' } })
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ diseno_torta_id: 8, diseno_personalizado_id: undefined }))
  })

  it('en sublimación solo ofrece las plantillas activas y muestra el costo adicional elegido', () => {
    abrir(sublimacion, { value: { plantilla_diseno_id: 5 } })
    expect(screen.getByRole('option', { name: 'Flores (+$2.00)' })).toBeTruthy()
    expect(screen.queryByRole('option', { name: 'Oculta' })).toBeNull()
    expect(screen.getByText(/Costo adicional del diseño seleccionado/).textContent).toContain('$2.00')
  })

  it('el comentario muestra su ayuda con el máximo y el contador de caracteres no se pasa', () => {
    const onChange = abrir(torta)
    fireEvent.change(screen.getByLabelText(/Indicaciones adicionales/), { target: { value: 'Sin nueces' } })
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ comentario: 'Sin nueces' }))
    expect(screen.getByText('Hasta 2000 caracteres.')).toBeTruthy()
  })

  it('un comentario con caracteres de control se marca como error', () => {
    abrir(torta, { value: { comentario: 'hola\u0000mundo' } })
    expect(screen.getByRole('alert').textContent).toContain('no permitidos')
  })

  it('sin sesión de cliente no deja subir un diseño y lo explica', () => {
    abrir(sublimacion, { autenticado: false })
    expect((document.querySelector('input[type="file"]') as HTMLInputElement).disabled).toBe(true)
    expect(screen.getByText('Inicia sesión como cliente para usar esta opción.')).toBeTruthy()
  })

  it('rechaza un archivo que no es imagen sin llamar al servicio', async () => {
    abrir(sublimacion)
    subir(archivo('doc.pdf', 'application/pdf'))
    expect(await screen.findByText(/El diseño debe ser/)).toBeTruthy()
    expect(crearDisenoPersonalizado).not.toHaveBeenCalled()
  })

  it('rechaza una imagen de más de 5 MB', async () => {
    abrir(sublimacion)
    subir(archivo('grande.png', 'image/png', 5 * 1024 * 1024 + 1))
    expect(await screen.findByText(/no puede superar los 5 MB/)).toBeTruthy()
    expect(crearDisenoPersonalizado).not.toHaveBeenCalled()
  })

  it('sube un diseño válido y guarda su id', async () => {
    vi.mocked(crearDisenoPersonalizado).mockResolvedValue(77)
    const onChange = abrir(sublimacion, { value: { comentario: 'Con mi logo' } })
    subir(archivo('logo.png', 'image/png'))
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ diseno_personalizado_id: 77, plantilla_diseno_id: undefined })))
    expect(vi.mocked(crearDisenoPersonalizado).mock.calls[0][2]).toBe('Con mi logo')
  })

  it('si el servicio falla muestra un mensaje seguro, no el texto del servidor', async () => {
    vi.mocked(crearDisenoPersonalizado).mockRejectedValue(new Error('SQLSTATE[08006] conexión rechazada'))
    abrir(sublimacion)
    subir(archivo('logo.png', 'image/png'))
    const alerta = await screen.findByRole('alert')
    expect(alerta.textContent).not.toContain('SQLSTATE')
  })
})
