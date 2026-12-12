import test from 'node:test'
import assert from 'node:assert/strict'
import { pedir, ESTADOS } from '../src/comun/http.js'

const respuesta = (status, cuerpo, cid) => ({
  status, ok: status >= 200 && status < 300,
  headers: { get: (k) => (k === 'X-Correlation-ID' ? cid : null) },
  text: async () => (cuerpo === undefined ? '' : typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)),
})

test('éxito: envía X-Correlation-ID y devuelve los datos', async () => {
  let cabeceras
  const r = await pedir('http://a', '/api/v1/productos/p-001', { fetchImpl: async (url, op) => { cabeceras = op.headers; return respuesta(200, { precio: 9990 }) } })
  assert.equal(r.estado, ESTADOS.EXITO)
  assert.equal(r.datos.precio, 9990)
  assert.match(cabeceras['X-Correlation-ID'], /^[0-9a-f-]{36}$/)
  assert.equal(r.correlationId, cabeceras['X-Correlation-ID'])
})

test('lista vacía es VACIO; 404 es ERROR con su código', async () => {
  assert.equal((await pedir('', '/', { fetchImpl: async () => respuesta(200, []) })).estado, ESTADOS.VACIO)
  const r = await pedir('', '/', { fetchImpl: async () => respuesta(404, { codigo: 'NO_ENCONTRADO' }, 'cid-1') })
  assert.equal(r.estado, ESTADOS.ERROR)
  assert.equal(r.codigo, 'NO_ENCONTRADO')
  assert.equal(r.correlationId, 'cid-1')
})

test('503, 429, red caída y JSON inválido son NO_DISPONIBLE', async () => {
  assert.equal((await pedir('', '/', { fetchImpl: async () => respuesta(503, { codigo: 'CATALOGO_NO_DISPONIBLE' }) })).estado, ESTADOS.NO_DISPONIBLE)
  assert.equal((await pedir('', '/', { fetchImpl: async () => respuesta(429) })).estado, ESTADOS.NO_DISPONIBLE)
  const red = await pedir('', '/', { fetchImpl: async () => { throw new TypeError('Failed to fetch') } })
  assert.equal(red.estado, ESTADOS.NO_DISPONIBLE)
  assert.equal(red.codigo, 'SIN_CONEXION')
  assert.equal((await pedir('', '/', { fetchImpl: async () => respuesta(200, '<html>') })).codigo, 'RESPUESTA_INVALIDA')
})

test('corta en el plazo y lo informa como PLAZO_AGOTADO', async () => {
  const colgado = (url, op) => new Promise((_, rechazar) => op.signal.addEventListener('abort', () => rechazar(op.signal.reason)))
  const inicio = Date.now()
  const r = await pedir('', '/', { fetchImpl: colgado, plazoMs: 50 })
  assert.equal(r.estado, ESTADOS.NO_DISPONIBLE)
  assert.equal(r.codigo, 'PLAZO_AGOTADO')
  assert.ok(Date.now() - inicio < 1000)
})

test('POST envía JSON y respeta la cancelación externa', async () => {
  let op
  await pedir('', '/p', { method: 'POST', cuerpo: { a: 1 }, headers: { 'Idempotency-Key': 'k1' }, fetchImpl: async (u, o) => { op = o; return respuesta(201, { ok: true }) } })
  assert.equal(op.body, '{"a":1}')
  assert.equal(op.headers['Content-Type'], 'application/json')
  assert.equal(op.headers['Idempotency-Key'], 'k1')
  const externo = new AbortController()
  const colgado = (url, o) => new Promise((_, rechazar) => o.signal.addEventListener('abort', () => rechazar(new Error('x'))))
  const p = pedir('', '/', { fetchImpl: colgado, signal: externo.signal })
  externo.abort()
  assert.equal((await p).estado, ESTADOS.NO_DISPONIBLE)
})
