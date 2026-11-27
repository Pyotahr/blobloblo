import test from 'node:test'
import assert from 'node:assert/strict'
import { pages } from '../src/pages.js'

test('el alcance docente ofrece catálogo, compra y seguimiento con destinos únicos', () => {
  assert.deepEqual(pages.map((page) => page.id), ['catalogo', 'compra', 'seguimiento'])
  assert.equal(new Set(pages.map((page) => page.id)).size, pages.length)
})
