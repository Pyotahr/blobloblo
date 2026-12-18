// Canal entre la pantalla de compra y la campana de la cabecera (ambas de la célula A).
// Lo dispara la pantalla de compra cuando B informa el 202 con alCrearPedido(pedidoId) (ADR A-0004;
// antes lo llamaba B directamente). La campana nunca inventa una compra: sin pedido creado por B, está vacía.
// El 202 significa pedido CREADO; la confirmación (CONFIRMADO o CANCELADO) se ve en el seguimiento.
import { esPedidoId } from './pedidoId.js'

const CLAVE = 'mercado-comun.compras-sesion'
const MAXIMO = 10
const canal = new EventTarget()

function almacen(storage) {
  try { return storage ?? globalThis.sessionStorage ?? null } catch { return null }
}

function valido(a) {
  return a && esPedidoId(a.pedidoId) && typeof a.nombre === 'string' && a.nombre.trim() !== ''
}

// comprasGuardadas: avisos de esta sesión del navegador (sessionStorage, como la clave de compra de B).
export function comprasGuardadas(storage) {
  const s = almacen(storage)
  if (!s) return []
  try {
    const datos = JSON.parse(s.getItem(CLAVE) ?? '[]')
    return Array.isArray(datos) ? datos.filter(valido).slice(0, MAXIMO) : []
  } catch { return [] }
}

// agregar pone el aviso primero y no repite un pedidoId (un reintento con la misma clave devuelve el mismo pedido).
export function agregar(lista, aviso) {
  return [aviso, ...lista.filter((a) => a.pedidoId !== aviso.pedidoId)].slice(0, MAXIMO)
}

// avisarCompra: la llama la pantalla de compra (A) al recibir alCrearPedido de B. B ya no necesita llamarla.
// avisarCompra({ pedidoId, nombre: producto.nombre }) → true si el aviso es válido.
export function avisarCompra({ pedidoId, nombre } = {}, storage) {
  const aviso = { pedidoId: typeof pedidoId === 'string' ? pedidoId.trim().toLowerCase() : pedidoId, nombre: typeof nombre === 'string' ? nombre.trim().slice(0, 120) : nombre, en: new Date().toISOString() }
  if (!valido(aviso)) return false
  const s = almacen(storage)
  if (s) { try { s.setItem(CLAVE, JSON.stringify(agregar(comprasGuardadas(s), aviso))) } catch { /* sin espacio o modo privado */ } }
  canal.dispatchEvent(new CustomEvent('compra', { detail: aviso }))
  return true
}

// escucharCompras: lo usa la campana (A). Devuelve la función para dejar de escuchar.
export function escucharCompras(fn) {
  const h = (e) => fn(e.detail)
  canal.addEventListener('compra', h)
  return () => canal.removeEventListener('compra', h)
}
