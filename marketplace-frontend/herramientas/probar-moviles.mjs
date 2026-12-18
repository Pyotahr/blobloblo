// Prueba el frontend en formatos móviles con Chrome sin ventana (protocolo DevTools, sin dependencias).
//
// Uso:    npm run test:moviles                      (sitio en http://localhost:8080, catálogo en marcha)
//         node herramientas/probar-moviles.mjs [--url http://localhost:5173] [--capturas carpeta]
// Chrome: se busca en las rutas habituales; otra ruta con CHROME=/ruta/al/chrome.
// Salida: una línea por formato y código 1 si algo falla. Emula pantalla y toques; no reemplaza un
//         teléfono real (Safari de iOS no se prueba aquí).
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const FORMATOS = [
  ['320x568 teléfono pequeño', 320, 568, 2],
  ['360x640 Android básico', 360, 640, 3],
  ['375x667 iPhone SE', 375, 667, 2],
  ['390x844 iPhone', 390, 844, 3],
  ['412x915 Android grande', 412, 915, 2.6],
  ['844x390 teléfono horizontal', 844, 390, 3],
  ['768x1024 tableta', 768, 1024, 2],
]
const PEDIDO = '3f2b8c1e-5a4d-4c6b-9e7f-1a2b3c4d5e6f'
const RUTAS = ['/', '/?categoria=Calzado', '/?q=zzzz', '/producto/p-020', '/producto/p-999', '/compra/p-020', '/seguimiento', `/seguimiento/${PEDIDO}`, '/como-comprar', '/ayuda', '/no-existe']

const opcion = (nombre, defecto) => { const i = process.argv.indexOf(nombre); return i > 0 ? process.argv[i + 1] : defecto }
const BASE = opcion('--url', 'http://localhost:8080').replace(/\/$/, '')
const CAPTURAS = opcion('--capturas', null)
const espera = (ms) => new Promise((r) => setTimeout(r, ms))

const chrome = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((r) => r && existsSync(r))
if (!chrome) { console.error('No se encontró Chrome. Indica su ruta con CHROME=...'); process.exit(2) }

