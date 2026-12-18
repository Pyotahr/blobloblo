# Integración · Mercado Común · UTEM

Punto de entrada del sistema. Revisar [enunciado y rúbricas](ENUNCIADO.md).

## Arranque local

Clonar los siete repositorios en carpetas hermanas conservando sus nombres. Instalar Docker y Compose. En esta carpeta copiar `.env.example` a `.env`, reemplazar los valores ficticios y ejecutar `docker compose up --build -d`. Frontend: http://localhost:8080. Salud de servicios: http://localhost:8081/health a http://localhost:8085/health (acuerdos v4: `/health` reemplaza a `/healthz`; `/ready` comprueba además las dependencias). Administración RabbitMQ solo local: http://localhost:15672.

Estado: base técnica, sin compra integrada ni conexiones de negocio. PostgreSQL y RabbitMQ tienen volúmenes; los servicios aún no los utilizan. El profesor definió PostgreSQL administrado en Supabase para el componente SQL; los parámetros sin contraseña y la separación por responsabilidad se documentan en el enunciado. El PostgreSQL local de este Compose es una referencia de arranque: aún se debe adaptar la configuración de los servicios a Supabase para la entrega. El componente NoSQL y los esquemas/roles finales se acuerdan y preparan; no están provisionados por esta documentación. Los puertos publicados se limitan al computador local; no es un alojamiento público.

Verificar configuración: `docker compose config --quiet`. Logs: `docker compose logs`. Detener sin borrar datos: `docker compose down`. No usar `down -v` salvo que se quiera borrar datos conscientemente. Registrar revisiones exactas en `versiones.json` antes de cada hito. Para revertir, recuperar esas revisiones y reconstruir; revisar antes compatibilidad de datos.

## Responsabilidades

Profesor: base y permisos. Cada célula: servicio, aporte React, incorporación a Compose, contratos y pruebas. Enlace por célula y revisión por una célula afectada para cambios comunes. Sin BFF ni ambiente QA separado. El frontend consulta APIs directamente.

## Pipeline de integración

Seguridad de secretos, lint YAML, validación Compose y SAST con Semgrep Community Edition. Grype analiza las imágenes de PostgreSQL y RabbitMQ que usa Compose (las oficiales con `busybox` corregido en `infra/Dockerfile`). No existe una imagen de aplicación propia ni un endpoint para ejecutar DAST en este repositorio: los seis repositorios de aplicaciones hacen build, scan image y DAST sobre sus imágenes.

[Política y reportes de seguridad](docs/SEGURIDAD.md). No requiere cuenta ni token de un servicio de análisis. Las ejecuciones privadas consumen la cuota de GitHub Actions. Los hallazgos reales bloquean el control correspondiente.

El Dockerfile auxiliar de validación se conserva como herramienta opcional; no es un servicio HTTP, no forma parte de Compose y no se usa en el pipeline vigente. La validación de configuración se ejecuta directamente con Python y Compose.

## Base SQL provista

Usar los parámetros de la sección «Conexión SQL provista por el profesor» del [enunciado vigente](ENUNCIADO.md). La contraseña se entrega por privado y se configura fuera de Git; nunca va en React ni en variables `VITE_`. Esta actualización documental no cambia Compose ni conecta automáticamente los servicios: Go sigue exponiendo únicamente su salud técnica. Verificar conectividad y TLS antes de integrar.

## Célula A · catálogo y frontend

| Paso | Comando o archivo |
|---|---|
| Levantar A con la base local | `docker compose up --build -d postgres servicio-catalogo frontend` |
| Verificar | `docker compose ps` (ambos `healthy`) · `curl localhost:8081/ready` · abrir http://localhost:8080 |
| Supabase | Completar `CATALOGO_PG*` en `.env` (ver `.env.example`) y copiar el certificado a `certs/supabase-ca.crt` |
| Cambiar una URL del frontend | Editar `frontend/config.json` y recargar el navegador (sin rebuild, ADR A-0001) |
| Falla simulada | `CATALOGO_LATENCIA_EXTRA=2500ms docker compose up -d servicio-catalogo`: el catálogo responde 503 en ~2 s |
| Detener y recuperar | `docker compose stop servicio-catalogo` / `docker compose start servicio-catalogo`. Las migraciones son idempotentes |
| Escenarios de la matriz | `bash evidencias/hito-2/celula-a/escenarios.sh` (levanta su propio Compose con una contraseña temporal y no usa Supabase) |

Contrato: [`contratos/A-catalogo/`](contratos/A-catalogo/) (v4 `1.0.0-rc.2`). Decisiones: [A-0001](decisiones/A-0001-servidor-del-frontend.md) servidor del frontend, [A-0002](decisiones/A-0002-estrategia-de-rutas.md) rutas y [A-0003](decisiones/A-0003-sql-escalamiento-y-disponibilidad-del-catalogo.md) SQL, escalamiento y disponibilidad. Evidencias del Hito 2: [matriz de pruebas](evidencias/hito-2/celula-a/matriz.md) y [reportes de seguridad](evidencias/hito-2/celula-a/seguridad.md); las del Hito 1 siguen en `evidencias/celula-a/`.

Estado de la integración de A: catálogo y frontend operan con el PostgreSQL de este Compose. El intercambio con B y C no se ejecutó porque sus servicios no tienen código; el lado de A se comprobó con `servicio-catalogo/herramientas/simular-pedido-b`. La conexión a Supabase no se ejecutó porque falta la credencial.

### Decisiones tomadas durante el desarrollo

