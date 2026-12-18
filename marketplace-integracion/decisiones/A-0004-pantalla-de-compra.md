# Decisión A-0004 · Pantalla de compra propia, con botón «Comprar» de A

**Célula:** A · **Fecha:** 18-dic-2026 · **Estado:** propuesta · **Cambia** lo dicho en el informe del Hito 1, §1.2 (ranura de compra de B en la ficha), §3.2.1 caso 6 («202 → seguimiento») y amplía las rutas de [A-0002](A-0002-estrategia-de-rutas.md)

Contexto y problema:
El enunciado pide **tres pantallas principales: catálogo, compra y seguimiento**, y reparte la compra entre células: B crea el pedido y muestra su estado, C aporta la disponibilidad y D el resultado del pago. En el Hito 1 la compra no tenía pantalla propia: era una ranura de B (`producto.compra`) dentro de la ficha del producto, donde B dibujaba el botón «Comprar», creaba el pedido y llevaba al cliente al seguimiento. Así la «pantalla de compra» no existía como tal, el botón que inicia el flujo quedaba en manos de B aunque es navegación común (responsabilidad de A), y D y E no tenían dónde mostrar el resultado en el momento de comprar. Lo detectamos al revisar el frontend integrado, antes de que las otras células programaran sus secciones.

Alternativas:
1. **Mantener el Hito 1:** ranura de B en la ficha y salto al seguimiento después del 202.
2. **Ventana emergente** que se abre desde el botón «Comprar» de la ficha, con los espacios de B, C, D y E.
3. **Página propia `/compra/:id`** con el botón «Comprar» de A en la ficha y los espacios de cada célula en orden (elegida).

Elección y fundamento:
Se elige la opción 3.
- Cumple literalmente las tres pantallas del enunciado y deja el flujo de compra en un solo lugar para la demo.
- El botón «Comprar» es navegación, y la navegación es de A. B ya no dibuja el botón: llena el formulario del pedido.
- Una página tiene dirección propia: se puede recargar y abrir en otra pestaña. El `pedidoId` queda en la URL (`?pedido=`), así que recargar no pierde el resultado. Una ventana emergente pierde eso y es más difícil de hacer accesible.
- Orden de los pasos: 1 Disponibilidad (C), 2 Tu pedido (B), 3 Estado del pedido (B), 4 Pago (D) y 5 Avisos (E). Los pasos 3 a 5 se montan solo cuando B informa el 202 con `alCrearPedido(pedidoId)`: nadie recibe un `pedidoId` vacío.
- **El frontend no cobra.** D aparece en la pantalla solo para mostrar el resultado. El cobro lo pide B a D dentro de la saga; si el frontend también llamara a D, D recibiría dos órdenes de cobro y se rompería la coordinación que se evalúa en las pruebas de fallo.
- La campana de la cabecera la dispara ahora A al recibir `alCrearPedido`, y bajo cada compra tiene una ranura de E (`campana.avisos`) para su último aviso: quien notifica la confirmación es E, no A ni B.

Consecuencias y células afectadas:
- **B:** `Compra` pasa de `producto.compra` a `compra.pedido`. Recibe además `alCrearPedido`. Después del 202 la llama y ya no navega al seguimiento ni llama a `avisarCompra`. `EstadoPedido` se monta también en `compra.estado`.
- **C:** `Disponibilidad` se monta también en `compra.disponibilidad`.
- **D:** `ResultadoPago` se monta también en `compra.pago`. Sigue siendo solo consulta.
- **E:** `Notificaciones` se monta también en `compra.avisos`, y hay un componente nuevo, `AvisoCampana`, para la campana.
- **A:** nueva ruta `/compra/:id` (mismo patrón de id que la ficha), página `PaginaCompra.jsx`, botón en `Producto.jsx` y guía `docs/COMO-AGREGAR-TU-SECCION.md` actualizada.
- Ningún contrato HTTP cambia: los nombres de componentes que exporta cada célula se mantienen, solo cambia dónde se montan.

Evidencia y condición para revisar la decisión:
- `tests/rutas.test.js` (ruta `/compra/:id`), `tests/secciones.test.js` (ranuras por célula), `tests/avisosCompra.test.js` (la campana solo suena tras `alCrearPedido`) y `npm run test:moviles` (el botón abre la pantalla con sus cinco pasos).
- Se revisa si B, C, D o E piden otra organización de la pantalla al programar sus secciones.
