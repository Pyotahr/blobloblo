# Análisis de seguridad gratuito

No requiere cuenta Sonar, token ni licencia de pago. Las herramientas se ejecutan en el runner. GitHub Actions privado sigue sujeto a su cuota de uso: gratuito no significa cómputo ilimitado.

| Control | Herramienta | Resultado |
|---|---|---|
| Secretos en historial | Gitleaks CLI open source | Bloquea secretos detectados; salida redactada. |
| Dependencias | govulncheck en Go; npm audit en React | Bloquea vulnerabilidades según la herramienta; npm usa umbral high. |
| SAST: análisis estático del código sin ejecutarlo | Semgrep Community Edition, reglas públicas p/default | Hallazgos bloquean; reporte JSON descargable en el artefacto sast. Métricas desactivadas; las reglas se descargan del registro público, sin enviar el código para analizarlo en un SaaS. |
| Imágenes | Grype | Bloquea vulnerabilidades high/critical. No se silencian hallazgos para obtener un estado verde. |
| DAST: análisis dinámico sobre la aplicación ejecutándose | OWASP ZAP Baseline | Prueba la misma imagen construida, en red temporal. Reportes HTML y JSON en el artefacto dast. |

## Alcance y política DAST

ZAP Baseline realiza rastreo y análisis pasivo de respuestas: no es una prueba de penetración activa completa. Inicialmente analiza `/health`, único endpoint implementado por la base docente. Al implementar APIs y navegación, el equipo debe ampliar los objetivos según los contratos y agregar pruebas de API autenticadas cuando correspondan; un análisis de salud no acredita seguridad de todos los endpoints.

`.zap/rules.tsv` convierte en FAIL las exposiciones de cookies, cabeceras y datos allí identificadas. FAIL y errores del scanner bloquean. Las demás advertencias se conservan en reportes; `-I` evita bloquear únicamente por esas advertencias y NO ignora FAIL ni errores. Toda excepción nueva requiere razón, evidencia y revisión; no desactivar reglas para ocultar un problema.

### Ampliación de la célula A

La célula A amplió el DAST a la API que publica, siguiendo el párrafo anterior:

- El contenedor se levanta con un PostgreSQL efímero del propio runner y las migraciones 001–003, de modo que ZAP ataca el adaptador SQL real y no el repositorio en memoria. Antes de analizar se comprueba que `/ready` responde y que hay 100 productos.
- Además del análisis base, `zap-api-scan.py` importa `contrato/openapi.yaml` y hace un análisis **activo** de `GET /api/v1/productos`, `GET /api/v1/productos/{id}`, `/health` y `/ready`. Los reportes son `api-report.html` y `api-report.json`, en el mismo artefacto `dast`.
- `.zap/rules-api.tsv` convierte en FAIL las inyecciones (SQL, comandos, XSS, SSI y plantillas), el path traversal y la inclusión remota. Una respuesta 5xx queda como advertencia porque 503 es la respuesta acordada en el contrato ante una base caída o lenta.
- Al terminar se comprueba que el servicio sigue listo, que sigue habiendo 100 productos y que p-001 vale 9990. El paso también resume cuántas respuestas dio el servicio por estado.

Resultado del 13-dic-2026 ([run 49096632737](https://github.com/Pyotahr/blobloblo/actions/runs/49096632737)): 7 URL importadas del contrato y 136 probadas, `FAIL-NEW: 0`, `PASS: 118`. Hubo una advertencia de riesgo bajo, 90004 (falta `Cross-Origin-Resource-Policy`), que queda abierta porque el frontend consume la API por CORS desde otro origen. El servicio respondió `{200: 79, 400: 3, 404: 287, 405: 12}`, sin ningún 5xx, y los datos no cambiaron.

DAST se ejecuta únicamente contra el contenedor temporal del mismo workflow. No apunta a sistemas externos ni al equipo del profesor. No requiere una URL pública ni un segundo ambiente permanente.

## Fuentes y límites

- Semgrep CE: https://docs.semgrep.dev/getting-started/quickstart-ce
- ZAP Baseline: https://www.zaproxy.org/docs/docker/baseline-scan/
- ZAP API Scan: https://www.zaproxy.org/docs/docker/api-scan/
- Grype: https://github.com/anchore/scan-action

Los controles no prueban ausencia de vulnerabilidades ni sustituyen los contratos, las pruebas de negocio o la explicación del equipo. Los escáneres son gratuitos; la infraestructura del runner y las descargas tienen sus propios límites.
