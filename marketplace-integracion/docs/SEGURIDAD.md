# Análisis de seguridad gratuito

No requiere cuenta Sonar, token ni licencia de pago. Las herramientas se ejecutan en el runner. GitHub Actions privado sigue sujeto a su cuota de uso: gratuito no significa cómputo ilimitado.

| Control | Herramienta | Resultado |
|---|---|---|
| Secretos en historial | Gitleaks CLI open source | Bloquea secretos detectados; salida redactada. |
| Dependencias | govulncheck en Go; npm audit en React | Bloquea vulnerabilidades según la herramienta; npm usa umbral high. |
| SAST: análisis estático del código sin ejecutarlo | Semgrep Community Edition, reglas públicas p/default | Hallazgos bloquean; reporte JSON descargable en el artefacto sast. Métricas desactivadas; las reglas se descargan del registro público, sin enviar el código para analizarlo en un SaaS. |
| Imágenes | Grype | Bloquea vulnerabilidades high/critical. No se silencian hallazgos para obtener un estado verde. |

## Aplicabilidad en integración

Este repositorio no entrega una aplicación HTTP ni una imagen propia. Por ello no se agrega un build o DAST ficticio: se valida Compose y se analizan las imágenes externas PostgreSQL y RabbitMQ. Cada servicio y el frontend construyen su propia imagen y ejecutan su DAST en su repositorio. Semgrep analiza los scripts y archivos soportados de integración.

Si una imagen externa contiene vulnerabilidades high/critical, la etapa falla y debe revisarse/actualizarse la referencia; que el archivo Compose sea válido no demuestra que sus imágenes sean seguras.

## Fuentes y límites

- Semgrep CE: https://docs.semgrep.dev/getting-started/quickstart-ce
- ZAP Baseline: https://www.zaproxy.org/docs/docker/baseline-scan/
- Grype: https://github.com/anchore/scan-action

Los controles no prueban ausencia de vulnerabilidades ni sustituyen los contratos, las pruebas de negocio o la explicación del equipo. Los escáneres son gratuitos; la infraestructura del runner y las descargas tienen sus propios límites.
