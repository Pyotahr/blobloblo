// Filtros del catálogo (célula A). Lógica pura para probarla con node --test.
// Nunca inventa datos: la categoría sale del campo opcional `categoria` del producto.
// Si el catálogo todavía no lo entrega, todos los productos quedan en «Sin categoría».

export const SIN_CATEGORIA = 'Sin categoría'

export const ORDENES = Object.freeze({
  destacados: 'Destacados',
  'precio-asc': 'Precio: menor a mayor',
  'precio-desc': 'Precio: mayor a menor',
  nombre: 'Nombre (A–Z)',
})

// Precio: dos límites, «desde» y «hasta», en CLP y ambos incluidos (hasta 10.000 incluye 10.000).
// null = sin límite. Sin rangos fijos: los precios cambian, así que los escribe el cliente.

// parsePrecio acepta «10000», «10.000» o «$10.000»; vacío o sin dígitos = null (sin límite).
export function parsePrecio(texto) {
  const digitos = String(texto ?? '').replace(/\D/g, '').slice(0, 9)
  return digitos ? Number(digitos) : null
}

// limitesValidos: «desde» no puede ser mayor que «hasta».
export function limitesValidos({ min = null, max = null } = {}) {
  return min === null || max === null || min <= max
}

// enPrecio: sin límites acepta todo; un precio inválido nunca entra si hay algún límite.
export function enPrecio(precio, { min = null, max = null } = {}) {
  if (min === null && max === null) return true
  if (!Number.isSafeInteger(precio)) return false
  return (min === null || precio >= min) && (max === null || precio <= max)
}

// precioExtremos da el precio más bajo y el más alto del catálogo (para los ejemplos de las casillas).
export function precioExtremos(productos = []) {
  const precios = productos.map((p) => p.precio).filter(Number.isSafeInteger)
  return precios.length ? { min: Math.min(...precios), max: Math.max(...precios) } : { min: null, max: null }
}

// normalizar quita tildes y mayúsculas para que «polera» encuentre «Polera técnica».
export function normalizar(texto) {
  return String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()
}

export function categoriaDe(producto) {
  const c = typeof producto?.categoria === 'string' ? producto.categoria.trim() : ''
  return c || SIN_CATEGORIA
}

// listarCategorias devuelve [{ nombre, cantidad }] ordenadas por nombre, con «Sin categoría» al final.
export function listarCategorias(productos = []) {
  const cuenta = new Map()
  for (const p of productos) {
    const c = categoriaDe(p)
    cuenta.set(c, (cuenta.get(c) ?? 0) + 1)
  }
  return [...cuenta]
    .map(([nombre, cantidad]) => ({ nombre, cantidad }))
    .sort((a, b) => (a.nombre === SIN_CATEGORIA) - (b.nombre === SIN_CATEGORIA) || a.nombre.localeCompare(b.nombre, 'es'))
}

// filtrar combina búsqueda por texto (nombre y descripción), categoría, rango de precio y orden. No muta la lista original.
// Si «desde» es mayor que «hasta», el filtro de precio no se aplica (la pantalla avisa).
export function filtrar(productos = [], { texto = '', categoria = '', min = null, max = null, orden = 'destacados' } = {}) {
  const buscado = normalizar(texto)
  const limites = limitesValidos({ min, max }) ? { min, max } : {}
  const lista = productos.filter((p) =>
    (!categoria || categoriaDe(p) === categoria) &&
    enPrecio(p.precio, limites) &&
    (!buscado || normalizar(`${p.nombre} ${p.descripcion}`).includes(buscado)))
  const porPrecio = (a, b) => (Number.isSafeInteger(a.precio) ? a.precio : Infinity) - (Number.isSafeInteger(b.precio) ? b.precio : Infinity)
  switch (orden) {
    case 'precio-asc': return lista.sort(porPrecio)
    case 'precio-desc': return lista.sort((a, b) => porPrecio(b, a))
    case 'nombre': return lista.sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'))
    default: return lista
  }
}

// esImagenPropia acepta solo rutas del mismo sitio (/productos/p-001.jpg): la CSP bloquea imágenes externas.
export function esImagenPropia(url) {
  return typeof url === 'string' && /^\/(?!\/)[A-Za-z0-9._~/-]+\.(png|jpe?g|webp|avif|svg)$/i.test(url)
}
