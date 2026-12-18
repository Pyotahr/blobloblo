import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { agregar, avisarCompra, comprasGuardadas, escucharCompras } from '../src/comun/avisosCompra.js'

function memoria() {
  const m = new Map()
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }
}
const ID = '3f2b6a1e-8c4d-4b7a-9e2f-1a2b3c4d5e6f'

test('la campana recibe el aviso de B con nombre y código, y lo guarda en la sesión', () => {
  const s = memoria()
  const recibidos = []
  const dejar = escucharCompras((a) => recibidos.push(a))
  assert.equal(avisarCompra({ pedidoId: ID.toUpperCase(), nombre: '  Botella deportiva ' }, s), true)
  dejar()
  assert.equal(recibidos.length, 1)
  assert.equal(recibidos[0].pedidoId, ID)
  assert.equal(recibidos[0].nombre, 'Botella deportiva')
  assert.deepEqual(comprasGuardadas(s).map((a) => a.pedidoId), [ID])
})

test('sin pedidoId UUID o sin nombre no hay aviso: la campana nunca inventa una compra', () => {
  const s = memoria()
  let llamado = false
  const dejar = escucharCompras(() => { llamado = true })
  for (const malo of [{}, { pedidoId: 'p-001', nombre: 'X' }, { pedidoId: ID }, { pedidoId: ID, nombre: '   ' }]) assert.equal(avisarCompra(malo, s), false)
  dejar()
  assert.equal(llamado, false)
  assert.deepEqual(comprasGuardadas(s), [])
  s.setItem('mercado-comun.compras-sesion', '{malo')
  assert.deepEqual(comprasGuardadas(s), [])
})

test('un reintento con el mismo pedido no duplica el aviso', () => {
  const a = { pedidoId: ID, nombre: 'A' }
  assert.equal(agregar(agregar([], a), { ...a, nombre: 'A' }).length, 1)
})

test('el aviso sale del 202 de B: la pantalla de compra lo dispara y la campana no llama a ninguna API (A-0004)', () => {
  const leer = (r) => readFileSync(new URL(r, import.meta.url), 'utf8')
  assert.doesNotMatch(leer('../src/comun/Campana.jsx'), /import[^\n]*\bavisarCompra\b|pedir\(|fetch\(/)
  // A solo avisa dentro de alCrearPedido, que B llama tras el 202 con un pedidoId válido.
  const compra = leer('../src/secciones/a-catalogo/PaginaCompra.jsx')
  assert.match(compra, /const alCrearPedido = useCallback\(\(nuevo\) => \{\n\s+if \(!esPedidoId\(nuevo\)\) return false[\s\S]*avisarCompra\(\{ pedidoId: codigo, nombre: producto\.nombre \}\)/)
  assert.equal(compra.match(/avisarCompra\(/g).length, 1)
  assert.match(leer('../src/secciones/b-pedidos/index.jsx'), /llamar a alCrearPedido\(pedidoId\)/)
})
