import test from 'node:test'
import assert from 'node:assert/strict'
import { leerCatalogo, coincidencia, elegir } from '../herramientas/buscar-fotos.mjs'

test('lee id y nombre de las filas del SQL del catálogo', () => {
  const sql = "INSERT INTO x VALUES ('p-004', 'Mochila urbana 25 L', 1),\n('p-005', 'Croquera A4', 2);"
  assert.deepEqual(leerCatalogo(sql), [{ id: 'p-004', nombre: 'Mochila urbana 25 L' }, { id: 'p-005', nombre: 'Croquera A4' }])
})

test('cuenta palabras comunes sin tildes, mayúsculas, conectores ni plural simple', () => {
  assert.equal(coincidencia('Lámpara de pie LED', 'Lampara Pie Led Spiral Negro'), 3)
  assert.equal(coincidencia('Set de destacadores (6)', 'Set 6 Destacador Pasteles'), 1) // «set» y «6» no cuentan
  assert.equal(coincidencia('Audífonos inalámbricos', 'AirPods 5'), 0)
})

test('elige entre los 3 primeros no patrocinados el de mayor coincidencia y como máximo 3 fotos', () => {
  const r = elegir('Mouse inalámbrico', [
    { displayName: 'Mouse inalámbrico patrocinado', isSponsored: true, mediaUrls: ['a'] },
    { displayName: 'Teclado gamer', url: 'u1', mediaUrls: ['b1'] },
    { displayName: 'Mouse Inalámbrico Negro', url: 'u2', mediaUrls: ['c1', 'c2', 'c3', 'c4'] },
    { displayName: 'Sin fotos', mediaUrls: [] },
  ])
  assert.equal(r.url, 'u2')
  assert.deepEqual(r.fotos, ['c1', 'c2', 'c3'])
  assert.equal(r.puntaje, 2)
})

test('sin candidatos válidos devuelve null', () => {
  assert.equal(elegir('x', [{ displayName: 'x', isSponsored: true, mediaUrls: ['a'] }]), null)
})
