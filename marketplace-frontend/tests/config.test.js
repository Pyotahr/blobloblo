import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validarConfig, cargarConfig, servicios } from '../src/comun/config.js'

const valida = JSON.parse(readFileSync(new URL('../public/config.json', import.meta.url), 'utf8'))

test('public/config.json trae las seis URL acordadas (acuerdos §2)', () => {
  const c = validarConfig(valida)
  assert.deepEqual(Object.keys(c), servicios)
  assert.equal(c.catalogo, 'http://localhost:8081')
  assert.equal(c.notificaciones, 'http://localhost:8086')
  assert.ok(Object.isFrozen(c))
})

test('rechaza configuraciones inseguras o incompletas', () => {
  assert.throws(() => validarConfig(null))
  assert.throws(() => validarConfig([]))
  assert.throws(() => validarConfig({ ...valida, pagos: undefined }))
  assert.throws(() => validarConfig({ ...valida, pagos: 'javascript:alert(1)' }))
  assert.throws(() => validarConfig({ ...valida, pagos: 'http://usuario:clave@localhost:8084' }))
  assert.equal(validarConfig({ ...valida, catalogo: 'http://10.0.0.5:8081/' }).catalogo, 'http://10.0.0.5:8081')
})

test('cargarConfig pide sin caché, reintenta tras un fallo y memoriza el éxito', async () => {
  let llamadas = 0
  const falla = async () => { llamadas++; return { ok: false, status: 404 } }
  await assert.rejects(cargarConfig(falla), /404/)
  const ok = async (url, op) => { llamadas++; assert.equal(op.cache, 'no-store'); return { ok: true, json: async () => valida } }
  const c1 = await cargarConfig(ok)
  const c2 = await cargarConfig(ok)
  assert.equal(c1, c2)
  assert.equal(llamadas, 2)
})
