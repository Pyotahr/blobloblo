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
