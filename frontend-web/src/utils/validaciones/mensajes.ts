/**
 * Catálogo de mensajes propios. Ningún texto del servidor llega a la pantalla si no está aquí:
 * se muestra el de este catálogo (por `codigo_error` o por el texto exacto de un campo) o uno genérico.
 */

/** Errores de negocio del backend (`codigo_error`). Si el backend agrega un código nuevo, se agrega aquí. */
export const MENSAJES_CODIGO: Record<string, string> = {
  AUTH_CODIGO_INVALIDO: 'El código no es válido o ya venció.',
  AUTH_CREDENCIALES_INVALIDAS: 'Correo o contraseña incorrectos.',
  AUTH_CUENTA_BLOQUEADA: 'Tu cuenta está bloqueada temporalmente. Inténtalo más tarde.',
  AUTH_FORBIDDEN: 'No tienes permisos para realizar esta acción.',
  AUTH_PASSWORD_ACTUAL_INCORRECTO: 'La contraseña actual no es correcta.',
  AUTH_REQUIRED: 'Inicia sesión para continuar.',
  AUTH_SIN_PASSWORD_LOCAL: 'Tu cuenta usa acceso con Google y no tiene contraseña propia.',
  AUTH_USUARIO_INACTIVO: 'Tu cuenta está inactiva. Contacta a la tienda.',
  CAR_CONFIGURACION_INVALIDA: 'La personalización elegida no está disponible para este producto.',
  CAR_ITEM_AJENO: 'Ese producto no está en tu carrito.',
  CAR_ITEM_NO_ENCONTRADO: 'Ese producto ya no está en tu carrito.',
  CAR_PRODUCTO_NO_DISPONIBLE: 'Este producto ya no está disponible.',
  CAR_SIN_STOCK: 'No hay stock suficiente de uno de los productos. Ajusta la cantidad e inténtalo otra vez.',
  CAT_CON_PRODUCTOS: 'La categoría tiene productos y no se puede eliminar.',
  CAT_NO_ENCONTRADA: 'La categoría no existe.',
  CAT_NOMBRE_DUPLICADO: 'Ya existe una categoría con ese nombre.',
  CAT_PADRE_INVALIDO: 'La categoría padre no es válida.',
  MED_AJENO: 'No tienes acceso a ese archivo.',
  MED_EN_USO: 'El archivo está en uso y no se puede eliminar.',
  MED_NO_AUTORIZADO: 'No tienes permiso para usar ese archivo.',
  MED_NO_ENCONTRADO: 'No encontramos ese archivo.',
  MUL_ALMACENAMIENTO_NO_DISPONIBLE: 'El almacenamiento de archivos no está disponible por ahora. Inténtalo más tarde.',
  NOT_AJENA: 'No encontramos esa notificación.',
  NOT_NO_ENCONTRADA: 'No encontramos esa notificación.',
  PAG_COMPROBANTE_AJENO: 'No tienes acceso a ese comprobante.',
  PAG_COMPROBANTE_EN_USO: 'Ese comprobante ya se usó en otro pago.',
  PAG_COMPROBANTE_INVALIDO: 'El comprobante no está disponible. Sube uno nuevo.',
  PAG_ESTADO_INVALIDO: 'El pago ya fue verificado.',
  PAG_METODO_INVALIDO: 'El método de pago no es válido.',
  PAG_MONTO_INVALIDO: 'El monto no coincide con el total del pedido.',
  PAG_NO_ENCONTRADO: 'No encontramos ese pago.',
  PAG_PAGO_ACTIVO: 'El pedido ya tiene un pago activo.',
  PAG_PEDIDO_NO_PENDIENTE: 'El pedido ya no está pendiente.',
  PAG_REFERENCIA_DUPLICADA: 'Esa referencia de pago ya se usó.',
  PED_AJENO: 'No encontramos ese pedido.',
  PED_CARRITO_VACIO: 'Tu carrito está vacío.',
  PED_ESTADO_INVALIDO: 'El pedido no puede pasar a ese estado.',
  PED_ITEM_NO_DISPONIBLE: 'Algún producto ya no está disponible.',
  PED_NO_ENCONTRADO: 'No encontramos ese pedido.',
  PED_PAGO_NO_APROBADO: 'El pago todavía no está aprobado.',
  PED_PRECIO_CAMBIADO: 'El precio de algún producto cambió. Revisa el total actualizado y confirma de nuevo.',
  PED_SIN_CAPACIDAD: 'No hay capacidad de producción para esa fecha. Elige otra.',
  PED_SIN_STOCK: 'No hay stock suficiente de uno de los productos. Ajusta la cantidad e inténtalo otra vez.',
  PED_TOTAL_INVALIDO: 'El total del pedido está fuera del rango permitido.',
  PRD_CAPACIDAD_NO_CONFIGURADA: 'La capacidad de producción no está configurada.',
  PRD_CONFIG_DUPLICADA: 'Ya existe una configuración para ese dato.',
  PROD_DISENO_NO_ENCONTRADO: 'No encontramos ese diseño.',
  PROD_ESPECIALIZACION_NO_ENCONTRADA: 'No encontramos esa configuración del producto.',
  PROD_MULTIMEDIA_NO_AUTORIZADA: 'No puedes usar esa imagen en este producto.',
  PROD_NO_ENCONTRADO: 'No encontramos ese producto. Puede que ya no esté disponible.',
  PROD_SUBLIMACION_SIN_PLANTILLA: 'Este producto de sublimación no tiene plantilla configurada.',
  PROD_TIPO_INMUTABLE: 'El tipo de producto no se puede cambiar.',
  PUB_NO_ENCONTRADA: 'No encontramos esa publicación.',
  STOCK_INSUFICIENTE: 'No hay stock suficiente. Ajusta la cantidad e inténtalo otra vez.',
  TND_NO_ENCONTRADA: 'No encontramos la configuración de la tienda.',
  USR_ULTIMO_ADMIN: 'No se puede quitar el último administrador.',
}

/** Mensajes de campo (422) que redacta el propio backend, por su texto exacto. Cualquier otro se reemplaza. */
export const MENSAJES_CAMPO: Record<string, string> = {
  'El archivo no puede superar los 5 MB.': 'El archivo no puede superar los 5 MB.',
  'El archivo debe ser de tipo: jpeg, jpg, png, webp o pdf.': 'El archivo debe ser JPG, PNG, WebP o PDF.',
  'El archivo es obligatorio.': 'El archivo es obligatorio.',
  'El campo debe ser un archivo valido.': 'El archivo no es válido.',
  'El correo electronico ya esta registrado.': 'Ya existe una cuenta con ese correo.',
  'La nueva contrasena debe ser diferente a la actual.': 'La nueva contraseña debe ser diferente a la actual.',
  'Debe aceptar los terminos y condiciones.': 'Debes aceptar los términos y condiciones.',
  'El rol debe ser ADMIN o CLIENTE.': 'El rol debe ser administrador o cliente.',
}

export const MENSAJE_CAMPO_GENERICO = 'El valor ingresado no es válido.'

/** Busca solo claves propias del catálogo: así `constructor` o `__proto__` no devuelven funciones ni objetos. */
export function buscarMensaje(catalogo: Record<string, string>, clave: string | number | undefined): string | undefined {
  return clave !== undefined && Object.hasOwn(catalogo, clave) ? catalogo[clave] : undefined
}
