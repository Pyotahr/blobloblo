import test from 'node:test'
import assert from 'node:assert/strict'
import { resolver, construir } from '../src/comun/rutas.js'

test('resuelve las rutas acordadas en el C4 (F4)', () => {
  assert.deepEqual(resolver('/'), { id: 'catalogo', params: {} })
  assert.deepEqual(resolver('/producto/p-001'), { id: 'producto', params: { id: 'p-001' } })
  assert.deepEqual(resolver('/seguimiento/7f3c9a10-2b4e-4d61-9a0f-1c2d3e4f5a6b'), { id: 'seguimiento', params: { pedidoId: '7f3c9a10-2b4e-4d61-9a0f-1c2d3e4f5a6b' } })
  assert.deepEqual(resolver('/producto/p-001/'), { id: 'producto', params: { id: 'p-001' } })
  assert.deepEqual(resolver('/producto/p-001?x=1#y'), { id: 'producto', params: { id: 'p-001' } })
})

test('rutas desconocidas o parámetros peligrosos van a no-encontrada', () => {
  for (const r of ['/nada', '/producto', '/producto/a/b', '/producto/%3Cscript%3E', '/producto/%E0%A4%A', '/seguimiento/a%20b']) {
    assert.equal(resolver(r).id, 'no-encontrada', r)
  }
  assert.equal(resolver('').id, 'catalogo')
})

test('construir codifica parámetros y rechaza ids desconocidos', () => {
  assert.equal(construir('producto', { id: 'p-001' }), '/producto/p-001')
  assert.equal(construir('seguimiento', { pedidoId: 'a b' }), '/seguimiento/a%20b')
  assert.equal(construir('catalogo'), '/')
  assert.throws(() => construir('x'))
})

test('páginas informativas de la barra lateral', () => {
  assert.deepEqual(resolver('/como-comprar'), { id: 'como-comprar', params: {} })
  assert.equal(resolver('/acerca').id, 'no-encontrada')
  assert.equal(resolver('/mis-pedidos').id, 'no-encontrada')
  assert.deepEqual(resolver('/seguimiento'), { id: 'buscar-pedido', params: {} })
  assert.deepEqual(resolver('/seguimiento/'), { id: 'buscar-pedido', params: {} })
  assert.equal(construir('buscar-pedido'), '/seguimiento')
  assert.equal(construir('como-comprar'), '/como-comprar')
  assert.equal(resolver('/como-comprar/x').id, 'no-encontrada')
})

test('solo existe la ayuda; sin páginas que el Hito 1 no asigna a ninguna célula', () => {
  assert.deepEqual(resolver('/ayuda'), { id: 'ayuda', params: {} })
  for (const id of ['medios-de-pago', 'envios', 'compra-protegida', 'devoluciones', 'legal/terminos']) {
    assert.equal(resolver(`/${id}`).id, 'no-encontrada', id)
  }
})
