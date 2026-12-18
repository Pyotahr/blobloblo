# Cómo agregar tu sección al frontend común

Guía para las células B, C, D y E. La célula A mantiene la estructura (rutas, servidor, `config.json`, cliente HTTP); cada célula programa **solo dentro de su carpeta**.

Todo lo que sigue sale del informe del Hito 1 (tabla §1.2 «Aporte al frontend», §1.4, §3.2 y los párrafos «Frontend.» de §6).

| Célula | Carpeta que ingresa | Aporte al frontend (Hito 1 §1.2) |
|---|---|---|
| A | `src/secciones/a-catalogo/` y `src/comun/` | Estructura, navegación, catálogo y config.json |
| B | `src/secciones/b-pedidos/` | Formulario de compra y vista de estado del pedido |
| C | `src/secciones/c-inventario/` | Disponibilidad en catálogo y compra |
| D | `src/secciones/d-pagos/` | Resultado del pago en la compra y el seguimiento |
| E | `src/secciones/e-despacho-notificaciones/` | Seguimiento del despacho y avisos del pedido |

Cada `index.jsx` empieza con «ESTE ARCHIVO LO INGRESA LA CÉLULA X» y tiene, sobre cada componente, un comentario `TODO(célula X)` con lo que el Hito 1 pide a esa pantalla. Mientras no se reemplace, el componente muestra «pendiente de implementar por la célula X».

## 1. Tu carpeta y tus ranuras

| Célula | Carpeta | Ranura (punto de montaje) | Página | Componente a reemplazar |
|---|---|---|---|---|
| B | `src/secciones/b-pedidos/` | `compra.pedido` | `/compra/:id` | `Compra` |
| B | `src/secciones/b-pedidos/` | `compra.estado` | `/compra/:id` | `EstadoPedido` |
| B | `src/secciones/b-pedidos/` | `seguimiento.pedido` | `/seguimiento/:pedidoId` | `EstadoPedido` |
| C | `src/secciones/c-inventario/` | `catalogo.disponibilidad` | `/` (cada tarjeta) | `DisponibilidadTarjeta` |
| C | `src/secciones/c-inventario/` | `producto.disponibilidad` | `/producto/:id` | `Disponibilidad` |
| C | `src/secciones/c-inventario/` | `compra.disponibilidad` | `/compra/:id` | `Disponibilidad` |
| D | `src/secciones/d-pagos/` | `compra.pago` | `/compra/:id` | `ResultadoPago` |
| D | `src/secciones/d-pagos/` | `seguimiento.pago` | `/seguimiento/:pedidoId` | `ResultadoPago` |
| E | `src/secciones/e-despacho-notificaciones/` | `seguimiento.despacho` | `/seguimiento/:pedidoId` | `EstadoDespacho` |
| E | `src/secciones/e-despacho-notificaciones/` | `seguimiento.notificaciones` | `/seguimiento/:pedidoId` | `Notificaciones` |
| E | `src/secciones/e-despacho-notificaciones/` | `compra.avisos` | `/compra/:id` | `Notificaciones` |
| E | `src/secciones/e-despacho-notificaciones/` | `campana.avisos` | Campana de la cabecera | `AvisoCampana` |

### La pantalla de compra (`/compra/:id`, ADR A-0004)

El botón «Comprar» de la ficha es de A y abre esta pantalla. A pone el resumen del producto y el orden de los pasos:

1. **Disponibilidad** (C).
2. **Tu pedido** (B): cantidad y «Confirmar compra».
3. **Estado del pedido** (B), 4. **Pago** (D) y 5. **Avisos** (E): se montan cuando B avisa que creó el pedido.

El frontend **nunca cobra**: el cobro lo pide B a D dentro de la saga. D solo muestra el resultado.

La fuente de verdad es `src/secciones/ranuras.js`, y `tests/secciones.test.js` comprueba que cada ranura tenga su componente.

## 2. Qué recibe tu componente

