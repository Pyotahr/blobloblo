// URLs públicas de API: nunca almacenar secretos aquí ni en variables VITE_.
export const apiUrls = {
  catalogo: import.meta.env.VITE_CATALOGO_URL || 'http://localhost:8081',
  pedidos: import.meta.env.VITE_PEDIDOS_URL || 'http://localhost:8082',
  inventario: import.meta.env.VITE_INVENTARIO_URL || 'http://localhost:8083',
  pagos: import.meta.env.VITE_PAGOS_URL || 'http://localhost:8084',
  despacho: import.meta.env.VITE_DESPACHO_URL || 'http://localhost:8085',
}
