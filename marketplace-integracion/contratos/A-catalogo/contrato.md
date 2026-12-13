# Contrato de Catálogo v1

Especificación OpenAPI: [`openapi.yaml`](openapi.yaml) (en esta misma carpeta).

**Versión:** 1.0.0-rc.2 (propuesta unificada). **Estado:** contrato de A ajustado a los [acuerdos comunes](../00-acuerdos-comunes.md); pendiente de ratificar por B y el frontend. Cambios respecto del borrador de A: precio mínimo 1 (regla 10 del [registro](../01-registro-de-cambios.md)) y datos iniciales compartidos con C (regla 13).

## 1. Proveedor y consumidores

| Rol | Quién | Para qué usa el contrato |
|---|---|---|
| Proveedor | Célula A, servicio de Catálogo (`servicio-catalogo`, Go) | Publica los productos y su precio vigente |
| Consumidor | Frontend del marketplace (React) | Muestra el listado de productos y el detalle de cada uno |
| Consumidor | Célula B, servicio de Pedidos | Consulta el precio de un producto al crear un pedido y guarda una copia de ese precio |

## 2. Versión

`v1`, incluida en la ruta (`/api/v1/...`).

## 3. Operaciones y significado

| Operación | Significado | Respuestas |
|---|---|---|
| `GET /api/v1/productos` | Devuelve la lista completa de productos con su precio vigente. Sin paginación en el prototipo. | 200, 503 |
| `GET /api/v1/productos/{id}` | Devuelve un producto y su precio vigente. Es la operación que usa Pedidos. | 200, 400, 404, 503 |
| `GET /health` | Indica que el proceso está vivo. No revisa la base de datos. | 200 |
| `GET /ready` | Indica que el servicio está listo para atender: además comprueba la conexión a la base de datos. Docker Compose lo usa como healthcheck. | 200, 503 |

## 4. Campos, tipos y obligatoriedad

Formato JSON, nombres en `camelCase`.

**Producto**

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `id` | texto | Sí | Identificador del producto, por ejemplo `p-001`. Solo letras, números y guiones. |
| `nombre` | texto | Sí | Nombre visible del producto. |
| `descripcion` | texto | Sí | Descripción breve. |
| `precio` | entero ≥ 1 | Sí | Precio vigente en pesos chilenos, sin decimales (por ejemplo, `9990` = $9.990). |
| `moneda` | texto | Sí | Código ISO 4217. En el prototipo siempre es `"CLP"`. |
| `actualizadoEn` | fecha y hora (ISO 8601, UTC) | Sí | Momento del último cambio del producto o de su precio. |

`GET /api/v1/productos` responde una lista (arreglo JSON) de productos.

**Error** (formato común para todas las respuestas de error)

| Campo | Tipo | Obligatorio | Descripción |
|---|---|---|---|
| `codigo` | texto | Sí | Código estable para programar contra él: `ID_INVALIDO`, `NO_ENCONTRADO` o `CATALOGO_NO_DISPONIBLE`. |
| `mensaje` | texto | Sí | Explicación legible para personas. |
| `correlationId` | texto | Sí | Mismo valor que el header `X-Correlation-ID` de la solicitud. |

## 5. Ejemplos

**Válido**

```http
GET /api/v1/productos/p-001
X-Correlation-ID: 7f3c9a10-2b4e-4d61-9a0f-1c2d3e4f5a6b
```

```json
200 OK
{
  "id": "p-001",
  "nombre": "Botella deportiva",
  "descripcion": "Botella 750 ml",
  "precio": 9990,
  "moneda": "CLP",
  "actualizadoEn": "2026-12-05T12:00:00Z"
}
```

**Inválido: id con formato incorrecto**

```http
GET /api/v1/productos/@@
```

```json
400 Bad Request
{ "codigo": "ID_INVALIDO", "mensaje": "id con formato inválido", "correlationId": "7f3c9a10-2b4e-4d61-9a0f-1c2d3e4f5a6b" }
```

