# V2 · Productos y categorías

La Zona B mantiene los listados, las altas, las ediciones y las acciones de activación y desactivación existentes. La operación DELETE de ambos recursos desactiva el registro. Los contratos de referencia son 03-categorias.spec.md y 04-productos.spec.md en docs/04-api/specs, junto con sus FormRequests y el esquema de catálogo.

- Categorías. Nombre obligatorio de hasta 100 caracteres, descripción opcional y padre existente si se selecciona uno. Se excluyen la propia categoría y sus descendientes. La unicidad por padre se comprueba en el servidor.
- Productos. Nombre de hasta 150 caracteres, categoría existente y descripción opcional. Precio de 0 a 99999999.99 con hasta dos decimales. Porciones enteras positivas y stock entero desde cero dentro del rango de PostgreSQL. Los campos de tamaño, sabor y material siguen los máximos del FormRequest.
- Imágenes. Se reutiliza el selector del catálogo y la validación compartida al subir. Se elimina el límite local de cuatro imágenes, ausente en el contrato.
- Los formularios conservan los valores al fallar, aplican el mapa compartido para 422, enfocan el primer campo inválido y muestran mensajes seguros para los errores generales.

## Verificación

La línea base inicial tuvo 260 pruebas aprobadas. Con el PR #33 integrado y las tres pruebas nuevas, pasaron 289 pruebas, lint con cero errores y siete advertencias preexistentes, y build. Chromium contra Laravel y PostgreSQL locales verificó alta, edición y desactivación de ambos recursos con datos ficticios. En ambos formularios comprobó foco y atributos de error y ausencia de desbordamiento de página a 320, 375, 768, 1024 y 1440 px.

Evidencias locales en `NexoCommerce/Zona-B/V2/` dentro del directorio de imágenes local.

## Seguimiento

- P2. Ampliar la cobertura automatizada de reintentos de red y cambios concurrentes. Comprobar la reactivación y las cargas de imágenes en el recorrido funcional.
- P2. Completar la comprobación de contraste y la navegación completa con lector de pantalla.

## Seguimiento de la revisión preventiva

Se sustituyó `watch` por `useWatch` en Producto y se estabilizaron las dependencias de los listados. Chromium verificó reactivación de registros ficticios y restauración de su estado, carga real de una imagen, y un fallo de red inducido con dos envíos simultáneos. Solo se hizo una solicitud, el estado de guardado persistió hasta la respuesta y los valores quedaron disponibles para reintentar. Se corrigió el contraste del texto «Sin imagen» observado por axe.
