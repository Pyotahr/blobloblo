// Cliente HTTP común (ADR del Hito 1): todas las secciones llaman a sus APIs por aquí.
// - Corta a los 5 s (acuerdos §5) y genera X-Correlation-ID por acción.
// - Traduce toda respuesta a un estado de pantalla; nunca inventa un éxito.

export const PLAZO_MS = 5000

export const ESTADOS = Object.freeze({
  EXITO: 'exito', VACIO: 'vacio', ERROR: 'error', NO_DISPONIBLE: 'no_disponible',
})

export function nuevoCorrelationId() {
  return globalThis.crypto.randomUUID()
}

// pedir(baseUrl, ruta, opciones) -> { estado, datos, codigo, status, correlationId, ms }
export async function pedir(baseUrl, ruta, opciones = {}) {
  const {
    method = 'GET', cuerpo, headers = {}, plazoMs = PLAZO_MS,
    correlationId = nuevoCorrelationId(), fetchImpl = globalThis.fetch, signal,
  } = opciones
  const control = new AbortController()
  const corte = setTimeout(() => control.abort(new Error('plazo')), plazoMs)
  const cancelarExterno = () => control.abort(signal.reason)
  signal?.addEventListener('abort', cancelarExterno, { once: true })
  const inicio = Date.now()
  const base = { correlationId, datos: null, codigo: null, status: 0 }
  try {
    const res = await fetchImpl(baseUrl + ruta, {
      method,
      headers: { Accept: 'application/json', 'X-Correlation-ID': correlationId,
        ...(cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
      signal: control.signal,
    })
    const ms = Date.now() - inicio
    const cid = res.headers?.get?.('X-Correlation-ID') || correlationId
    let datos = null
    const texto = await res.text()
    if (texto) { try { datos = JSON.parse(texto) } catch { datos = null } }
    if (res.status >= 500 || res.status === 429) {
      return { ...base, estado: ESTADOS.NO_DISPONIBLE, status: res.status, codigo: datos?.codigo ?? null, correlationId: cid, ms }
    }
    if (!res.ok) {
      return { ...base, estado: ESTADOS.ERROR, status: res.status, codigo: datos?.codigo ?? null, datos, correlationId: cid, ms }
    }
    if (datos === null && texto) {
      return { ...base, estado: ESTADOS.NO_DISPONIBLE, status: res.status, codigo: 'RESPUESTA_INVALIDA', correlationId: cid, ms }
    }
    const vacio = datos === null || (Array.isArray(datos) && datos.length === 0)
    return { ...base, estado: vacio ? ESTADOS.VACIO : ESTADOS.EXITO, status: res.status, datos, correlationId: cid, ms }
  } catch {
    // Timeout, red caída o CORS: el resultado es desconocido y se muestra como no disponible.
    return { ...base, estado: ESTADOS.NO_DISPONIBLE, codigo: control.signal.aborted ? 'PLAZO_AGOTADO' : 'SIN_CONEXION', ms: Date.now() - inicio }
  } finally {
    clearTimeout(corte)
    signal?.removeEventListener('abort', cancelarExterno)
  }
}
