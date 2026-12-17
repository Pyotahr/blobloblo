// El contrato de B define pedidoId como UUID (Hito 1, §4.3). El frontend no llama a B, D ni E
// con un código que no puede existir.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function esPedidoId(id) {
  return typeof id === 'string' && UUID.test(id.trim())
}
