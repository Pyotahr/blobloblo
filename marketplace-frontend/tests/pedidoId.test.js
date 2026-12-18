import test from 'node:test'
import assert from 'node:assert/strict'
import { esPedidoId } from '../src/comun/pedidoId.js'

const A = '7c9e6679-7425-40de-944b-e07fc1f90ae7'

test('solo un UUID es un código de pedido válido', () => {
  assert.equal(esPedidoId(A), true)
  assert.equal(esPedidoId(` ${A.toUpperCase()} `), true)
  for (const x of ['dkd', 'p-001', '', undefined, `${A}x`, '7c9e6679742540de944be07fc1f90ae7']) assert.equal(esPedidoId(x), false, String(x))
})
