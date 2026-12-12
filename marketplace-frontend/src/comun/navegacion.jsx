import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { resolver } from './rutas.js'

const ContextoRuta = createContext({ ruta: { id: 'catalogo', params: {} }, navegar: () => {} })

export function ProveedorRuta({ children }) {
  const [camino, setCamino] = useState(() => window.location.pathname)
  useEffect(() => {
    const alVolver = () => setCamino(window.location.pathname)
    window.addEventListener('popstate', alVolver)
    return () => window.removeEventListener('popstate', alVolver)
  }, [])
  const navegar = useCallback((destino) => {
    if (destino === window.location.pathname) return
    window.history.pushState({}, '', destino)
    setCamino(destino)
    window.scrollTo(0, 0)
  }, [])
  const valor = useMemo(() => ({ ruta: resolver(camino), navegar }), [camino, navegar])
  return <ContextoRuta.Provider value={valor}>{children}</ContextoRuta.Provider>
}

export function useRuta() {
  return useContext(ContextoRuta)
}

// Enlace funciona como <a> real (abrir en pestaña nueva, recargar) y navega sin recargar con clic normal.
export function Enlace({ a, children, ...resto }) {
  const { navegar } = useRuta()
  const alHacerClic = (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navegar(a)
  }
  return <a href={a} onClick={alHacerClic} {...resto}>{children}</a>
}
