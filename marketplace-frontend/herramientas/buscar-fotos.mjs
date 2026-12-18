// Descarga hasta 3 fotos por producto desde Falabella y las deja en public/productos/{id}/01..03.webp.
// Mismo objetivo que el método manual: ficha real de una tienda chilena, fotos 01 portada, 02 y 03
// en el orden del carrusel. La búsqueda de Falabella ya trae ese orden (mediaUrls _01, _02, _03).
//
// Uso:   node herramientas/buscar-fotos.mjs <ruta/al/003_*.sql> [--forzar] [--solo p-004,p-005]
// Salida: public/productos/{id}/NN.webp y herramientas/fotos-manifiesto.json (fuente de cada foto
//         y marca "revisar" cuando el título de la ficha comparte menos de 2 palabras con el nombre).
// No usa cookies ni credenciales: solo páginas públicas de búsqueda.
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36'
const PARALELO = 2 // con 3 Falabella empezó a responder 403
const INTENTOS = 3
const ESPERA_MS = 20000
const STOP = new Set(['de', 'la', 'el', 'los', 'las', 'para', 'con', 'y', 'en', 'l', 'cm', 'ml', 'x', 'un', 'una', 'por', 'set'])

export const leerCatalogo = (sql) =>
  [...sql.matchAll(/\('(p-\d+)',\s*'([^']+)'/g)].map((m) => ({ id: m[1], nombre: m[2] }))

const normalizar = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
const palabras = (t) => new Set(normalizar(t).split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w)))

// Palabras del nombre del catálogo que aparecen en el título de la ficha (tolera plural simple).
export function coincidencia(nombre, titulo) {
  const t = palabras(titulo)
  return [...palabras(nombre)].filter((w) => t.has(w) || t.has(w.replace(/e?s$/, '')) || t.has(w + 's')).length
}

// Elige entre los 3 primeros resultados no patrocinados el que más coincide; empate = el primero.
export function elegir(nombre, resultados) {
  const candidatos = resultados.filter((r) => !r.isSponsored && r.mediaUrls?.length).slice(0, 3)
  let mejor = null
  for (const r of candidatos) {
    const puntaje = coincidencia(nombre, r.displayName || '')
    if (!mejor || puntaje > mejor.puntaje) mejor = { titulo: r.displayName, url: r.url, fotos: r.mediaUrls.slice(0, 3), puntaje }
  }
  return mejor
}

async function conReintentos(fn) {
  let error
  for (let i = 0; i < INTENTOS; i++) {
    try { return await fn() } catch (e) { error = e; await new Promise((r) => setTimeout(r, 1500 * (i + 1))) }
  }
  throw error
}

async function buscarFalabella(nombre) {
  return conReintentos(async () => {
    const r = await fetch('https://www.falabella.com/falabella-cl/search?Ntt=' + encodeURIComponent(nombre), {
      headers: { 'user-agent': UA }, signal: AbortSignal.timeout(ESPERA_MS),
    })
    if (!r.ok) throw new Error('HTTP ' + r.status)
    const m = (await r.text()).match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)
    if (!m) throw new Error('sin datos incrustados')
    return JSON.parse(m[1])?.props?.pageProps?.results || []
  })
}

const EXTENSION = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/avif': 'avif' }

// Descarga una foto y la guarda como <base>.<ext> según el tipo que entregue la tienda.
async function bajar(url, base) {
  return conReintentos(async () => {
    const r = await fetch(url, {
      headers: { 'user-agent': UA, accept: 'image/webp,image/avif,image/*;q=0.8' },
      signal: AbortSignal.timeout(ESPERA_MS),
    })
    const ext = EXTENSION[(r.headers.get('content-type') || '').split(';')[0].trim()]
    if (!r.ok || !ext) throw new Error(`HTTP ${r.status} ${r.headers.get('content-type')}`)
    const archivo = `${base}.${ext}`
    return { archivo, datos: Buffer.from(await r.arrayBuffer()) }
  })
}

async function procesar(p, dirFotos, forzar) {
  const dir = join(dirFotos, p.id)
  if (!forzar && existsSync(dir) && readdirSync(dir).some((f) => /^01\./.test(f))) return { ...p, estado: 'ya tenía fotos' }
  // Si Falabella redirige la búsqueda a una ficha, responde 403: queda en el manifiesto para revisar a mano.
  const elegido = elegir(p.nombre, await buscarFalabella(p.nombre))
  if (!elegido) return { ...p, estado: 'sin resultados', revisar: true }
  const fotos = []
  for (const [i, url] of elegido.fotos.entries()) {
    try { fotos.push({ ...(await bajar(url, String(i + 1).padStart(2, '0'))), url }) } catch { break } // conserva el orden 01, 02, 03
  }
  if (!fotos.length) return { ...p, estado: 'descarga fallida', revisar: true }
  rmSync(dir, { recursive: true, force: true }) // solo se reemplaza cuando ya hay fotos nuevas
  mkdirSync(dir, { recursive: true })
  for (const f of fotos) writeFileSync(join(dir, f.archivo), f.datos)
  for (const f of fotos) delete f.datos
  return { ...p, estado: 'ok', tienda: 'Falabella', ficha: elegido.url, titulo: elegido.titulo, puntaje: elegido.puntaje, fotos, revisar: elegido.puntaje < 2 }
}

async function main() {
  const args = process.argv.slice(2)
  const sql = args.find((a) => !a.startsWith('--') && a.endsWith('.sql'))
  if (!sql) { console.error('Falta la ruta al .sql del catálogo'); process.exit(2) }
  const forzar = args.includes('--forzar')
  const soloArg = args[args.indexOf('--solo') + 1]
  const solo = args.includes('--solo') ? new Set(soloArg.split(',')) : null
  const dirFotos = fileURLToPath(new URL('../public/productos', import.meta.url))
  const rutaManifiesto = fileURLToPath(new URL('./fotos-manifiesto.json', import.meta.url))
  const manifiesto = existsSync(rutaManifiesto) ? JSON.parse(readFileSync(rutaManifiesto, 'utf8')) : {}

  const cola = leerCatalogo(readFileSync(sql, 'utf8')).filter((p) => !solo || solo.has(p.id))
  const t0 = Date.now()
  let i = 0
  await Promise.all(Array.from({ length: PARALELO }, async () => {
    while (i < cola.length) {
      const p = cola[i++]
      let r
      try { r = await procesar(p, dirFotos, forzar) } catch (e) { r = { ...p, estado: 'error: ' + e.message, revisar: true } }
      if (r.estado !== 'ya tenía fotos') manifiesto[p.id] = r
      console.log(`${p.id} ${r.estado}${r.fotos ? ` (${r.fotos.length} fotos, puntaje ${r.puntaje})` : ''}${r.revisar ? ' REVISAR' : ''}`)
    }
  }))
  const ordenado = Object.fromEntries(Object.entries(manifiesto).sort(([a], [b]) => a.localeCompare(b, 'es', { numeric: true })))
  writeFileSync(rutaManifiesto, JSON.stringify(ordenado, null, 2) + '\n')
  const v = Object.values(ordenado)
  console.log(`\n${cola.length} productos en ${((Date.now() - t0) / 1000).toFixed(0)} s · ok ${v.filter((x) => x.estado === 'ok').length} · revisar ${v.filter((x) => x.revisar).length}`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
