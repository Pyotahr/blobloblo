import test from 'node:test'
import assert from 'node:assert/strict'
import { esPedidoId, leer, recordar, olvidar, olvidarTodos, MAXIMO } from '../src/comun/misPedidos.js'

// Almacenamiento falso con la misma interfaz que localStorage.
function falso() {
  const datos = new Map()
  return { getItem: (k) => (datos.has(k) ? datos.get(k) : null), setItem: (k, v) => datos.set(k, String(v)) }
}
const A = '7c9e6679-7425-40de-944b-e07fc1f90ae7'
const B = '1b4e28ba-2fa1-11d2-883f-0016d3cca427'

test('solo un UUID es un código de pedido válido', () => {
  assert.equal(esPedidoId(A), true)
  for (const x of ['dkd', 'p-001', '', undefined, `${A}x`, '7c9e6679742540de944be07fc1f90ae7']) assert.equal(esPedidoId(x), false, String(x))
})

test('recordar guarda el más reciente primero, sin duplicados, e ignora códigos inválidos', () => {
  const s = falso()
  recordar(A, s); recordar(B, s); recordar(A.toUpperCase(), s); recordar('dkd', s)
  assert.deepEqual(leer(s).map((x) => x.pedidoId), [A, B])
})

test('olvidar uno o todos', () => {
  const s = falso()
  recordar(A, s); recordar(B, s)
  assert.deepEqual(olvidar(A, s).map((x) => x.pedidoId), [B])
  assert.deepEqual(olvidarTodos(s), [])
  assert.deepEqual(leer(s), [])
})

test('tope de pedidos guardados y datos dañados no rompen la página', () => {
  const s = falso()
  for (let i = 0; i < MAXIMO + 5; i++) recordar(`00000000-0000-4000-8000-${String(i).padStart(12, '0')}`, s)
  assert.equal(leer(s).length, MAXIMO)
  const d = falso(); d.setItem('mercado-comun.mis-pedidos', '{no es json')
  assert.deepEqual(leer(d), [])
  assert.deepEqual(leer(null), [])
})