Decisiones que la célula A tomó mientras construía el catálogo y el frontend común, con su motivo. El detalle de cada una, los cambios respecto del Hito 1, las limitaciones y el uso de IA están en [decisiones-finales.md](evidencias/hito-2/celula-a/decisiones-finales.md).

| # | Decisión | Por qué | Registro |
|---|---|---|---|
| 1 | Servidor del frontend en Go mínimo, no nginx | Imagen `scratch` sin paquetes que Grype marque, respaldo de rutas y CSP armada con las URL de `config.json`, todo con pruebas en Go | [A-0001](decisiones/A-0001-servidor-del-frontend.md) |
| 2 | URL de las API en `config.json`, leído al ejecutar, no en variables `VITE_` | Cambiar una URL no obliga a reconstruir la imagen y el frontend nunca recibe secretos | [A-0001](decisiones/A-0001-servidor-del-frontend.md) |
| 3 | Rutas con History API, sin librería | Pocas rutas y una dependencia menos frente a `npm audit`, Dependabot y Grype; `resolver` se prueba sin navegador | [A-0002](decisiones/A-0002-estrategia-de-rutas.md) |
| 4 | Catálogo en PostgreSQL (esquema `catalogo`), no NoSQL | Estructura fija con reglas en `CHECK`; el uso de NoSQL del sistema lo cubre E | [A-0003](decisiones/A-0003-sql-escalamiento-y-disponibilidad-del-catalogo.md) |
| 5 | Escalamiento horizontal sin estado, con un pool de 4 conexiones por réplica | El cuello de botella es el límite de conexiones de Supabase, compartido por las cinco células | [A-0003](decisiones/A-0003-sql-escalamiento-y-disponibilidad-del-catalogo.md) |
| 6 | Sin caché (`Cache-Control: no-store`) | B nunca debe recibir un precio viejo, y la latencia medida no lo justifica | A-0001 y A-0003 |
| 7 | Plazos escalonados: núcleo 2 s, servidor 3 s, frontend 5 s | A responde `503 CATALOGO_NO_DISPONIBLE` antes de que B (3,5 s) o el navegador corten. Nunca se inventa un éxito: sin respuesta se muestra «no disponible» | [contrato.md](contratos/A-catalogo/contrato.md) |
| 8 | Salud en `GET /health` y preparación en `GET /ready` | Acuerdos v4. `/ready` comprueba la base y lo usa el healthcheck de Compose | [contrato.md](contratos/A-catalogo/contrato.md) |
| 9 | Frontend organizado en ranuras por célula, con aislamiento de errores | A define dónde va cada sección y cada célula programa la suya. Si una sección falla, solo esa caja muestra «no disponible» | [COMO-AGREGAR-TU-SECCION.md](https://github.com/utem-arquitectura-software-2026/marketplace-frontend/blob/main/docs/COMO-AGREGAR-TU-SECCION.md) |
| 10 | Catálogo de 120 productos; p-001 a p-003 sin cambios | El profesor pidió más de 100 el 13-dic. Los tres primeros son los datos compartidos con C | Migración `003_categorias_y_catalogo_ampliado.sql` |
| 11 | Campo opcional `categoria` en `Producto` | Con 120 productos el frontend necesita filtrar por categoría. Es compatible: quien no lo conoce lo ignora | **Pendiente:** agregarlo a `openapi.yaml` con revisión de B |
| 12 | Errores siempre en JSON: ruta desconocida `404 NO_ENCONTRADO` y método distinto de GET `405 METODO_NO_PERMITIDO`; el frontend valida el id con el mismo patrón del contrato | Ningún consumidor recibe texto plano, y un id que el catálogo rechazaría no llega a la API | **Pendiente:** declarar el 405 en `openapi.yaml` |
| 13 | El servidor del frontend no lista carpetas | Evita exponer el contenido de `/assets/` o `/productos/` | Prueba `TestCarpetasNoSeListan` |
| 14 | Fotos de productos servidas desde el mismo frontend | La CSP sigue en `'self'`. Se tomaron de fichas públicas de una tienda chilena (Falabella), solo para la demo académica; la fuente de cada una está en `herramientas/fotos-manifiesto.json` | `marketplace-frontend/public/productos/` |
| 15 | Diseño adaptado a celulares, comprobado con una prueba propia | El cliente puede recorrer catálogo, compra y seguimiento desde el teléfono | `npm run test:moviles` |
| 16 | Cobertura mínima de 85 % exigida por el CI y DAST ampliado a la API de productos | Pedido del profesor; el DAST inicial sobre salud no cubría la API de negocio | [seguridad.md](evidencias/hito-2/celula-a/seguridad.md) |
| 17 | Pruebas con un PostgreSQL efímero, nunca con Supabase | No hay credencial todavía y las pruebas no deben tocar el PROD compartido | [escenarios.sh](evidencias/hito-2/celula-a/escenarios.sh) |
| 18 | Pantalla de compra propia (`/compra/:id`) con el botón «Comprar» de A. Cambia el Hito 1, donde la compra era una ranura de B dentro de la ficha | El enunciado pide tres pantallas y la compra no tenía la suya. Cada célula llena su paso: C disponibilidad, B pedido y estado, D resultado del pago (el cobro lo pide B en la saga) y E avisos, también en la campana | [A-0004](decisiones/A-0004-pantalla-de-compra.md) |
| 19 | Desarrollo en un repositorio de trabajo y entrega a la organización por PR, conservando los commits de cada integrante | Revisar el trabajo de A completo antes de mezclarlo con los aportes de las otras células | PR de entrega del Hito 2 |
