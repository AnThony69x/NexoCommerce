# V4 · Configuración y Usuarios

La entrega parte de `feat/desarrollo` y usa los recursos administrativos existentes. Configuración y Usuarios no dependen de los cambios de V1, V2 o V3.

## Contratos y alcance

- Configuración. El nombre y los colores primario y secundario son obligatorios. Contacto, rutas multimedia y colores restantes son opcionales. Se comprueban los máximos del contrato y el formato del correo antes de guardar. El teléfono conserva su formato y admite hasta 20 caracteres. La API comprueba que las rutas multimedia existan. Los colores de texto conservan valores válidos del contrato y permiten dejar los opcionales vacíos.
- Usuarios. Se conservan el listado, la búsqueda local, el filtro por rol, el detalle y la confirmación de activación o desactivación. La cuenta en uso no puede cambiar su estado mediante el panel. El backend conserva la autorización y la protección del último administrador. El panel no incorpora alta, edición personal ni cambio de rol.
- El formulario asocia los 422 a sus campos, enfoca el primero, conserva el contenido ante fallos y bloquea el envío repetido. Los errores de red y del servidor usan mensajes seguros.

## Verificación

Línea base de 286 pruebas. Cinco pruebas nuevas cubren opcionalidad, límites, 422, foco, red, envíos simultáneos y protección de la cuenta propia. TypeScript, lint sin errores y build pasan. Se corrigió el aviso de dependencias de Usuarios. Quedan seis advertencias fuera de esta entrega.

Contra Laravel y PostgreSQL locales, Chromium verificó 422 de una ruta multimedia inexistente, foco, modificación y restauración de la configuración, protección de la cuenta ADMIN en uso y desactivación y reactivación de una cuenta ficticia. Las pantallas conservaron su ancho a 320, 375, 768, 1024 y 1440 px. Axe no reportó incidencias en las dos vistas inspeccionadas. Evidencias en `NexoCommerce/Zona-B/V4/` dentro del directorio local de imágenes.

Seguimiento P2: recorrido completo con lector de pantalla y comprobación funcional del rechazo al intentar cambiar el estado del último administrador contra una base de pruebas dedicada.
