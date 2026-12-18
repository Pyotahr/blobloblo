import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { indexar } from '../herramientas/indexar-fotos.mjs'

test('indexa por id, en orden, y descarta archivos y carpetas que no cumplen el formato', () => {
  const dir = mkdtempSync(join(tmpdir(), 'fotos-'))
  try {
    mkdirSync(join(dir, 'p-011'))
    for (const f of ['02.jpg', '01.webp', 'nota.txt', '3.png']) writeFileSync(join(dir, 'p-011', f), '')
    mkdirSync(join(dir, 'p-012'))
    mkdirSync(join(dir, 'Con Espacios'))
    writeFileSync(join(dir, 'Con Espacios', '01.jpg'), '')
    writeFileSync(join(dir, 'indice.json'), '{}')
    assert.deepEqual(indexar(dir), { 'p-011': ['/productos/p-011/01.webp', '/productos/p-011/02.jpg'] })
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('cada carpeta de public/productos tiene su foto 01 y como máximo 3 fotos', () => {
  const indice = indexar(fileURLToPath(new URL('../public/productos', import.meta.url)))
  for (const [id, fotos] of Object.entries(indice)) {
    assert.match(fotos[0], /\/01\.\w+$/, `${id}: falta la foto 01`)
    assert.ok(fotos.length <= 3, `${id}: más de 3 fotos`)
  }
})
