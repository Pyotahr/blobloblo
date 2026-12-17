import { useEffect, useState } from 'react'

// Fotos de productos servidas por el mismo frontend (la CSP solo permite img-src 'self').
// Se pide el índice una sola vez por carga de página; si falla, ningún producto tiene fotos.
let pendiente = null

export function cargarIndiceFotos(fetchImpl = globalThis.fetch) {
  pendiente ??= fetchImpl('/productos/indice.json')
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}))
  return pendiente
}

export function useFotos(id) {
  const [fotos, setFotos] = useState([])
  useEffect(() => {
    let vigente = true
    cargarIndiceFotos().then((indice) => { if (vigente) setFotos(Array.isArray(indice?.[id]) ? indice[id] : []) })
    return () => { vigente = false }
  }, [id])
  return fotos
}
