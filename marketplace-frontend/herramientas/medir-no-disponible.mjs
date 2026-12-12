// Mide cuánto tarda el cliente HTTP común en declarar «no disponible» en tres fallas:
// API apagada (puerto cerrado), API colgada (acepta y no responde) y catálogo con la base caída (503).
// Uso: node herramientas/medir-no-disponible.mjs [URL_CATALOGO_CON_BASE_CAIDA]
import net from 'node:net'
import { pedir, ESTADOS } from '../src/comun/http.js'

const puertoLibre = () => new Promise((ok) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => ok(p)) }) })

async function medir(nombre, base, ruta) {
  const inicio = performance.now()
  const r = await pedir(base, ruta)
  const s = ((performance.now() - inicio) / 1000).toFixed(3)
  console.log(`${nombre.padEnd(34)} estado=${r.estado.padEnd(13)} codigo=${String(r.codigo).padEnd(22)} t=${s} s`)
  return r.estado === ESTADOS.NO_DISPONIBLE
}

const cerrado = await puertoLibre()
const colgado = net.createServer(() => {}).listen(0)
await new Promise((ok) => colgado.on('listening', ok))
const resultados = [
  await medir('API apagada (conexión rechazada)', `http://127.0.0.1:${cerrado}`, '/api/v1/productos'),
  await medir('API colgada (sin respuesta)', `http://127.0.0.1:${colgado.address().port}`, '/api/v1/productos'),
]
if (process.argv[2]) resultados.push(await medir('Catálogo con base caída (503)', process.argv[2], '/api/v1/productos'))
colgado.close()
process.exit(resultados.every(Boolean) ? 0 : 1)