**Inválido: producto que no existe**

```http
GET /api/v1/productos/p-999
```

```json
404 Not Found
{ "codigo": "NO_ENCONTRADO", "mensaje": "no existe el producto indicado", "correlationId": "7f3c9a10-2b4e-4d61-9a0f-1c2d3e4f5a6b" }
```

**Datos iniciales compartidos con C** (los mismos `id` existen en Inventario):

| `id` | `nombre` | `precio` |
|---|---|---|
| `p-001` | Botella deportiva | 9990 |
| `p-002` | Polera técnica | 14990 |
| `p-003` | Gorro de lana | 5990 |

## 6. Errores y resultados inciertos

| Código HTTP | `codigo` | Cuándo ocurre | Qué debe hacer el consumidor |
|---|---|---|---|
| 400 | `ID_INVALIDO` | El id no cumple el formato | No reintentar: el error es de la solicitud |
| 404 | `NO_ENCONTRADO` | El id tiene formato válido, pero el producto no existe | No reintentar. Pedidos no crea el pedido y responde al frontend `422 PRODUCTO_NO_ENCONTRADO`; el frontend muestra «producto no encontrado» |
| 503 | `CATALOGO_NO_DISPONIBLE` | La base de datos no responde o el catálogo no alcanza a responder dentro de su plazo | Tratar el precio como desconocido: no crear el pedido ni mostrar un precio inventado |

**Sin respuesta (timeout o conexión caída):** el resultado es desconocido y se trata igual que un 503. El consumidor nunca debe asumir un precio por defecto ni reutilizar un precio que no venga de esta respuesta.

## 7. Duplicados, tiempo de espera y reintentos

- **Tiempo de espera:** el catálogo responde en 3 s como máximo o devuelve 503 (corta su acceso a la base a los 2 s). B espera **3,5 s** y el frontend 5 s, de modo que ambos reciben ese 503 en lugar de cortar antes (acuerdos comunes, sección 5).
- **Duplicados:** todas las operaciones son de lectura (`GET`). Repetirlas no cambia nada, así que no necesitan `Idempotency-Key`.
- **Reintentos:** como son lecturas, reintentar es seguro ante 503 o falta de respuesta. Cuántas veces reintentar lo decide cada consumidor según su propio plazo.

## 8. Correlación y trazabilidad

- Cada solicitud puede traer el header `X-Correlation-ID`. Si no viene, el catálogo genera uno.
- El catálogo devuelve el mismo valor en el header de respuesta y en el campo `correlationId` de los errores, y lo registra en sus logs.
- Así una compra se puede seguir desde el frontend, pasando por Pedidos, hasta el catálogo.
- **CORS:** el catálogo acepta llamadas desde el navegador solo desde el origen del frontend.

## 9. Compatibilidad y revisión bilateral

- **Cambio compatible** (se mantiene en v1): agregar campos nuevos u operaciones nuevas. Los consumidores deben ignorar los campos que no conozcan.
- **Cambio incompatible** (obliga a crear `/api/v2`): quitar o renombrar campos, cambiar un tipo o cambiar el significado de un código de error.
  - La v1 se mantiene funcionando mientras los consumidores migran.
  - El cambio necesita la aprobación de la célula B y del responsable del frontend.
- **Revisión:** cada cambio a este contrato se propone por pull request en `marketplace-integracion`, y lo revisan el proveedor (A) y los consumidores (B y frontend).

## 10. Prueba que demuestra el acuerdo

