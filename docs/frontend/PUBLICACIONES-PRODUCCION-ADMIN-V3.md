# V3 · Publicaciones y Producción

Publicaciones y Producción usan los recursos administrativos existentes de la base común. No requieren los cambios de formularios de V2.

- Publicaciones. Título obligatorio de hasta 150 caracteres, descripción y relaciones opcionales, y validación del identificador de multimedia del control existente. El selector de varias imágenes queda como seguimiento de la interfaz actual.
- Producción. Fecha de calendario, categoría opcional y capacidad entera positiva. La capacidad ocupada se conserva como dato calculado y se comprueba antes de reducir la máxima.
- Los formularios adoptan CampoFormulario y AlertaError. Los 422 se asocian a los campos, se conserva la entrada y se enfoca el primer error. Los diálogos conservan el bloqueo del envío mientras responde la API.

Pasaron 289 pruebas (286 en la base), lint con cero errores y siete advertencias previas y build. Chromium comprobó creación, edición, desactivación, foco de error y ausencia de desbordamiento a 320, 768 y 1440 px contra Laravel y PostgreSQL locales. Capturas en `/home/mintriago123/Imágenes/NexoCommerce/Zona-B/V3/`.

Seguimiento P2: recorrido con lector de pantalla, edición de publicaciones con varias imágenes y casos de reactivación y red en pruebas funcionales.
