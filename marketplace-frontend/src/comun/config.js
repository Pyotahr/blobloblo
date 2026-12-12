// config.json se lee en tiempo de ejecución (no se incrusta al construir): cambiar una URL
// solo exige editar el archivo montado y recargar la página. Nunca contiene secretos.

export const servicios = ['catalogo', 'pedidos', 'inventario', 'pagos', 'despacho', 'notificaciones']

export function validarConfig(datos) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new Error('config.json no es un objeto')
  const config = {}
  for (const s of servicios) {
    const valor = datos[s]
    let url
    try { url = new URL(valor) } catch { throw new Error(`config.json: URL inválida para ${s}`) }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error(`config.json: protocolo no permitido para ${s}`)
    if (url.username || url.password) throw new Error(`config.json: ${s} no puede incluir credenciales`)
    config[s] = url.origin + url.pathname.replace(/\/+$/, '')
  }
  return Object.freeze(config)
}

let promesa
export function cargarConfig(fetchImpl = globalThis.fetch) {
  if (!promesa) {
    promesa = fetchImpl('/config.json', { cache: 'no-store' })
      .then((r) => { if (!r.ok) throw new Error(`config.json: HTTP ${r.status}`); return r.json() })
      .then(validarConfig)
      .catch((e) => { promesa = undefined; throw e })
  }
  return promesa
}
