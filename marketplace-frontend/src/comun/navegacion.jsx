import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { resolver } from './rutas.js'

const ContextoRuta = createContext({ ruta: { id: 'catalogo', params: {} }, navegar: () => {} })

const actual = () => window.location.pathname + window.location.search

export function ProveedorRuta({ children }) {
  const [camino, setCamino] = useState(actual)
  useEffect(() => {
    const alVolver = () => setCamino(actual())
    window.addEventListener('popstate', alVolver)
    return () => window.removeEventListener('popstate', alVolver)
  }, [])
  // reemplazar: true cambia la URL sin sumar una entrada al historial ni mover el scroll (filtros mientras se escribe).
  const navegar = useCallback((destino, { reemplazar = false } = {}) => {
    if (destino === actual()) return
    if (reemplazar) window.history.replaceState({}, '', destino)
    else window.history.pushState({}, '', destino)
    setCamino(destino)
    if (!reemplazar) window.scrollTo(0, 0)
  }, [])
  // ruta.query lleva los filtros del catálogo (?categoria=...&q=...) para que se puedan compartir y volver atrás.
  const valor = useMemo(() => ({ ruta: { ...resolver(camino), query: leerQuery(camino) }, navegar }), [camino, navegar])
  return <ContextoRuta.Provider value={valor}>{children}</ContextoRuta.Provider>
}

function leerQuery(camino) {
  const i = camino.indexOf('?')
  return Object.fromEntries(new URLSearchParams(i < 0 ? '' : camino.slice(i + 1)))
}

export function useRuta() {
  return useContext(ContextoRuta)
}

// Enlace funciona como <a> real (abrir en pestaña nueva, recargar) y navega sin recargar con clic normal.
export function Enlace({ a, children, onClick, ...resto }) {
  const { navegar } = useRuta()
  const alHacerClic = (e) => {
    onClick?.(e)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navegar(a)
  }
  return <a href={a} onClick={alHacerClic} {...resto}>{children}</a>
}
