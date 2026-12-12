// Formato de precios: el contrato entrega enteros en CLP (9990 = $9.990).
const clp = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 })

export function formatearPrecio(precio, moneda) {
  if (!Number.isSafeInteger(precio) || precio < 1 || moneda !== 'CLP') return null
  return clp.format(precio)
}
