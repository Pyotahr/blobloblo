-- 002: datos iniciales compartidos con C (mismos id y precios). No pisa cambios posteriores.
INSERT INTO {{esquema}}.productos (id, nombre, descripcion, precio, moneda, actualizado_en) VALUES
    ('p-001', 'Botella deportiva', 'Botella 750 ml',          9990, 'CLP', '2026-12-05T12:00:00Z'),
    ('p-002', 'Polera técnica',    'Polera de secado rápido', 14990, 'CLP', '2026-12-05T12:00:00Z'),
    ('p-003', 'Gorro de lana',     'Gorro térmico',            5990, 'CLP', '2026-12-05T12:00:00Z')
ON CONFLICT (id) DO NOTHING;
