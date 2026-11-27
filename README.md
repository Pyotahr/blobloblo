# Frontend React · Mercado Común

Base docente React y Vite, con tres pantallas vacías identificadas como pendientes. No simula compras exitosas ni llama contratos todavía no acordados.

Node.js 24: `npm ci`, `npm run dev`. Verificar: `npm run lint`, `npm test`, `npm run build`.

A mantiene estructura y navegación; cada célula implementa su aporte según el enunciado en marketplace-integracion. Las variables VITE_ son públicas y se incorporan al construir: cambiar `.env` después de construir no cambia las URLs del navegador. Para acceso remoto, configurar URLs accesibles desde ese navegador antes del build. Acordar CORS por servicio.

Pipeline: secretos y auditoría npm, lint/pruebas/build, Sonar con Quality Gate, build Docker y scan de imagen con Grype. Sin publicación ni despliegue automático. [Activar Sonar](docs/SONAR.md).
