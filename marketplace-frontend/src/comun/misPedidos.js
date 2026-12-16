// «Mis pedidos»: códigos de pedido guardados SOLO en este navegador (localStorage).
// No hay sesión de usuario ni un endpoint que liste pedidos (contrato v4 de B): cada pedido se
// consulta por su pedidoId, un UUID imposible de adivinar. Aquí solo se recuerda el código para
// no tener que anotarlo; nunca se guardan datos del pedido.

const CLAVE = 'mercado-comun.mis-pedidos'
export const MAXIMO = 20
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

// esPedidoId: el contrato de B define pedidoId como UUID.
export function esPedidoId(id) {
  return typeof id === 'string' && UUID.test(id.trim())
}

function almacen(storage) {
  try { return storage ?? globalThis.localStorage ?? null } catch { return null }
}

// leer devuelve [{ pedidoId, guardadoEn }], el más reciente primero. Ignora datos dañados.
export function leer(storage) {
  const s = almacen(storage)
  if (!s) return []
  try {
    const datos = JSON.parse(s.getItem(CLAVE) ?? '[]')
    if (!Array.isArray(datos)) return []
    return datos.filter((x) => esPedidoId(x?.pedidoId) && typeof x.guardadoEn === 'string').slice(0, MAXIMO)
  } catch { return [] }
}

function escribir(lista, storage) {
  const s = almacen(storage)
  if (!s) return lista
  try { s.setItem(CLAVE, JSON.stringify(lista)) } catch { /* navegador sin espacio o en modo privado */ }
  return lista
}

// recordar agrega (o sube al principio) un código válido. La sección de B puede llamarlo al crear un pedido.
export function recordar(pedidoId, storage, ahora = new Date()) {
  if (!esPedidoId(pedidoId)) return leer(storage)
  const id = pedidoId.trim().toLowerCase()
  const lista = [{ pedidoId: id, guardadoEn: ahora.toISOString() }, ...leer(storage).filter((x) => x.pedidoId.toLowerCase() !== id)]
  return escribir(lista.slice(0, MAXIMO), storage)
}

export function olvidar(pedidoId, storage) {
  const id = String(pedidoId).toLowerCase()
  return escribir(leer(storage).filter((x) => x.pedidoId.toLowerCase() !== id), storage)
}

export function olvidarTodos(storage) {
  return escribir([], storage)
}
