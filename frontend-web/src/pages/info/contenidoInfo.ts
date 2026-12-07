export interface SeccionInfo {
  titulo: string
  parrafos: string[]
}

export interface PaginaInfoDatos {
  titulo: string
  intro: string
  secciones: SeccionInfo[]
}

// shortcut: textos escritos a partir del comportamiento real de la app; sin costos ni zonas inventadas.
// Privacidad y terminos son un borrador general: revisarlos con quien responda legalmente por la tienda.
export const PAGINAS_INFO: Record<string, PaginaInfoDatos> = {
  envios: {
    titulo: 'Envíos y entregas',
    intro: 'Así funcionan las entregas de tus pedidos en Dulces Aesca.',
    secciones: [
      {
        titulo: 'Retiro o entrega a domicilio',
        parrafos: [
          'Al finalizar la compra eliges entre retirar tu pedido o recibirlo en una dirección. Si escoges domicilio, te pedimos la dirección y un teléfono de contacto.',
        ],
      },
      {
        titulo: 'Fecha de entrega',
        parrafos: [
          'Tú indicas la fecha en que quieres recibir el pedido. Como trabajamos de forma artesanal, la fecha depende de nuestra capacidad de producción de ese día; si no hay cupo, el sistema te lo avisa al hacer el pedido.',
        ],
      },
      {
        titulo: 'Pago y confirmación',
        parrafos: [
          'Tu pedido queda pendiente de pago hasta que subes el comprobante y lo verificamos. Puedes seguir el estado en "Mis pedidos" y recibirás notificaciones cuando cambie.',
        ],
      },
      {
        titulo: 'Horarios de atención',
        parrafos: ['Lunes a viernes: 9:00 – 18:00. Sábados: 10:00 – 14:00.'],
      },
    ],
  },
  'preguntas-frecuentes': {
    titulo: 'Preguntas frecuentes',
    intro: 'Respuestas rápidas a lo que más nos preguntan.',
    secciones: [
      {
        titulo: '¿Necesito una cuenta para comprar?',
        parrafos: [
          'Puedes explorar el catálogo sin cuenta. Para finalizar un pedido necesitas iniciar sesión o crear una cuenta.',
        ],
      },
      {
        titulo: '¿Cómo pago mi pedido?',
        parrafos: [
          'Después de crear el pedido subes el comprobante de pago desde el detalle del pedido. Nuestro equipo lo revisa y confirma el pago.',
        ],
      },
      {
        titulo: '¿Puedo personalizar una torta o un detalle?',
        parrafos: [
          'Sí. En repostería, detalles y sublimación puedes elegir diseños o plantillas y, cuando el producto lo permite, enviar tu propio diseño.',
        ],
      },
      {
        titulo: '¿Cómo sigo mi pedido?',
        parrafos: [
          'Entra a "Mis pedidos" para ver el estado y el historial. También te avisamos en la sección de notificaciones.',
        ],
      },
      {
        titulo: '¿Cómo los contacto?',
        parrafos: ['En la página de Contacto encuentras los datos de la tienda.'],
      },
    ],
  },
  privacidad: {
    titulo: 'Política de privacidad',
    intro: 'Qué datos recogemos y para qué los usamos.',
    secciones: [
      {
        titulo: 'Datos que recogemos',
        parrafos: [
          'Al registrarte y comprar guardamos tu nombre, correo, teléfono y dirección de entrega, además del historial de tus pedidos y pagos.',
        ],
      },
      {
        titulo: 'Para qué los usamos',
        parrafos: [
          'Usamos tus datos para procesar pedidos, coordinar entregas, verificar pagos y enviarte avisos sobre tu cuenta y tus pedidos.',
        ],
      },
      {
        titulo: 'Seguridad',
        parrafos: [
          'Tu contraseña se guarda cifrada y el acceso al panel administrativo está restringido al personal autorizado.',
        ],
      },
      {
        titulo: 'Tus derechos',
        parrafos: [
          'Puedes actualizar tus datos desde "Mi perfil". Para pedir la corrección o eliminación de tu información, escríbenos por los medios de la página de Contacto.',
        ],
      },
    ],
  },
  terminos: {
    titulo: 'Términos y condiciones',
    intro: 'Condiciones generales de uso de la tienda.',
    secciones: [
      {
        titulo: 'Uso de la tienda',
        parrafos: [
          'Al crear una cuenta aceptas estos términos. Debes dar datos verdaderos y mantener la confidencialidad de tu contraseña.',
        ],
      },
      {
        titulo: 'Pedidos y precios',
        parrafos: [
          'Los precios y la disponibilidad se muestran en el catálogo y pueden cambiar. El total que ves al confirmar es el que se cobra; si un precio cambió mientras comprabas, te pediremos confirmarlo de nuevo.',
        ],
      },
      {
        titulo: 'Pagos',
        parrafos: [
          'El pedido se considera confirmado cuando verificamos tu comprobante de pago.',
        ],
      },
      {
        titulo: 'Productos personalizados',
        parrafos: [
          'Los diseños que subas deben ser tuyos o contar con permiso para usarlos. Podemos rechazar diseños inapropiados o que no se puedan producir.',
        ],
      },
    ],
  },
}
