# Mercado Común · Célula A (borrador de trabajo)

Monorepo de trabajo de la célula A para el Hito 2. Contiene tres carpetas, importadas con su historial desde `Mercado-comun-Borrador`:

| Carpeta | Repo original | Qué es |
|---|---|---|
| `servicio-catalogo/` | `servicio-catalogo` | API de productos y precios (Go) |
| `marketplace-frontend/` | `marketplace-frontend` | Frontend común (React + servidor Go) |
| `marketplace-integracion/` | `marketplace-integracion` | Compose, contratos, ADR y evidencias |

El CI vive en `.github/workflows/` y corre un workflow por carpeta, filtrado por `paths`. En la fase 6, cada carpeta vuelve a su repo original mediante `git subtree split` en la rama `hito2/integracion`.

## Correr el programa

Requisitos: Git y Docker Desktop abierto, con los puertos 8080 y 8081 libres. No hace falta instalar Node, Go ni PostgreSQL, ni crear un `.env`.

```
git clone -b celula-a/matriz-120-y-seguimiento https://github.com/Pyotahr/blobloblo.git
cd blobloblo/marketplace-integracion
docker compose -f compose.local-marketing.yaml up -d --build
```

| Dirección | Qué es |
|---|---|
| http://localhost:8080 | Sitio |
| http://localhost:8080/seguimiento | Seguimiento del pedido |
| http://localhost:8081/api/v1/productos | API del catálogo (120 productos) |

- Detener: `docker compose -f compose.local-marketing.yaml down`.
- Si cambias código, repite el comando `up -d --build`.
- Las secciones de B, C, D y E aparecen como «pendiente de implementar». Cada célula programa la suya según la [guía](marketplace-frontend/docs/COMO-AGREGAR-TU-SECCION.md).
