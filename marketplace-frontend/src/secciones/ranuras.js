// Puntos de montaje del frontend común. A define DÓNDE va cada sección; cada célula
// programa QUÉ muestra dentro de su carpeta src/secciones/<celula>/.
// Fuente única: informe del Hito 1 (tabla §1.2 «Aporte al frontend», matriz §1.4,
// casos §3.2 y párrafos «Frontend.» de §6).
// Para agregar una ranura nueva: proponerla por PR a la célula A (ver docs/COMO-AGREGAR-TU-SECCION.md).

// Qué aporta cada célula al frontend, copiado de la tabla §1.2 del Hito 1.
export const celulas = Object.freeze({
  A: { carpeta: 'a-catalogo', aporte: 'Estructura, navegación, catálogo y config.json.' },
  B: { carpeta: 'b-pedidos', aporte: 'Formulario de compra y vista de estado del pedido.' },
  C: { carpeta: 'c-inventario', aporte: 'Disponibilidad en catálogo y compra.' },
  D: { carpeta: 'd-pagos', aporte: 'Resultado del pago en el seguimiento.' },
  E: { carpeta: 'e-despacho-notificaciones', aporte: 'Seguimiento del despacho y avisos del pedido.' },
})

// A no tiene ranuras: su parte es la estructura que las contiene (carpeta a-catalogo y src/comun).
export const ranuras = Object.freeze({
  'catalogo.disponibilidad': { celula: 'C', carpeta: 'c-inventario', descripcion: 'Disponibilidad en cada tarjeta del catálogo', hito1: '§1.2; §3.2.1 casos 1 y 5; §6.3' },
  'producto.disponibilidad': { celula: 'C', carpeta: 'c-inventario', descripcion: 'Disponibilidad en la ficha, junto a la compra', hito1: '§1.2; §6.3' },
  'producto.compra': { celula: 'B', carpeta: 'b-pedidos', descripcion: 'Botón «Comprar» y formulario para crear el pedido', hito1: '§1.2; §3.2.1 casos 2, 3, 4 y 6; §6.2' },
  'seguimiento.pedido': { celula: 'B', carpeta: 'b-pedidos', descripcion: 'Estado del pedido (consulta cada 3 s)', hito1: '§1.2; §3.2.1 caso 7; §6.2' },
  'seguimiento.pago': { celula: 'D', carpeta: 'd-pagos', descripcion: 'Resultado del pago (solo consulta)', hito1: '§1.2; §1.4' },
  'seguimiento.despacho': { celula: 'E', carpeta: 'e-despacho-notificaciones', descripcion: 'Estado del despacho', hito1: '§1.2; §3.2.5 casos 1, 2 y 4; §6.5' },
  'seguimiento.notificaciones': { celula: 'E', carpeta: 'e-despacho-notificaciones', descripcion: 'Avisos del pedido', hito1: '§1.2; §1.4; §6.5' },
})

// Propiedades que A entrega a cada ranura (contrato interno del frontend).
export const propiedadesPorPagina = Object.freeze({
  catalogo: ['producto', 'config', 'navegar'],
  producto: ['producto', 'config', 'navegar'],
  seguimiento: ['pedidoId', 'config', 'navegar'],
})
