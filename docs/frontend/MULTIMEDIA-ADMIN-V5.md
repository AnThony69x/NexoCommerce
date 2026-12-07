# V5 · Multimedia administrativa

La entrega parte de `feat/desarrollo` en `fdef48a` y usa la biblioteca, rutas y servicios existentes. No depende de V1 a V4.

- Carga individual mediante POST /api/v1/multimedia. El destino elegido se conserva. Se admiten JPG, PNG y WebP, y PDF únicamente con destino comprobantes. El límite es 5 MB. Los validadores compartidos comprueban tamaño, archivo vacío y coherencia entre MIME declarado y extensión. Laravel valida el contenido real.
- Los errores 422 se asocian a archivo o destino, con foco en el primer control afectado. Los fallos generales muestran un mensaje seguro. El destino y la última vista previa correcta se conservan al fallar. El archivo puede seleccionarse de nuevo. La carga bloquea envíos simultáneos.
- La reactivación y desactivación conservan la confirmación y el PATCH administrativo de estado. No se agrega eliminación física. El servidor conserva el control de permisos y de archivos en uso.
- La previsualización usa la URL devuelta por la API. El flujo no crea URLs temporales con createObjectURL. Los PDF se muestran como documentos en el listado.

## Interfaz entre presentación y operaciones

- `AdminMediaPage.tsx` dispone los controles, tarjetas, estados y confirmación. La presentación puede ajustarse manteniendo etiquetas, foco, estado ocupado y asociaciones ARIA.
- `useAdminMediaActions.ts` entrega destino, vista previa, permiso administrativo, estado de subida y callbacks tipados para elegir destino, subir y cambiar estado. Su estado de subida distingue inicio, procesamiento, éxito y error por campo o general.
- `AdminContext` y `adminService.ts` siguen gestionando la caché y las solicitudes HTTP. Los validadores genéricos permanecen en el núcleo compartido.

## Verificación

TypeScript y build correctos. 351 pruebas aprobadas, cinco nuevas con componentes reales. Lint sin errores y seis advertencias heredadas. Chromium contra Laravel y PostgreSQL locales verificó PDF con destino incorrecto, archivo vacío, carga real 201, metadatos y vista previa, 422 del servidor por contenido inválido, error de red inducido, desactivación y reactivación. Evidencias en `NexoCommerce/Zona-B/V5/` dentro del directorio local de imágenes.

Autorrevisión: no se detectaron P0 ni P1 en el alcance verificado. P2: recorrido completo con lector de pantalla y prueba funcional de un PDF válido como comprobante. El selector es individual porque la operación existente recibe un archivo.
