import React from 'react'
import { esImagenPropia } from './filtros.js'

// Imagen del producto. Si el catálogo entrega `imagenUrl` (campo opcional) y es del mismo origen,
// se muestra la foto: la CSP del servidor solo permite imágenes propias (img-src 'self' data:).
// Si no, se dibuja una ilustración neutra con la inicial: decorativa, no inventa datos.
const TONOS = 5

function tono(id) {
  let h = 0
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h % TONOS
}

export function Imagen({ producto, grande = false }) {
  const clase = `imagen${grande ? ' imagen-grande' : ''}`
  if (esImagenPropia(producto.imagenUrl)) {
    return <div className={clase}><img src={producto.imagenUrl} alt={producto.nombre} loading="lazy" /></div>
  }
  const inicial = String(producto.nombre ?? '?').trim().charAt(0).toUpperCase() || '?'
  return <div className={`${clase} imagen-ilustrada tono-${tono(producto.id)}`} role="img" aria-label={`Imagen ilustrativa de ${producto.nombre}`}>
    <svg viewBox="0 0 120 120" aria-hidden="true" className="imagen-bolsa">
      <path d="M30 44h60l-5 52a8 8 0 0 1-8 7H43a8 8 0 0 1-8-7z" fill="currentColor" opacity=".16" />
      <path d="M30 44h60l-5 52a8 8 0 0 1-8 7H43a8 8 0 0 1-8-7zM46 44v-6a14 14 0 0 1 28 0v6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <text x="60" y="86" textAnchor="middle" fontSize="28" fontWeight="700" fill="currentColor">{inicial}</text>
    </svg>
  </div>
}
