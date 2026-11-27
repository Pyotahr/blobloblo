# Integración · Mercado Común · UTEM

Punto de entrada del sistema. Revisar [enunciado y rúbricas](ENUNCIADO.md).

## Arranque local

Clonar los siete repositorios en carpetas hermanas conservando sus nombres. Instalar Docker y Compose. En esta carpeta copiar `.env.example` a `.env`, reemplazar los valores ficticios y ejecutar `docker compose up --build -d`. Frontend: http://localhost:8080. Salud de servicios: http://localhost:8081/healthz a http://localhost:8085/healthz. Administración RabbitMQ solo local: http://localhost:15672.

Estado: base técnica, sin compra integrada ni conexiones de negocio. PostgreSQL y RabbitMQ tienen volúmenes; los servicios aún no los utilizan. No se impone una base de datos común: cada célula define persistencia, bases/usuarios propios y contratos. La base NoSQL y el aislamiento final se acuerdan y completan por el curso. Los puertos publicados se limitan al computador local; no es un alojamiento público.

Verificar configuración: `docker compose config --quiet`. Logs: `docker compose logs`. Detener sin borrar datos: `docker compose down`. No usar `down -v` salvo que se quiera borrar datos conscientemente. Registrar revisiones exactas en `versiones.json` antes de cada hito. Para revertir, recuperar esas revisiones y reconstruir; revisar antes compatibilidad de datos.

## Responsabilidades

Profesor: base y permisos. Cada célula: servicio, aporte React, incorporación a Compose, contratos y pruebas. Enlace por célula y revisión por una célula afectada para cambios comunes. Sin BFF ni ambiente QA separado. El frontend consulta APIs directamente.

## Pipeline de integración

Seguridad de secretos, lint YAML y validación Compose, Sonar de los scripts, build de imagen de validación y scan de esa imagen con Grype. Esta imagen es una herramienta de comprobación, no otro servicio del marketplace. El pipeline NO analiza nuevamente imágenes de servicios ajenos: cada repositorio construye y analiza la suya. Una etapa adicional analiza las imágenes externas de RabbitMQ y PostgreSQL; cualquier cambio de esas referencias debe reflejarse en la matriz de análisis.

Sonar requiere [configuración docente](docs/SONAR.md) y falla explícitamente mientras falte. No se publican imágenes ni se despliega automáticamente. Las ejecuciones privadas consumen la cuota de Actions: revisar uso y presupuestos.
