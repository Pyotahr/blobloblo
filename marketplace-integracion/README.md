# Integración · Mercado Común · UTEM

Punto de entrada del sistema. Revisar [enunciado y rúbricas](ENUNCIADO.md).

## Arranque local

Clonar los siete repositorios en carpetas hermanas conservando sus nombres. Instalar Docker y Compose. En esta carpeta copiar `.env.example` a `.env`, reemplazar los valores ficticios y ejecutar `docker compose up --build -d`. Frontend: http://localhost:8080. Salud de servicios: http://localhost:8081/healthz a http://localhost:8085/healthz. Administración RabbitMQ solo local: http://localhost:15672.

Estado: base técnica, sin compra integrada ni conexiones de negocio. PostgreSQL y RabbitMQ tienen volúmenes; los servicios aún no los utilizan. El profesor definió PostgreSQL administrado en Supabase para el componente SQL; los parámetros sin contraseña y la separación por responsabilidad se documentan en el enunciado. El PostgreSQL local de este Compose es una referencia de arranque: aún se debe adaptar la configuración de los servicios a Supabase para la entrega. El componente NoSQL y los esquemas/roles finales se acuerdan y preparan; no están provisionados por esta documentación. Los puertos publicados se limitan al computador local; no es un alojamiento público.

Verificar configuración: `docker compose config --quiet`. Logs: `docker compose logs`. Detener sin borrar datos: `docker compose down`. No usar `down -v` salvo que se quiera borrar datos conscientemente. Registrar revisiones exactas en `versiones.json` antes de cada hito. Para revertir, recuperar esas revisiones y reconstruir; revisar antes compatibilidad de datos.

## Responsabilidades

Profesor: base y permisos. Cada célula: servicio, aporte React, incorporación a Compose, contratos y pruebas. Enlace por célula y revisión por una célula afectada para cambios comunes. Sin BFF ni ambiente QA separado. El frontend consulta APIs directamente.

## Pipeline de integración

Seguridad de secretos, lint YAML, validación Compose y SAST con Semgrep Community Edition. Grype analiza las imágenes externas de PostgreSQL y RabbitMQ. No existe una imagen de aplicación propia ni un endpoint para ejecutar DAST en este repositorio: los seis repositorios de aplicaciones hacen build, scan image y DAST sobre sus imágenes.

[Política y reportes de seguridad](docs/SEGURIDAD.md). No requiere cuenta ni token de un servicio de análisis. Las ejecuciones privadas consumen la cuota de GitHub Actions. Los hallazgos reales bloquean el control correspondiente.

El Dockerfile auxiliar de validación se conserva como herramienta opcional; no es un servicio HTTP, no forma parte de Compose y no se usa en el pipeline vigente. La validación de configuración se ejecuta directamente con Python y Compose.

## Base SQL provista

Usar los parámetros de la sección «Conexión SQL provista por el profesor» del [enunciado vigente](ENUNCIADO.md). La contraseña se entrega por privado y se configura fuera de Git; nunca va en React ni en variables `VITE_`. Esta actualización documental no cambia Compose ni conecta automáticamente los servicios: Go sigue exponiendo únicamente su salud técnica. Verificar conectividad y TLS antes de integrar.
