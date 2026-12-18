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
  // Pantalla de compra /compra/:id (ADR A-0004). El botón «Comprar» de la ficha es de A y lleva aquí.
  'compra.disponibilidad': { celula: 'C', carpeta: 'c-inventario', descripcion: 'Disponibilidad antes de confirmar la compra', hito1: '§1.2; §6.3; A-0004' },
  'compra.pedido': { celula: 'B', carpeta: 'b-pedidos', descripcion: 'Cantidad y «Confirmar compra»; crea el pedido y avisa con alCrearPedido', hito1: '§1.2; §3.2.1 casos 2, 3, 4 y 6; §6.2; A-0004' },
  'compra.estado': { celula: 'B', carpeta: 'b-pedidos', descripcion: 'Estado del pedido recién creado', hito1: '§1.2; §3.2.1 caso 7; A-0004' },
  'compra.pago': { celula: 'D', carpeta: 'd-pagos', descripcion: 'Resultado del pago (solo consulta: el cobro lo pide B)', hito1: '§1.2; §1.4; A-0004' },
  'compra.avisos': { celula: 'E', carpeta: 'e-despacho-notificaciones', descripcion: 'Avisos del pedido recién creado', hito1: '§1.2; §6.5; A-0004' },
  'seguimiento.pedido': { celula: 'B', carpeta: 'b-pedidos', descripcion: 'Estado del pedido (consulta cada 3 s)', hito1: '§1.2; §3.2.1 caso 7; §6.2' },
  'seguimiento.pago': { celula: 'D', carpeta: 'd-pagos', descripcion: 'Resultado del pago (solo consulta)', hito1: '§1.2; §1.4' },
  'seguimiento.despacho': { celula: 'E', carpeta: 'e-despacho-notificaciones', descripcion: 'Estado del despacho', hito1: '§1.2; §3.2.5 casos 1, 2 y 4; §6.5' },
  'seguimiento.notificaciones': { celula: 'E', carpeta: 'e-despacho-notificaciones', descripcion: 'Avisos del pedido', hito1: '§1.2; §1.4; §6.5' },
  // Campana de la cabecera: bajo cada compra de la sesión, E muestra su último aviso (ADR A-0004).
  'campana.avisos': { celula: 'E', carpeta: 'e-despacho-notificaciones', descripcion: 'Último aviso del pedido dentro de la campana', hito1: '§1.2; §6.5; A-0004' },
})

// Propiedades que A entrega a cada ranura (contrato interno del frontend).
export const propiedadesPorPagina = Object.freeze({
  catalogo: ['producto', 'config', 'navegar'],
  producto: ['producto', 'config', 'navegar'],
  // compra.disponibilidad y compra.pedido reciben producto; compra.pedido además alCrearPedido(pedidoId) y,
  // si el pedido ya existe, pedidoId. compra.estado, compra.pago y compra.avisos reciben pedidoId (nunca vacío).
  compra: ['producto', 'pedidoId', 'alCrearPedido', 'config', 'navegar'],
  seguimiento: ['pedidoId', 'config', 'navegar'],
  campana: ['pedidoId', 'config', 'compacto'],
})
