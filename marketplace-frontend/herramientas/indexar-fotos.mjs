// Genera public/productos/indice.json a partir de public/productos/{id}/NN.ext.
// Corre solo antes de `npm run dev` y `npm run build`; a mano: `npm run fotos`.
// Producto nuevo = carpeta con su id (p. ej. p-011) y fotos 01, 02, 03 (jpg, jpeg, png, webp o avif).
import { readdirSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const ID_VALIDO = /^[a-z0-9][a-z0-9-]{0,63}$/
export const FOTO_VALIDA = /^\d{2}\.(jpe?g|png|webp|avif)$/i

// indexar(dir) -> { [id]: ['/productos/id/01.webp', ...] } ordenado por número de foto.
export function indexar(dir) {
  const indice = {}
  for (const id of readdirSync(dir).sort()) {
    if (!ID_VALIDO.test(id) || !statSync(join(dir, id)).isDirectory()) continue
    const fotos = readdirSync(join(dir, id)).filter((f) => FOTO_VALIDA.test(f)).sort()
    if (fotos.length) indice[id] = fotos.map((f) => `/productos/${id}/${f}`)
  }
  return indice
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = fileURLToPath(new URL('../public/productos', import.meta.url))
  const indice = indexar(dir)
  writeFileSync(join(dir, 'indice.json'), JSON.stringify(indice, null, 2) + '\n')
  console.log(`indice.json: ${Object.keys(indice).length} productos con fotos`)
}
