# Mercado Común · Célula A (borrador de trabajo)

Monorepo de trabajo de la célula A para el Hito 2. Contiene tres carpetas, importadas con su historial desde `Mercado-comun-Borrador`:

| Carpeta | Repo original | Qué es |
|---|---|---|
| `servicio-catalogo/` | `servicio-catalogo` | API de productos y precios (Go) |
| `marketplace-frontend/` | `marketplace-frontend` | Frontend común (React + servidor Go) |
| `marketplace-integracion/` | `marketplace-integracion` | Compose, contratos, ADR y evidencias |

El CI vive en `.github/workflows/` y corre un workflow por carpeta, filtrado por `paths`. En la fase 6, cada carpeta vuelve a su repo original mediante `git subtree split` en la rama `hito2/integracion`.
