import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../types/api'
import CategoryForm from './CategoryForm'
import ProductForm from './ProductForm'

vi.mock('../../contexts/AdminContext', () => ({ useAdminResource: () => ({ data: [] }) }))
vi.mock('./SelectorImagenesProducto', () => ({ default: () => null }))

const categoria = { id: '1', nombre: 'Regalos', descripcion: '', activo: true, categoria_padre_id: null }

describe('Formularios del catálogo administrativo', () => {
  it('crea una categoría sin descripción y conserva un nombre con números', async () => {
    const guardar = vi.fn().mockResolvedValue(undefined)
    render(<CategoryForm categorias={[]} onGuardar={guardar} onCancelar={vi.fn()} />)
    fireEvent.change(screen.getByLabelText(/Nombre/), { target: { value: ' Regalos 2026 ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar categoría' }))
    await waitFor(() => expect(guardar).toHaveBeenCalledWith({
      nombre: 'Regalos 2026', descripcion: '', categoria_padre_id: null, activo: true,
    }))
  })

  it('conserva el nombre de la categoría y enfoca el error de campo del servidor', async () => {
    const guardar = vi.fn().mockRejectedValue(new ApiError(422, 'Texto interno', { nombre: ['Texto interno'] }))
    render(<CategoryForm inicial={categoria} categorias={[categoria]} onGuardar={guardar} onCancelar={vi.fn()} />)
    const nombre = screen.getByLabelText(/Nombre/) as HTMLInputElement
    fireEvent.change(nombre, { target: { value: 'Mi edición' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar categoría' }))
    await waitFor(() => expect(nombre.getAttribute('aria-invalid')).toBe('true'))
    await waitFor(() => expect(document.activeElement).toBe(nombre))
    expect(nombre.value).toBe('Mi edición')
    expect(screen.queryByText('Texto interno')).toBeNull()
  })

  it('rechaza precio con tres decimales y stock fraccionario sin cambiar lo escrito', async () => {
    const guardar = vi.fn().mockResolvedValue(undefined)
    render(<ProductForm categorias={[categoria]} onGuardar={guardar} onCancelar={vi.fn()} />)
    fireEvent.change(screen.getByLabelText(/Nombre/), { target: { value: 'Caja 2' } })
    fireEvent.change(screen.getByLabelText(/Tipo/), { target: { value: 'DETALLE' } })
    const precio = screen.getByLabelText(/Precio base/) as HTMLInputElement
    const stock = screen.getByLabelText(/Stock/) as HTMLInputElement
    fireEvent.change(precio, { target: { value: '2.123' } })
    fireEvent.change(stock, { target: { value: '1.5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar producto' }))
    await waitFor(() => expect(document.activeElement).toBe(precio))
    expect(stock.getAttribute('aria-invalid')).toBe('true')
    expect(precio.value).toBe('2.123')
    expect(guardar).not.toHaveBeenCalled()
    fireEvent.change(precio, { target: { value: '2.12' } })
    fireEvent.change(stock, { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar producto' }))
    await waitFor(() => expect(guardar).toHaveBeenCalledWith(expect.objectContaining({ precio_base: 2.12, stock: 0 })))
  })
  it('mantiene el estado de guardado ante dos envíos y conserva los valores al fallar la red', async () => {
    let fallar!: (error: ApiError) => void
    const guardar = vi.fn(() => new Promise<void>((_, reject) => { fallar = reject }))
    render(<ProductForm categorias={[categoria]} onGuardar={guardar} onCancelar={vi.fn()} />)
    const nombre = screen.getByLabelText(/Nombre/) as HTMLInputElement
    fireEvent.change(nombre, { target: { value: 'Producto ficticio' } })
    fireEvent.change(screen.getByLabelText(/Tipo/), { target: { value: 'DETALLE' } })
    fireEvent.change(screen.getByLabelText(/Precio base/), { target: { value: '12.00' } })
    fireEvent.change(screen.getByLabelText(/Stock/), { target: { value: '1' } })
    const formulario = nombre.form!
    fireEvent.submit(formulario)
    fireEvent.submit(formulario)
    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1))
    expect(formulario.getAttribute('aria-busy')).toBe('true')
    fallar(new ApiError(0, 'error interno'))
    await screen.findByText(/No pudimos conectar/)
    expect(nombre.value).toBe('Producto ficticio')
  })

  it('cambia los campos por tipo y asocia el 422 de la especialización visible', async () => {
    const guardar = vi.fn().mockRejectedValue(new ApiError(422, 'Texto interno', {
      'sublimacion.tipo_material': ['Texto interno'],
    }))
    render(<ProductForm categorias={[categoria]} onGuardar={guardar} onCancelar={vi.fn()} />)
    expect(screen.getByLabelText(/Porciones/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/Tipo/), { target: { value: 'DETALLE' } })
    expect(screen.queryByLabelText(/Porciones/)).toBeNull()
    expect(screen.getByLabelText(/Stock/)).toBeTruthy()
    fireEvent.change(screen.getByLabelText(/Tipo/), { target: { value: 'SUBLIMACION' } })
    expect(screen.queryByLabelText(/Stock/)).toBeNull()
    const material = screen.getByLabelText(/Tipo de material/) as HTMLInputElement
    fireEvent.change(material, { target: { value: 'Cerámica' } })
    fireEvent.change(screen.getByLabelText(/Nombre/), { target: { value: 'Taza ficticia' } })
    fireEvent.change(screen.getByLabelText(/Precio base/), { target: { value: '12.00' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar producto' }))
    await waitFor(() => expect(document.activeElement).toBe(material))
    expect(material.getAttribute('aria-invalid')).toBe('true')
    expect(material.value).toBe('Cerámica')
    expect(screen.queryByText('Texto interno')).toBeNull()
  })

})
