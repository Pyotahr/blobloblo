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

ZAP Baseline realiza rastreo y análisis pasivo de respuestas: no es una prueba de penetración activa completa. Inicialmente analiza `/healthz`, único endpoint implementado por la base docente. Al implementar APIs y navegación, el equipo debe ampliar los objetivos según los contratos y agregar pruebas de API autenticadas cuando correspondan; un análisis de salud no acredita seguridad de todos los endpoints.

`.zap/rules.tsv` convierte en FAIL las exposiciones de cookies, cabeceras y datos allí identificadas. FAIL y errores del scanner bloquean. Las demás advertencias se conservan en reportes; `-I` evita bloquear únicamente por esas advertencias y NO ignora FAIL ni errores. Toda excepción nueva requiere razón, evidencia y revisión; no desactivar reglas para ocultar un problema.

DAST se ejecuta únicamente contra el contenedor temporal del mismo workflow. No apunta a sistemas externos ni al equipo del profesor. No requiere una URL pública ni un segundo ambiente permanente.

## Fuentes y límites

- Semgrep CE: https://docs.semgrep.dev/getting-started/quickstart-ce
- ZAP Baseline: https://www.zaproxy.org/docs/docker/baseline-scan/
- Grype: https://github.com/anchore/scan-action

Los controles no prueban ausencia de vulnerabilidades ni sustituyen los contratos, las pruebas de negocio o la explicación del equipo. Los escáneres son gratuitos; la infraestructura del runner y las descargas tienen sus propios límites.