| Prueba | Qué demuestra |
|---|---|
| Validar `openapi.yaml` en editor.swagger.io | La especificación es correcta y coincide con este documento |
| Prueba automática del catálogo con los ejemplos de la sección 5 | Las respuestas 200, 400 y 404 tienen exactamente el formato acordado |
| Prueba conjunta con Pedidos: crear un pedido, cambiar el precio en el catálogo y volver a consultar el pedido | El pedido conserva el precio copiado; un cambio en el catálogo no altera pedidos ya hechos |
| Prueba conjunta con Pedidos: detener el catálogo e intentar crear un pedido | Pedidos recibe 503 o no recibe respuesta, y no crea el pedido ni usa un precio por defecto |

## 11. Especificación OpenAPI completa

Mismo contenido que [`openapi.yaml`](openapi.yaml). Para verlo en Swagger, copiar el bloque y pegarlo en editor.swagger.io.

```yaml
openapi: 3.0.3
info:
  title: Catálogo de productos (Célula A)
  version: 1.0.0-rc.2
  description: |
    Contrato del servicio de Catálogo del marketplace (`servicio-catalogo`, Go).

    - **Proveedor:** Célula A.
    - **Consumidores:** frontend del marketplace (listado y detalle de productos) y Célula B,
      servicio de Pedidos (consulta el precio al crear un pedido y guarda una copia).

    **Estado:** propuesta unificada (ver 00-acuerdos-comunes.md), pendiente de ratificar por B y el frontend.

    **Reglas comunes**
    - Todas las operaciones son de lectura (`GET`): repetirlas no cambia nada y no requieren `Idempotency-Key`.
    - El catálogo responde en 3 s como máximo o devuelve 503. B espera 3,5 s y el frontend 5 s.
      Si un consumidor no recibe respuesta, nunca asume un precio por defecto.
    - Header `X-Correlation-ID` propagado: si no viene, el catálogo genera uno; se devuelve en la respuesta,
      en el campo `correlationId` de los errores y se registra en los logs.
    - CORS habilitado solo para el origen del frontend.
    - Versionado: agregar campos es compatible con v1. Quitar o renombrar campos obliga a `/api/v2`,
      manteniendo v1 durante la migración y con aceptación de la Célula B y del frontend.
servers:
  - url: http://localhost:8081
    description: PROD académico, desde el navegador
  - url: http://servicio-catalogo:8080
    description: PROD académico, desde otros servicios en la red de Compose
tags:
  - name: Productos
    description: Productos y precio vigente
  - name: Salud
    description: Estado del servicio para Docker Compose
paths:
  /api/v1/productos:
    get:
      tags: [Productos]
      operationId: listarProductos
      summary: Lista todos los productos con su precio vigente
      description: Sin paginación en el prototipo.
      parameters:
        - $ref: '#/components/parameters/CorrelationId'
      responses:
        '200':
          description: Lista de productos (puede estar vacía)
          headers:
            X-Correlation-ID:
              $ref: '#/components/headers/CorrelationId'
          content:
            application/json:
              schema:
                type: array
                items:
                  $ref: '#/components/schemas/Producto'
              example:
                - id: p-001
                  nombre: Botella deportiva
                  descripcion: Botella 750 ml
                  precio: 9990
                  moneda: CLP
                  actualizadoEn: '2026-12-05T12:00:00Z'
        '503':
          $ref: '#/components/responses/NoDisponible'
  /api/v1/productos/{id}:
    get:
      tags: [Productos]
      operationId: obtenerProducto
      summary: Obtiene un producto y su precio vigente
      description: Operación que usa la Célula B (Pedidos) para obtener el precio al crear un pedido.
      parameters:
        - $ref: '#/components/parameters/CorrelationId'
        - name: id
          in: path
          required: true
          description: Identificador del producto. Solo letras, números y guiones.
          schema:
            type: string
            pattern: '^[A-Za-z0-9-]{1,40}$'
          example: p-001
      responses:
        '200':
          description: Producto encontrado
          headers:
            X-Correlation-ID:
              $ref: '#/components/headers/CorrelationId'
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Producto'
              example:
                id: p-001
                nombre: Botella deportiva
                descripcion: Botella 750 ml
                precio: 9990
                moneda: CLP
                actualizadoEn: '2026-12-05T12:00:00Z'
        '400':
          description: El id no cumple el formato. No reintentar.
          headers:
            X-Correlation-ID:
              $ref: '#/components/headers/CorrelationId'
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
              example:
                codigo: ID_INVALIDO
                mensaje: id con formato inválido
                correlationId: 7f3c9a10-2b4e-4d61-9a0f-1c2d3e4f5a6b
        '404':
          description: El id es válido, pero el producto no existe. No reintentar.
          headers:
            X-Correlation-ID:
              $ref: '#/components/headers/CorrelationId'
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Error'
              example:
                codigo: NO_ENCONTRADO
                mensaje: no existe el producto indicado
                correlationId: 7f3c9a10-2b4e-4d61-9a0f-1c2d3e4f5a6b
        '503':
          $ref: '#/components/responses/NoDisponible'
  /health:
    get:
      tags: [Salud]
      operationId: health
      summary: Indica que el proceso está vivo
      description: No revisa la base de datos.
      responses:
        '200':
          description: Proceso vivo
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Estado'
              example:
                estado: ok
  /ready:
    get:
      tags: [Salud]
      operationId: ready
      summary: Indica que el servicio está listo para atender
      description: Además comprueba la conexión a la base de datos. Docker Compose lo usa como healthcheck.
      responses:
        '200':
          description: Listo, con conexión a la base de datos
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Estado'
              example:
                estado: listo
        '503':
          description: Sin conexión a la base de datos
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/Estado'
              example:
                estado: no_listo
components:
  parameters:
    CorrelationId:
      name: X-Correlation-ID
      in: header
      required: false
      description: Identificador para seguir una compra entre servicios. Si no viene, el catálogo genera uno.
      schema:
        type: string
      example: 7f3c9a10-2b4e-4d61-9a0f-1c2d3e4f5a6b
  headers:
    CorrelationId:
      description: Mismo valor recibido en la solicitud, o el generado por el catálogo.
      schema:
        type: string
  responses:
    NoDisponible:
      description: |
        La base de datos no responde o el catálogo no alcanza a responder en 3 s.
        El consumidor debe tratar el precio como desconocido: no crear el pedido ni mostrar un precio inventado.
      headers:
        X-Correlation-ID:
          $ref: '#/components/headers/CorrelationId'
      content:
        application/json:
          schema:
            $ref: '#/components/schemas/Error'
          example:
            codigo: CATALOGO_NO_DISPONIBLE
            mensaje: catálogo no disponible, intente más tarde
            correlationId: 7f3c9a10-2b4e-4d61-9a0f-1c2d3e4f5a6b
  schemas:
    Producto:
      type: object
      required: [id, nombre, descripcion, precio, moneda, actualizadoEn]
      properties:
        id:
          type: string
          pattern: '^[A-Za-z0-9-]{1,40}$'
          example: p-001
        nombre:
          type: string
          example: Botella deportiva
        descripcion:
          type: string
          example: Botella 750 ml
        precio:
          type: integer
          format: int64
          minimum: 1
          description: Precio vigente en pesos chilenos, sin decimales (9990 = $9.990).
          example: 9990
        moneda:
          type: string
          enum: [CLP]
          description: Código ISO 4217. En el prototipo siempre es CLP.
        actualizadoEn:
          type: string
          format: date-time
          description: Último cambio del producto o de su precio (UTC).
          example: '2026-12-05T12:00:00Z'
    Error:
      type: object
      required: [codigo, mensaje, correlationId]
      properties:
        codigo:
          type: string
          enum: [ID_INVALIDO, NO_ENCONTRADO, CATALOGO_NO_DISPONIBLE]
        mensaje:
          type: string
        correlationId:
          type: string
    Estado:
      type: object
      required: [estado]
      properties:
        estado:
          type: string
          enum: [ok, listo, no_listo]
```
