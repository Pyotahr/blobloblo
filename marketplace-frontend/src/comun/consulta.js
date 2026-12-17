// Filtros del catálogo en la URL (?q=&categoria=&min=&max=&orden=). Lógica pura para probarla con node --test.
// Los comparten el buscador fijo de la cabecera, el desplegable de categorías y la barra lateral de precio,
// así que se pueden usar desde cualquier página y el enlace resultante se puede compartir.

const CLAVES = ['q', 'categoria', 'min', 'max', 'orden']

// conFiltros arma la ruta del catálogo aplicando `cambios` sobre `actual`; omite valores vacíos y el orden por defecto.
export function conFiltros(actual = {}, cambios = {}) {
  const todo = { ...actual, ...cambios }
  const p = new URLSearchParams()
  for (const k of CLAVES) {
    const v = todo[k]
    if (v === undefined || v === null || v === '') continue
    if (k === 'orden' && v === 'destacados') continue
    p.set(k, String(v))
  }
  const s = p.toString()
  return s ? `/?${s}` : '/'
}

// Atajos de la barra lateral de precio (CLP, ambos límites incluidos).
export const RANGOS = Object.freeze([
  { etiqueta: 'Hasta $10.000', min: null, max: 10000 },
  { etiqueta: '$10.000 a $30.000', min: 10000, max: 30000 },
  { etiqueta: '$30.000 a $60.000', min: 30000, max: 60000 },
  { etiqueta: 'Más de $60.000', min: 60000, max: null },
])
