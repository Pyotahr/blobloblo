-- 001: tabla de productos del catálogo. {{esquema}} se reemplaza por un identificador validado.
CREATE SCHEMA IF NOT EXISTS {{esquema}};

CREATE TABLE IF NOT EXISTS {{esquema}}.productos (
    id             text        PRIMARY KEY CHECK (id ~ '^[A-Za-z0-9-]{1,40}$'),
    nombre         text        NOT NULL CHECK (nombre <> ''),
    descripcion    text        NOT NULL DEFAULT '',
    precio         bigint      NOT NULL CHECK (precio >= 1),
    moneda         char(3)     NOT NULL DEFAULT 'CLP' CHECK (moneda = 'CLP'),
    actualizado_en timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE {{esquema}}.productos IS 'Célula A: productos y precio vigente (contrato v4 1.0.0-rc.2)';
