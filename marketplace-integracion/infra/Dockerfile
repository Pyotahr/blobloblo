# Imagen oficial de infraestructura (PostgreSQL o RabbitMQ) con busybox corregido.
# Mismo servicio y misma versión: solo se actualizan los paquetes de Alpine que Grype reporta
# (CVE-2026-38753 y CVE-2026-38755, corregidas en busybox 1.38.0-r13:
# https://secdb.alpinelinux.org/v3.25/main.json). La construcción falla si no se consigue esa versión.
# Cuando las imágenes oficiales ya traigan r13 o posterior, este archivo se puede eliminar.
ARG BASE=postgres:17-alpine
FROM ${BASE}
RUN apk add --no-cache --upgrade "busybox>=1.38.0-r13" "busybox-binsh>=1.38.0-r13" "ssl_client>=1.38.0-r13"
