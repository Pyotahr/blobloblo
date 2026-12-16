# Cómo agregar tu sección al frontend común

Guía para las células B, C, D y E. La célula A mantiene la estructura (rutas, servidor, `config.json`, cliente HTTP); cada célula programa **solo dentro de su carpeta**.

## 1. Tu carpeta y tus ranuras

| Célula | Carpeta | Ranura (punto de montaje) | Página | Componente a reemplazar |
|---|---|---|---|---|
| B | `src/secciones/b-pedidos/` | `producto.compra` | `/producto/:id` | `Compra` |
| B | `src/secciones/b-pedidos/` | `seguimiento.pedido` | `/seguimiento/:pedidoId` | `EstadoPedido` |
| C | `src/secciones/c-inventario/` | `producto.disponibilidad` | `/producto/:id` | `Disponibilidad` |
| D | `src/secciones/d-pagos/` | `seguimiento.pago` | `/seguimiento/:pedidoId` | `ResultadoPago` |
| E | `src/secciones/e-despacho-notificaciones/` | `seguimiento.despacho` | `/seguimiento/:pedidoId` | `EstadoDespacho` |
| E | `src/secciones/e-despacho-notificaciones/` | `seguimiento.notificaciones` | `/seguimiento/:pedidoId` | `Notificaciones` |

La fuente de verdad es `src/secciones/ranuras.js`, y `tests/secciones.test.js` comprueba que cada ranura tenga su componente.

## 2. Qué recibe tu componente

| Página | Propiedades |
|---|---|
| `/producto/:id` | `producto` (objeto del contrato de A: `id`, `nombre`, `precio`, `moneda`, ...), `config`, `navegar` |
| `/seguimiento/:pedidoId` | `pedidoId` (ya validado: `^[A-Za-z0-9._~-]{1,64}$`), `config`, `navegar` |

- `config.<servicio>` es la URL base de tu API (`pedidos`, `inventario`, `pagos`, `despacho`, `notificaciones`). **No uses `VITE_*` ni escribas URL a mano.**
- `navegar('/seguimiento/' + id)` cambia de página sin recargar. Para construir rutas usa `construir('seguimiento', { pedidoId })` de `src/comun/rutas.js`.
- La ranura `producto.compra` solo se muestra cuando el catálogo entregó un precio válido. Tu sección nunca recibe un precio inventado.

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
- **Célula B, al crear un pedido:** después del `202`, llama a `recordar(pedidoId)` de `src/comun/misPedidos.js` y navega a `construir('seguimiento', { pedidoId })`. Así el código queda en «Mis pedidos» (solo en el navegador del cliente; no hay sesión ni listado de pedidos en el contrato). El seguimiento solo acepta un `pedidoId` con formato UUID.

## 4. Reglas

1. Solo tocas tu carpeta. Si cambias `registro.jsx`, cambia únicamente la línea de tu ranura.
2. Si tu sección falla al renderizar, la ranura muestra «Sección no disponible» y el resto de la página sigue funcionando. Igual, maneja tus errores.
3. Sin estilos en línea (`style={...}`): la CSP los bloquea. Agrega clases con el prefijo de tu carpeta (`.b-pedidos-...`) en un `.css` que importes desde tu `index.jsx`.
4. Nada de secretos en el frontend.
5. Antes del PR: `npm run lint`, `npm test` y `npm run build`.

## 5. ¿Necesitas una ranura o ruta nueva?

Abre un PR o un issue para la célula A con: nombre de la ranura, página, propiedades que necesitas y por qué. A agrega la línea en `ranuras.js` y `registro.jsx`, con su prueba (ADR A-0002).
