import { useState } from 'react'
import AdminFeedback from '../../components/admin/AdminFeedback'
import HomeImageForm from '../../components/admin/HomeImageForm'
import AdminSectionHeader from '../../components/admin/AdminSectionHeader'
import StoreConfigForm from '../../components/admin/StoreConfigForm'
import { ApiErrorState, LoadingState } from '../../components/common/RequestState'
import { config } from '../../config/app'
import { useAdminMock } from '../../contexts/AdminMockContext'
import { useAsync } from '../../hooks/useAsync'
import { obtenerPortada } from '../../services/homeImagesService'
import type { AdminFeedbackMessage, StoreConfiguration } from '../../types/admin'

function PortadaDeInicio() {
  const { data, loading, error, recargar } = useAsync(obtenerPortada)

  if (loading) return <LoadingState mensaje="Cargando portada…" />
  if (error) return <ApiErrorState mensaje={error} onReintentar={recargar} />

  return (
    <HomeImageForm
      titulo="Imagen de portada de inicio"
      imagenActual={data}
      destino="portada"
    />
  )
}

export default function AdminStoreConfigPage() {
  const { tienda, actualizarTienda } = useAdminMock()
  const [mensaje, setMensaje] = useState<AdminFeedbackMessage | null>(null)

  function guardar(dato: StoreConfiguration) {
    actualizarTienda(dato)
    setMensaje({
      tipo: 'exito',
      texto: 'Configuración guardada solo en memoria (mock). No afecta la tienda pública todavía.',
    })
  }

  return (
    <div className="space-y-6">
      <AdminSectionHeader
        titulo="Configuración de tienda"
        descripcion="Administra la foto de portada. Los ajustes generales de abajo son de demostración."
      />

      {!config.mockMode && <PortadaDeInicio />}

      <AdminFeedback mensaje={mensaje} />

      <StoreConfigForm inicial={tienda} onGuardar={guardar} />
    </div>
  )
}