| Página | Propiedades |
|---|---|
| `/` (tarjeta) y `/producto/:id` | `producto` (objeto del contrato de A: `id`, `nombre`, `precio`, `moneda`, ...), `config`, `navegar` |
| `/compra/:id`, pasos 1 y 2 | `producto`, `config`, `navegar`; B además recibe `alCrearPedido(pedidoId)` y, si el pedido ya existe, `pedidoId` |
| `/compra/:id`, pasos 3 a 5 | `pedidoId` (UUID ya validado, nunca vacío), `config`, `navegar` |
| Campana (`campana.avisos`) | `pedidoId`, `config`, `compacto` (`true`: usa una o dos líneas) |
| `/seguimiento/:pedidoId` | `pedidoId` (ya validado: `^[A-Za-z0-9._~-]{1,64}$`), `config`, `navegar` |

- `config.<servicio>` es la URL base de tu API (`pedidos`, `inventario`, `pagos`, `despacho`, `notificaciones`). **No uses `VITE_*` ni escribas URL a mano.**
- `navegar('/seguimiento/' + id)` cambia de página sin recargar. Para construir rutas usa `construir('seguimiento', { pedidoId })` de `src/comun/rutas.js`.
- «Seguimiento» del menú («Consultar compra» en el Hito 1, figura 3) abre `/seguimiento` (célula A): la misma página con los cuatro espacios a la vista, pero sin montar las ranuras. Al ingresar un código pasa a `/seguimiento/:pedidoId` y ahí se montan las de B, D y E: tu componente nunca recibe un `pedidoId` vacío.
- La pantalla de compra solo monta las ranuras cuando el catálogo entregó un precio válido. Tu sección nunca recibe un precio inventado.

## 3. Cómo llamar a tu API

Usa siempre el cliente común `pedir` de `src/comun/http.js`:

```js
import { pedir, ESTADOS } from '../../comun/http.js'
const r = await pedir(config.pedidos, '/api/v1/pedidos', {
  method: 'POST', cuerpo: { ... }, headers: { 'Idempotency-Key': clave },
})
// r.estado: 'exito' | 'vacio' | 'error' | 'no_disponible'; r.codigo, r.datos, r.correlationId
```

- Corta a los **5 s** y envía `X-Correlation-ID`.
- 5xx, 429, timeout y red caída llegan como `no_disponible`; 4xx llega como `error` con el `codigo` de tu contrato.
- Para mostrar el resultado usa `<Estado resultado={r} mensajesError={{ TU_CODIGO: 'texto' }} reintentar={fn}>` de `src/comun/estado.jsx`.
- Para un GET al montar, el hook `usePedido(baseUrl, ruta)` devuelve `[resultado, reintentar]`.
- Para consultar cada 3 s (seguimiento), llama a `pedir` en un `setInterval` y detente al llegar a un estado final.
- **Célula B, al crear un pedido:** después del `202`, llama a `alCrearPedido(pedidoId)` (ADR A-0004). A deja el código en la URL, hace sonar la campana y monta en la misma pantalla el estado del pedido, el pago y los avisos. Ya no hace falta llamar a `avisarCompra` ni navegar al seguimiento. El `pedidoId` debe ser un UUID.

## 4. Reglas

1. Solo tocas tu carpeta. Si cambias `registro.jsx`, cambia únicamente las líneas marcadas `← célula X` con tu letra.
2. Si tu sección falla al renderizar, la ranura muestra «Sección no disponible» y el resto de la página sigue funcionando. Igual, maneja tus errores.
3. Sin estilos en línea (`style={...}`): la CSP los bloquea. Agrega clases con el prefijo de tu carpeta (`.b-pedidos-...`) en un `.css` que importes desde tu `index.jsx`.
4. Nada de secretos en el frontend.
5. Antes del PR: `npm run lint`, `npm test` y `npm run build`.

## 5. ¿Necesitas una ranura o ruta nueva?

Abre un PR o un issue para la célula A con: nombre de la ranura, página, propiedades que necesitas y por qué. A agrega la línea en `ranuras.js` y `registro.jsx`, con su prueba (ADR A-0002).
