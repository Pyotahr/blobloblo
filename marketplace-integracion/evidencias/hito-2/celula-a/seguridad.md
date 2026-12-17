# Reportes de seguridad de la célula A · Hito 2

Resumen de los análisis automáticos que corren en el CI de `servicio-catalogo`, `marketplace-frontend` y `marketplace-integracion`, con su alcance, resultado y tratamiento. Los artefactos de GitHub Actions vencen a los 7 días; por eso las copias de los reportes están en [`reportes/`](reportes/). De ZAP se guarda solo el JSON: el HTML contiene enlaces `http://` a rutas probadas que Semgrep marca como hallazgos, aunque el reporte no es código.

## Ejecuciones analizadas

| Repositorio | Run | Rama y commit | Fecha (UTC) |
|---|---|---|---|
| `servicio-catalogo` | [49096632737](https://github.com/Pyotahr/blobloblo/actions/runs/49096632737) | `celula-a/zap-productos` · `72a7746` | 13-dic-2026 10:09 |
| `marketplace-frontend` | [49092245943](https://github.com/Pyotahr/blobloblo/actions/runs/49092245943) | `celula-a/cobertura-85` · `11737d8` | 13-dic-2026 09:22 |
| `marketplace-integracion` | [49097996040](https://github.com/Pyotahr/blobloblo/actions/runs/49097996040) | `celula-a/matriz-hito2` · `c7546c2` | 13-dic-2026 10:24 |

El commit posterior del catálogo (`7157ef5`) solo cambia `docs/SEGURIDAD.md`.

## Resultados

| Herramienta | Alcance | Resultado | Tratamiento | Copia |
|---|---|---|---|---|
| gitleaks 8.30.1 | Historial completo de Git, con `--redact` | Catálogo, frontend e integración: «no leaks found» | Ninguno. Las credenciales de Supabase viven solo en `.env` y `certs/`, ambos excluidos por `.gitignore` | [catálogo](reportes/catalogo/registro-ci-run-49096632737.txt) · [frontend](reportes/frontend/registro-ci-run-49092245943.txt) |
| govulncheck 1.10.0 | Catálogo: `./...`. Frontend: `./server` | «No vulnerabilities found.» en ambos | Ninguno | mismos registros |
| `npm audit --audit-level=high` | Dependencias npm del frontend | «found 0 vulnerabilities» | Ninguno. Los PRs de dependabot no se fusionan antes de la demo (eslint 10 rompe el lint de la base docente) | [frontend](reportes/frontend/registro-ci-run-49092245943.txt) |
| Semgrep CE 1.187.0, `p/default` (SAST) | Catálogo: 27 archivos. Frontend: 43. Integración: 29, incluidos `escenarios.sh` y `compose.escenarios.yaml` | 0 hallazgos en los tres | Un error de análisis en el catálogo: Semgrep no pudo leer `contrato/openapi.yaml` (línea 221) y lo omitió. Es la copia sin cambios del contrato v4, un archivo de datos y no código; no se modifica para no romper su sha256. Durante el trabajo, Semgrep bloqueó un `curl … \| python3` en el CI (regla `gha-curl-pipe-shell`) y se corrigió guardando antes la respuesta en un archivo | [catálogo](reportes/catalogo/semgrep.json) · [frontend](reportes/frontend/semgrep.json) · [integración](reportes/integracion/semgrep.json) |
| Grype 0.122.1, umbral `high` | Imagen construida en el CI (`app:ci`), la misma que se publicaría | Catálogo: 0 coincidencias en 7 paquetes. Frontend: 0 en 1 paquete | Ninguno. Ambas imágenes parten de `scratch` y solo contienen el binario Go (y los certificados raíz en el catálogo), por eso el inventario es tan pequeño | registros del CI |
| Grype 0.122.1, umbral `high` | Imágenes de infraestructura de la base docente: `postgres:17-alpine` y `rabbitmq:4-management-alpine` | Falla en ambas: CVE-2026-38753, CVE-2026-38754 y CVE-2026-38755 (severidad alta) en `busybox`, `busybox-binsh` y `ssl_client` 1.38.0-r9 de Alpine 3.25. EPSS entre 0,1 % y 0,2 %. El mismo job ya fallaba en `main` el 12-dic (run [48922993025](https://github.com/Pyotahr/blobloblo/actions/runs/48922993025)) | No es código ni imagen de A. El job queda en rojo a propósito y no se baja el umbral. Mitigación: PostgreSQL solo se publica en `127.0.0.1`. Acción pendiente: fijar el digest de `postgres:17-alpine` cuando Alpine publique la versión corregida de busybox (deuda de la fase 8) | [grype-infra-run-49097996040.txt](reportes/integracion/grype-infra-run-49097996040.txt) |
| OWASP ZAP 2.17.0, base (pasivo) | Catálogo: `http://dast-target:8080/health`. Frontend: la aplicación servida | Sin fallas de las reglas bloqueantes (`.zap/rules.tsv`). Alertas de riesgo bajo: catálogo 90004 (falta `Cross-Origin-Resource-Policy`, 1 instancia); frontend 90004 (faltan `Cross-Origin-Embedder-Policy`, `Cross-Origin-Opener-Policy` y `Cross-Origin-Resource-Policy`) y 10063 (falta `Permissions-Policy`, 2 instancias). Informativas: 10049 y 10109 | Se aceptan para el Hito 2: no hay cookies ni sesión, y las respuestas ya llevan `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Cache-Control: no-store` y CSP. Agregar esas cabeceras es deuda de la fase 8 | [catálogo](reportes/catalogo/zap-base.json) · [frontend](reportes/frontend/zap-base.json) |
| OWASP ZAP 2.17.0, análisis activo de la API | `zap-api-scan.py` con `contrato/openapi.yaml`: 7 URL importadas y 136 probadas en el catálogo, con PostgreSQL efímero y migraciones 001 a 003 | `FAIL-NEW: 0`, `PASS: 118`. Abiertas: 90004 (riesgo bajo, 4 instancias) y las informativas 100000 (118 respuestas 4xx esperadas, como 404 y 400) y 10049. El servicio respondió `{200: 79, 400: 3, 404: 287, 405: 12}`, sin 5xx, y tras el análisis seguía con 100 productos y p-001 = 9990 | 90004 se acepta con el mismo fundamento que en el análisis base. Las reglas activas de inyección SQL, XSS, path traversal y ejecución de comandos están marcadas como bloqueantes en `.zap/rules-api.tsv` y ninguna se activó | [zap-api.json](reportes/catalogo/zap-api.json) |

## Actualización del 17-dic-2026: busybox en PostgreSQL y RabbitMQ

| Tema | Detalle |
|---|---|
| Qué cambió | Compose y el CI usan [`infra/Dockerfile`](../../../infra/Dockerfile): la misma imagen oficial, con `busybox`, `busybox-binsh` y `ssl_client` actualizados a 1.38.0-r13 |
| Corregidas | CVE-2026-38753 y CVE-2026-38755, según la [base de seguridad de Alpine 3.25](https://secdb.alpinelinux.org/v3.25/main.json) |
| Excepción temporal | Grype (base del 17-dic) todavía informa CVE-2026-38755 en r13. [`.grype.yaml`](../../../.grype.yaml) la omite solo en esa versión exacta |
| Relación con la política | `docs/SEGURIDAD.md` pide no silenciar hallazgos para obtener un estado verde. Aquí el paquete ya está corregido y el umbral `high` no cambia, pero la excepción debe contar con el visto bueno del profesor antes de llevarla al repositorio común |
| Comprobación | Con Grype 0.122.1, ambas imágenes corregidas pasan y `postgres:17-alpine` sin corregir sigue fallando con la misma configuración. Las pruebas del catálogo pasan contra el PostgreSQL corregido y RabbitMQ responde `ping` |
| Cuándo quitarla | Cuando Grype deje de informar el CVE en r13. Si las imágenes oficiales ya traen r13 o posterior, también se elimina `infra/` |

## Fuera del alcance

- Supabase: no se analiza, porque es un servicio administrado y compartido. Las pruebas automáticas no escriben en él.
- Secciones de B, C, D y E del frontend: hoy son marcadores `Pendiente` sin llamadas propias.
- Autenticación: el catálogo es de lectura pública según el contrato v4.