/* global document, getComputedStyle */
// Corre dentro de la página: devuelve los problemas de la pantalla actual.
function revisar(ancho) {
  const p = []
  const nombre = (e) => `${e.tagName.toLowerCase()}${typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0] : ''} «${(e.getAttribute('aria-label') || e.textContent || e.placeholder || '').trim().slice(0, 30)}»`
  const visible = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.closest('.oculto,.saltar') }
  const recortado = (e) => { for (let a = e.parentElement; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible') return true; return false }
  if (document.documentElement.scrollWidth > ancho) p.push(`la página mide ${document.documentElement.scrollWidth}px de ancho`)
  for (const e of document.body.querySelectorAll('*')) {
    if (!visible(e)) continue
    const r = e.getBoundingClientRect()
    if ((r.right > ancho + 1 || r.left < -1) && !recortado(e)) p.push(`se sale de la pantalla: ${nombre(e)}`)
  }
  for (const e of document.querySelectorAll('a[href],button,input,select,textarea,summary')) {
    if (!visible(e)) continue
    const r = (e.matches('input') && e.closest('label') || e).getBoundingClientRect()
    const enTexto = e.matches('a') && getComputedStyle(e).display === 'inline' && e.closest('p,li,dd') && e.closest('p,li,dd').textContent.trim() !== e.textContent.trim()
    if (!enTexto && (r.width < 24 || r.height < 24)) p.push(`difícil de tocar (${Math.round(r.width)}x${Math.round(r.height)}): ${nombre(e)}`)
    if (e.matches('input,select,textarea') && parseFloat(getComputedStyle(e).fontSize) < 16) p.push(`letra de ${getComputedStyle(e).fontSize}, iOS hace zoom al tocar: ${nombre(e)}`)
  }
  for (const i of document.images) if (i.complete && !i.naturalWidth) p.push(`imagen rota: ${i.getAttribute('src')}`)
  if (!document.querySelector('main')?.textContent.trim()) p.push('contenido vacío')
  return [...new Set(p)]
}

const perfil = mkdtempSync(join(tmpdir(), 'moviles-'))
const proceso = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${perfil}`, '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] })
let fallas = 0
try {
  const puerto = await new Promise((ok, mal) => {
    let t = ''
    proceso.stderr.on('data', (d) => { const m = (t += d).match(/ws:\/\/[^:]+:(\d+)\//); if (m) ok(m[1]) })
    proceso.on('exit', () => mal(new Error('Chrome se cerró al iniciar')))
    setTimeout(() => mal(new Error('Chrome no respondió')), 20000).unref()
  })
  const pestana = (await (await fetch(`http://127.0.0.1:${puerto}/json`)).json()).find((x) => x.type === 'page')
  const ws = new WebSocket(pestana.webSocketDebuggerUrl)
  await new Promise((ok, mal) => { ws.onopen = ok; ws.onerror = mal })
  const pendientes = new Map()
  const errores = []
  let n = 0
  ws.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (m.method === 'Runtime.exceptionThrown') errores.push(m.params.exceptionDetails.exception?.description?.split('\n')[0] ?? 'error de JavaScript')
    const f = pendientes.get(m.id)
    if (f) { pendientes.delete(m.id); m.error ? f.mal(new Error(m.error.message)) : f.ok(m.result) }
  }
  const cdp = (method, params = {}) => new Promise((ok, mal) => { pendientes.set(++n, { ok, mal }); ws.send(JSON.stringify({ id: n, method, params })) })
  const evaluar = async (codigo) => {
    const r = await cdp('Runtime.evaluate', { expression: codigo, returnByValue: true, awaitPromise: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? codigo)
    return r.result.value
  }
  const hasta = async (codigo, ms = 6000) => { for (const fin = Date.now() + ms; Date.now() < fin; await espera(80)) if (await evaluar(codigo).catch(() => false)) return true; return false }
  const ir = async (ruta) => {
    await evaluar('window.__anterior = true')
    await cdp('Page.navigate', { url: BASE + ruta })
    if (!(await hasta(`!window.__anterior && document.readyState === 'complete' && !!document.querySelector('main')?.textContent.trim() && !document.querySelector('.fantasma')`))) throw new Error(`${ruta} no terminó de cargar`)
    await espera(250)
  }
  // Toca el centro del elemento como un dedo; falla si otro elemento lo tapa.
  const tocar = async (selector, texto = '') => {
    const punto = await evaluar(`(() => { const e = [...document.querySelectorAll(${JSON.stringify(selector)})].find((x) => x.checkVisibility() && x.textContent.includes(${JSON.stringify(texto)})); if (!e) return null
      e.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, t = document.elementFromPoint(x, y); return { x, y, libre: e.contains(t) } })()`)
    if (!punto) throw new Error(`no está visible ${selector} ${texto}`)
    if (!punto.libre) throw new Error(`otro elemento tapa ${selector} ${texto}`)
    await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: punto.x, y: punto.y }] })
    await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await espera(200)
  }
  const exigir = async (codigo, mensaje) => { if (!(await hasta(codigo, 3000))) throw new Error(mensaje) }

  for (const d of ['Page', 'Runtime', 'Network']) await cdp(`${d}.enable`)
  await cdp('Emulation.setTouchEmulationEnabled', { enabled: true })
  if (CAPTURAS) mkdirSync(CAPTURAS, { recursive: true })

  for (const [formato, ancho, alto, escala] of FORMATOS) {
    const problemas = []
    errores.length = 0
    await cdp('Emulation.setDeviceMetricsOverride', { width: ancho, height: alto, deviceScaleFactor: escala, mobile: true })
    const mirar = async (donde) => { for (const x of await evaluar(`(${revisar})(${ancho})`)) problemas.push(`${donde}: ${x}`) }
    const captura = async (nombre) => {
      if (!CAPTURAS) return
      const { data } = await cdp('Page.captureScreenshot', { format: 'png' })
      writeFileSync(join(CAPTURAS, `${ancho}x${alto}-${nombre}.png`), Buffer.from(data, 'base64'))
    }
    const paso = async (nombre, fn) => { try { await fn(); await mirar(nombre); await captura(nombre.replace(/\W+/g, '-')) } catch (e) { problemas.push(`${nombre}: ${e.message}`); await captura('falla-' + nombre.replace(/\W+/g, '-')) } }

    for (const [i, ruta] of RUTAS.entries()) await paso(`ruta ${i} ${ruta.slice(0, 22)}`, () => ir(ruta))

    await paso('menu categorias', async () => {
      await ir('/')
      await tocar('.categorias-boton')
      await exigir(`!!document.querySelector('#menu-categorias')`, 'el menú no abre')
      await exigir(`(() => { const e = document.querySelector('#menu-categorias'), r = e.getBoundingClientRect(); for (let y = r.top + 12; y < Math.min(r.bottom - 12, innerHeight); y += 8) if (!e.contains(document.elementFromPoint(r.x + r.width / 2, y))) return false; return true })()`, 'otro elemento tapa el menú')
    })
    await paso('elegir categoria', async () => {
      await tocar('.categorias-opcion', 'Calzado')
      await exigir(`new URLSearchParams(location.search).get('categoria') === 'Calzado' && !document.querySelector('#menu-categorias')`, 'no filtra o el menú queda abierto')
    })
    await paso('buscar', async () => {
      await ir('/')
      await tocar('.buscador-cabecera input')
      await cdp('Input.insertText', { text: 'mochila' })
      await exigir(`document.querySelector('#titulo-catalogo')?.textContent.includes('mochila')`, 'la búsqueda no filtra')
    })
    await paso('filtro de precio', async () => {
      await ir('/')
      if (await evaluar(`document.querySelector('.lateral-menu').checkVisibility()`)) await tocar('.lateral-menu')
      await tocar('.rango', 'Hasta $10.000')
      await exigir(`new URLSearchParams(location.search).get('max') === '10000'`, 'el rango no se aplica')
    })
    await paso('abrir producto y galeria', async () => {
      await ir('/?q=oxford')
      await tocar('main a', 'Ver producto')
      await exigir(`location.pathname === '/producto/p-020' && !!document.querySelector('.galeria-siguiente')`, 'no abre la ficha')
      const antes = await evaluar(`document.querySelector('.galeria-principal img').src`)
      await tocar('.galeria-siguiente')
      await exigir(`document.querySelector('.galeria-principal img').src !== ${JSON.stringify(antes)}`, 'la galería no avanza')
    })
    await paso('comprar', async () => {
      await ir('/producto/p-020')
      await tocar('.boton-comprar', 'Comprar')
      await exigir(`location.pathname === '/compra/p-020' && document.querySelectorAll('.compra-pasos .paso').length === 5`, 'el botón no abre la pantalla de compra con sus cinco pasos')
    })
    await paso('campana', async () => { await ir('/'); await tocar('.campana-boton'); await exigir(`!!document.querySelector('#panel-compras')`, 'el panel no abre') })
    await paso('seguimiento', async () => {
      await ir('/seguimiento')
      await exigir(`document.querySelectorAll('.paso').length === 4`, 'faltan las cuatro secciones sin código')
      await tocar('.codigo-pedido input')
      await cdp('Input.insertText', { text: PEDIDO })
      await exigir(`location.pathname === '/seguimiento/${PEDIDO}'`, 'el código no abre el seguimiento')
    })
    await paso('modal del pie', async () => { await ir('/ayuda'); await tocar('footer button', 'Sobre este sitio'); await exigir(`!!document.querySelector('dialog[open]')`, 'el modal no abre') })
    await paso('catalogo caido', async () => {
      await cdp('Network.setBlockedURLs', { urls: ['*/api/v1/productos*'] })
      try { await ir('/'); await exigir(`document.querySelector('main').textContent.includes('no disponible')`, 'no avisa que el servicio no está disponible') } finally { await cdp('Network.setBlockedURLs', { urls: [] }) }
    })
    for (const e of new Set(errores)) problemas.push(`JavaScript: ${e}`)
    fallas += problemas.length
    console.log(`${problemas.length ? '✖' : '✔'} ${formato}: ${RUTAS.length} rutas y 10 acciones${problemas.length ? `, ${problemas.length} problemas` : ''}`)
    for (const x of problemas) console.log('    ' + x)
  }
  await cdp('Browser.close').catch(() => {})
} catch (e) { console.error(e.message); fallas++ } finally {
  proceso.kill()
  await espera(800)
  try { rmSync(perfil, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }) } catch { /* Windows puede retener el perfil unos segundos */ }
}
console.log(fallas ? `\n${fallas} problemas` : '\nTodos los formatos pasan')
process.exit(fallas ? 1 : 0)
