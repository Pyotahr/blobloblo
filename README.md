# Frontend React · Mercado Común

Base docente React y Vite, con tres pantallas vacías identificadas como pendientes. No simula compras exitosas ni llama contratos todavía no acordados.

Node.js 24: `npm ci`, `npm run dev`. Verificar: `npm run lint`, `npm test`, `npm run build`.

A mantiene estructura y navegación; cada célula implementa su aporte según el enunciado en marketplace-integracion. Las variables VITE_ son públicas y se incorporan al construir: cambiar `.env` después de construir no cambia las URLs del navegador. Para acceso remoto, configurar URLs accesibles desde ese navegador antes del build. Acordar CORS por servicio.

## Pipeline

Seguridad de secretos y dependencias, lint/pruebas, SAST con Semgrep Community Edition, build Docker, scan de la misma imagen con Grype y DAST con OWASP ZAP Baseline en contenedor temporal. Requiere aprobar seguridad, lint y SAST antes de construir. No requiere cuenta ni token para análisis. No publica imágenes ni realiza un despliegue permanente.

[Política, alcance y reportes de seguridad](docs/SEGURIDAD.md). Las capacidades de negocio y su cobertura de pruebas siguen a cargo de las células.

La imagen sirve los archivos React mediante un servidor Go mínimo con recursos incrustados; no agrega un BFF ni reglas de negocio. El runtime final no necesita nginx ni paquetes del sistema operativo.
