// Vitrina comercial (célula A): anuncios y destacados. Lógica pura para probarla con node --test.
// Prototipo académico: no muestra datos que correspondan a otra célula (stock, pago o despacho real)
// ni condiciones comerciales que el Hito 1 no asigna a nadie (cuotas, envíos, medios de pago,
// Compra Protegida, devoluciones, garantía, horarios de atención).

// Frases del carrusel superior. `a` (opcional) lleva a la página que respalda la frase;
// `pedidos` lleva a «Consultar compra» (/seguimiento).
export const ANUNCIOS = Object.freeze([
  // Hito 1, figura 3 y §3.2.1 caso 7: «Consultar compra» y el seguimiento por pedidoId.
  { texto: 'Consulta tu compra con el código de tu pedido', pedidos: true, icono: 'lupa' },
  // Catálogo de A (120 productos, mejora del Hito 2 registrada en decisiones-finales.md).
  { texto: 'Más de 100 productos en el catálogo', a: '/', icono: 'bolsa' },
])

// siguiente avanza (o retrocede) en un carrusel circular.
export function siguiente(indice, total, paso = 1) {
  if (!Number.isInteger(total) || total < 1) return 0
  return (((indice + paso) % total) + total) % total
}

function hash(texto) {
  let h = 2166136261
  for (const c of String(texto)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  // Mezcla final (murmur3 fmix32): ids parecidos no quedan agrupados al ordenar.
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35)
  return (h ^ (h >>> 16)) >>> 0
}

const diaClave = (fecha) => `${fecha.getFullYear()}-${fecha.getMonth() + 1}-${fecha.getDate()}`

// destacadosDelDia elige `cantidad` productos con precio válido; la elección cambia cada día y es estable dentro del día.
// Es solo una selección del catálogo de A: no dice nada de stock ni de ventas.
export function destacadosDelDia(productos = [], fecha = new Date(), cantidad = 10) {
  const dia = diaClave(fecha)
  return productos
    .filter((p) => Number.isSafeInteger(p?.precio) && p.precio >= 1)
    .map((p) => ({ p, k: hash(`${dia}|${p.id}`) }))
    .sort((a, b) => a.k - b.k)
    .slice(0, cantidad)
    .map((x) => x.p)
}
