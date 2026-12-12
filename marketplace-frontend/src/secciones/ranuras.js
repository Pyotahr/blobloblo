// Puntos de montaje del frontend común. A define DÓNDE va cada sección; cada célula
// programa QUÉ muestra dentro de su carpeta src/secciones/<celula>/.
// Para agregar una ranura nueva: proponerla por PR a la célula A (ver docs/COMO-AGREGAR-TU-SECCION.md).

export const ranuras = Object.freeze({
  'producto.disponibilidad': { celula: 'C', carpeta: 'c-inventario', descripcion: 'Unidades disponibles del producto' },
  'producto.compra': { celula: 'B', carpeta: 'b-pedidos', descripcion: 'Botón y formulario para crear el pedido' },
  'seguimiento.pedido': { celula: 'B', carpeta: 'b-pedidos', descripcion: 'Estado del pedido (consulta cada 3 s)' },
  'seguimiento.pago': { celula: 'D', carpeta: 'd-pagos', descripcion: 'Resultado del pago' },
  'seguimiento.despacho': { celula: 'E', carpeta: 'e-despacho-notificaciones', descripcion: 'Estado del despacho' },
  'seguimiento.notificaciones': { celula: 'E', carpeta: 'e-despacho-notificaciones', descripcion: 'Avisos enviados al cliente' },
})

// Propiedades que A entrega a cada ranura (contrato interno del frontend).
export const propiedadesPorPagina = Object.freeze({
  producto: ['producto', 'config', 'navegar'],
  seguimiento: ['pedidoId', 'config', 'navegar'],
})
