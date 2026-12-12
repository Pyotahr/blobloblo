// Registro de componentes por ranura. Cada célula reemplaza SOLO su import.
import * as pedidos from './b-pedidos/index.jsx'
import * as inventario from './c-inventario/index.jsx'
import * as pagos from './d-pagos/index.jsx'
import * as despacho from './e-despacho-notificaciones/index.jsx'

export const componentes = {
  'producto.disponibilidad': inventario.Disponibilidad,
  'producto.compra': pedidos.Compra,
  'seguimiento.pedido': pedidos.EstadoPedido,
  'seguimiento.pago': pagos.ResultadoPago,
  'seguimiento.despacho': despacho.EstadoDespacho,
  'seguimiento.notificaciones': despacho.Notificaciones,
}
