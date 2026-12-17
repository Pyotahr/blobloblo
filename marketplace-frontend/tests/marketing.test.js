import test from 'node:test'
import assert from 'node:assert/strict'
import * as marketing from '../src/comun/marketing.js'
import { ANUNCIOS, destacadosDelDia, siguiente } from '../src/comun/marketing.js'
import { readdirSync, readFileSync, statSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

test('el carrusel avanza y retrocede en círculo', () => {
  assert.equal(siguiente(0, 3), 1)
  assert.equal(siguiente(2, 3), 0)
  assert.equal(siguiente(0, 3, -1), 2)
  assert.equal(siguiente(5, 0), 0)
  assert.ok(ANUNCIOS.length >= 1)
})

test('la vitrina no ofrece cuotas, envío gratis, contadores de ventas ni cuenta regresiva', () => {
  for (const f of ['valorCuota', 'tieneEnvioGratis', 'faltaParaEnvioGratis', 'avanceVitrina', 'restanteDelDia']) assert.equal(marketing[f], undefined, f)
  const textos = ANUNCIOS.map((a) => a.texto).join(' ')
  assert.doesNotMatch(textos, /cuota|gratis|[Úú]ltimas unidades|\d+ d[ií]as/i)
})

test('destacados del día: estables en el día y solo con precio válido', () => {
  const ps = Array.from({ length: 40 }, (_, i) => ({ id: `p-${i}`, precio: i === 3 ? 0 : 1000 + i }))
  const dia = new Date(2026, 11, 16, 10)
  const a = destacadosDelDia(ps, dia, 10)
  assert.equal(a.length, 10)
  assert.deepEqual(a, destacadosDelDia(ps, new Date(2026, 11, 16, 23), 10))
  assert.ok(!a.some((p) => p.id === 'p-3'))
})

// Lo que el Hito 1 no asigna a ninguna célula no aparece en el sitio (lo agrega la célula dueña o no existe).
test('el sitio no promete nada que el Hito 1 no asigne a una célula', () => {
  const raiz = fileURLToPath(new URL('../src/', import.meta.url))
  const archivos = []
  const recorrer = (d) => { for (const n of readdirSync(d)) { const r = join(d, n); if (statSync(r).isDirectory()) recorrer(r); else if (/\.jsx?$/.test(n)) archivos.push(r) } }
  recorrer(raiz)
  const prohibido = /Compra Protegida|Env[ií]os a todo Chile|Medios de pago|Elige c[oó]mo pagar|D[eé]bito|Cr[eé]dito|Prepago|Transferencia|devoluci[oó]n|devoluciones|reembolso|[Gg]arant[ií]a legal|IVA incluido|Especificaciones del producto|Env[ií]o y ofertas|lunes a s[aá]bado|de principio a fin/
  for (const f of archivos) {
    const codigo = readFileSync(f, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\{\/\*)/.test(l)).join('\n')
    assert.doesNotMatch(codigo, prohibido, f)
  }
  for (const quitado of ['comun/notificaciones.js', 'secciones/a-catalogo/Beneficios.jsx']) assert.ok(!existsSync(join(raiz, quitado)), quitado)
})

test('filtros en la URL: omite vacíos y el orden por defecto', async () => {
  const { conFiltros } = await import('../src/comun/consulta.js')
  assert.equal(conFiltros({}, {}), '/')
  assert.equal(conFiltros({ q: 'polera', orden: 'destacados' }, { categoria: 'Vestuario' }), '/?q=polera&categoria=Vestuario')
  assert.equal(conFiltros({ q: 'x', min: '1000' }, { q: '', min: null, max: 5000 }), '/?max=5000')
  assert.equal(conFiltros({ categoria: 'Hogar y cocina' }, { orden: 'precio-asc' }), '/?categoria=Hogar+y+cocina&orden=precio-asc')
})
