// Rutas del frontend sin librería (ADR 0002): History API + coincidencia de patrones.
// Lógica pura para poder probarla con node --test.

export const rutas = [
  { id: 'catalogo', patron: '/', titulo: 'Catálogo' },
  // El id sigue el patrón del contrato de A (openapi.yaml): un id que el catálogo rechazaría con 400 es «no encontrada».
  { id: 'producto', patron: '/producto/:id', titulo: 'Producto', params: { id: /^[A-Za-z0-9-]{1,40}$/ } },
  // Pantalla de compra (ADR A-0004): A pone la página y el botón «Comprar»; B, C, D y E montan sus ranuras.
  // Tras crear el pedido se agrega ?pedido=<uuid> para que recargar no pierda el resultado.
  { id: 'compra', patron: '/compra/:id', titulo: 'Compra', params: { id: /^[A-Za-z0-9-]{1,40}$/ } },
  { id: 'buscar-pedido', patron: '/seguimiento', titulo: 'Seguimiento' },
  { id: 'seguimiento', patron: '/seguimiento/:pedidoId', titulo: 'Seguimiento' },
  // Páginas informativas de la barra lateral (célula A), sin llamadas a APIs.
  { id: 'como-comprar', patron: '/como-comprar', titulo: 'Cómo comprar' },
  // Preguntas frecuentes (célula A): solo respuestas respaldadas por el Hito 1. «Sobre este sitio» es un modal del pie.
  // Sin páginas de envíos, medios de pago, Compra Protegida ni devoluciones: el Hito 1 no las asigna a ninguna célula.
  { id: 'ayuda', patron: '/ayuda', titulo: 'Preguntas frecuentes' },
]

const segmentoSeguro = /^[A-Za-z0-9._~-]{1,64}$/

// resolver devuelve { id, params } o { id: 'no-encontrada', params: {} }.
export function resolver(ruta) {
  const limpia = (ruta || '/').split(/[?#]/)[0].replace(/\/+$/, '') || '/'
  const partes = limpia.split('/').filter(Boolean)
  for (const r of rutas) {
    const esperado = r.patron.split('/').filter(Boolean)
    if (esperado.length !== partes.length) continue
    const params = {}
    let ok = true
    for (let i = 0; i < esperado.length; i++) {
      if (esperado[i].startsWith(':')) {
        let valor
        try { valor = decodeURIComponent(partes[i]) } catch { ok = false; break }
        const nombre = esperado[i].slice(1)
        if (!(r.params?.[nombre] ?? segmentoSeguro).test(valor)) { ok = false; break }
        params[nombre] = valor
      } else if (esperado[i] !== partes[i]) { ok = false; break }
    }
    if (ok) return { id: r.id, params }
  }
  return { id: 'no-encontrada', params: {} }
}

// construir arma una ruta a partir de su id y parámetros (codificados).
export function construir(id, params = {}) {
  const r = rutas.find((x) => x.id === id)
  if (!r) throw new Error(`ruta desconocida: ${id}`)
  return r.patron.replace(/:([A-Za-z]+)/g, (_, k) => encodeURIComponent(params[k] ?? ''))
}
