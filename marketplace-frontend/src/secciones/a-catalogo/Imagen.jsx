import React from 'react'
import { useFotos } from '../../comun/fotos.js'
import { esImagenPropia } from './filtros.js'

// Imagen del producto. Si el catálogo entrega `imagenUrl` (campo opcional) y es del mismo origen,
// se muestra la foto: la CSP del servidor solo permite imágenes propias (img-src 'self' data:).
// Si no, se dibuja una ilustración según la categoría: decorativa, no inventa datos.
const TONOS = 5

function tono(id) {
  let h = 0
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % TONOS
}

// Ilustraciones de línea (viewBox 0 0 120 120) por categoría del catálogo.
const DIBUJOS = {
  'Mochilas y bolsos': <><path d="M38 42a22 22 0 0 1 44 0v52a8 8 0 0 1-8 8H46a8 8 0 0 1-8-8z" /><path d="M50 34v-6a10 10 0 0 1 20 0v6M46 70h28v18H46zM46 56h28" /></>,
  Vestuario: <path d="M44 24l-22 14 8 16 10-5v51h40V49l10 5 8-16-22-14c-2 7-8 11-16 11s-14-4-16-11z" />,
  Calzado: <><path d="M18 78V52l14 2 10 10 24 6c16 4 34 6 34 18v6H18z" /><path d="M18 88h82M42 64l6-6M52 68l6-6" /></>,
  'Deportes y outdoor': <><path d="M14 92l30-44 16 22 12-14 34 36z" /><circle cx="84" cy="32" r="9" /></>,
  Tecnología: <><path d="M28 70V60a32 32 0 0 1 64 0v10" /><rect x="22" y="66" width="16" height="28" rx="6" /><rect x="82" y="66" width="16" height="28" rx="6" /></>,
  'Hogar y cocina': <><path d="M30 40h50v38a16 16 0 0 1-16 16H46a16 16 0 0 1-16-16z" /><path d="M80 50h6a10 10 0 0 1 0 20h-6M44 22c0 6 6 6 6 12M58 22c0 6 6 6 6 12" /></>,
  Accesorios: <><rect x="40" y="38" width="40" height="44" rx="12" /><path d="M48 38l4-18h16l4 18M48 82l4 18h16l4-18M60 50v12l8 6" /></>,
  'Oficina y estudio': <><rect x="28" y="22" width="52" height="76" rx="4" /><path d="M38 22v76M48 40h22M48 52h22M48 64h14M92 30l6 6-24 52-8 2 2-8z" /></>,
}

const BOLSA = <path d="M30 44h60l-5 52a8 8 0 0 1-8 7H43a8 8 0 0 1-8-7zM46 44v-6a14 14 0 0 1 28 0v6" />

// `variante` cambia el tono y el encuadre: la usa la galería de la ficha para sus miniaturas.
// Orden de preferencia: `foto` explícita (galería) > public/productos/{id}/01 > imagenUrl del catálogo > ilustración.
export function Imagen({ producto, grande = false, variante = 0, foto }) {
  const [portada] = useFotos(producto.id)
  const clase = `imagen${grande ? ' imagen-grande' : ''}`
  const src = foto ?? portada ?? producto.imagenUrl
  if (esImagenPropia(src)) {
    return <div className={`${clase} imagen-foto`}><img src={src} alt={producto.nombre} loading="lazy" /></div>
  }
  const dibujo = DIBUJOS[producto.categoria] ?? BOLSA
  return <div className={`${clase} imagen-ilustrada tono-${(tono(producto.id) + variante) % TONOS}`} role="img" aria-label={`Imagen ilustrativa de ${producto.nombre}`}>
    <svg viewBox="0 0 120 120" aria-hidden="true" className={`imagen-bolsa vista-${variante % 3}`}>
      <g fill="currentColor" fillOpacity=".14" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">{dibujo}</g>
    </svg>
  </div>
}
