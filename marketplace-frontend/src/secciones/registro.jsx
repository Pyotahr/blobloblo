// Registro de componentes por ranura. La célula A mantiene este archivo.
// Cada célula cambia SOLO las líneas marcadas con su letra; no toca las de otra célula.
import * as pedidos from './b-pedidos/index.jsx' //                  ← célula B
import * as inventario from './c-inventario/index.jsx' //            ← célula C
import * as pagos from './d-pagos/index.jsx' //                      ← célula D
import * as despacho from './e-despacho-notificaciones/index.jsx' // ← célula E

export const componentes = {
  'catalogo.disponibilidad': inventario.DisponibilidadTarjeta, // ← célula C
  'producto.disponibilidad': inventario.Disponibilidad, //       ← célula C
  'compra.disponibilidad': inventario.Disponibilidad, //         ← célula C
  'compra.pedido': pedidos.Compra, //                            ← célula B
  'compra.estado': pedidos.EstadoPedido, //                      ← célula B
  'compra.pago': pagos.ResultadoPago, //                         ← célula D
  'compra.avisos': despacho.Notificaciones, //                   ← célula E
  'seguimiento.pedido': pedidos.EstadoPedido, //                 ← célula B
  'seguimiento.pago': pagos.ResultadoPago, //                    ← célula D
  'seguimiento.despacho': despacho.EstadoDespacho, //            ← célula E
  'seguimiento.notificaciones': despacho.Notificaciones, //      ← célula E
  'campana.avisos': despacho.AvisoCampana, //                    ← célula E
}
