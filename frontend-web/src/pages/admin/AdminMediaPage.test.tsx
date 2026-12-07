import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, it, vi } from 'vitest'
import { ApiError } from '../../types/api'
import { ARCHIVO_MAX_BYTES } from '../../utils/validaciones'
import AdminMediaPage from './AdminMediaPage'

const { subir, alternar, sesion } = vi.hoisted(() => ({
  subir: vi.fn(),
  alternar: vi.fn(),
  sesion: { role: 'ADMIN' },
}))
vi.mock('../../contexts/AdminContext', () => ({
  useAdmin: () => ({ subirMultimedia: subir, alternarMultimedia: alternar }),
  useAdminResource: () => ({ data: [], estado: 'exito' }),
}))
vi.mock('../../hooks/useAuth', () => ({ useAuth: () => ({ user: sesion }) }))

const imagen = (bytes = 1, nombre = 'ejemplo.png') =>
  new File([new Uint8Array(bytes)], nombre, { type: 'image/png' })

function seleccionar(archivo: File) {
  fireEvent.change(screen.getByLabelText('Seleccionar archivo'), { target: { files: [archivo] } })
}

beforeEach(() => {
  subir.mockReset()
  alternar.mockReset()
  sesion.role = 'ADMIN'
})

it('carga una imagen en el destino elegido y presenta la vista previa', async () => {
  subir.mockResolvedValue({ tipoMime: 'image/png', url: '/foto.png' })
  render(<AdminMediaPage />)
  fireEvent.change(screen.getByLabelText('Destino del archivo'), { target: { value: 'personalizaciones' } })
  const archivo = imagen()
  seleccionar(archivo)
  expect(await screen.findByAltText('Vista previa del archivo subido')).toBeTruthy()
  expect(subir).toHaveBeenCalledExactlyOnceWith(archivo, 'personalizaciones')
})

it('rechaza archivo vacío, extensión distinta y tamaño excedido antes de llamar a la API', async () => {
  render(<AdminMediaPage />)
  seleccionar(imagen(0))
  expect(await screen.findByText('El archivo está vacío.')).toBeTruthy()
  seleccionar(imagen(1, 'ejemplo.pdf'))
  expect(await screen.findByText(/no coincide con su formato/)).toBeTruthy()
  seleccionar(imagen(ARCHIVO_MAX_BYTES + 1))
  expect(await screen.findByText('El archivo no puede superar los 5 MB.')).toBeTruthy()
  expect(subir).not.toHaveBeenCalled()
})

it('pide elegir comprobantes para un PDF y asocia un 422 del servidor al archivo', async () => {
  const pdf = new File(['demo'], 'ejemplo.pdf', { type: 'application/pdf' })
  subir.mockRejectedValue(new ApiError(422, 'Detalle interno', { archivo: ['Detalle interno'] }))
  render(<AdminMediaPage />)
  seleccionar(pdf)
  expect(await screen.findByText(/PDF solo pueden registrarse/)).toBeTruthy()
  expect(subir).not.toHaveBeenCalled()
  fireEvent.change(screen.getByLabelText('Destino del archivo'), { target: { value: 'comprobantes' } })
  seleccionar(pdf)
  const entrada = screen.getByLabelText('Seleccionar archivo')
  await waitFor(() => expect(entrada.getAttribute('aria-invalid')).toBe('true'))
  expect(document.activeElement).toBe(entrada)
  expect(screen.queryByText('Detalle interno')).toBeNull()
  expect(subir).toHaveBeenCalledExactlyOnceWith(pdf, 'comprobantes')
})

it('bloquea otra carga mientras espera y conserva el destino tras un fallo de red', async () => {
  let fallar!: (error: ApiError) => void
  subir.mockImplementation(() => new Promise((_, reject) => { fallar = reject }))
  render(<AdminMediaPage />)
  fireEvent.change(screen.getByLabelText('Destino del archivo'), { target: { value: 'tienda' } })
  seleccionar(imagen())
  seleccionar(imagen())
  expect(subir).toHaveBeenCalledTimes(1)
  expect(screen.getByText('Subiendo archivo…')).toBeTruthy()
  fallar(new ApiError(0, 'Detalle interno'))
  expect(await screen.findByText(/No pudimos conectar/)).toBeTruthy()
  expect((screen.getByLabelText('Destino del archivo') as HTMLSelectElement).value).toBe('tienda')
})

it('no muestra controles de administración a un cliente', () => {
  sesion.role = 'CLIENTE'
  render(<AdminMediaPage />)
  expect(screen.queryByLabelText('Seleccionar archivo')).toBeNull()
  expect(subir).not.toHaveBeenCalled()
})
