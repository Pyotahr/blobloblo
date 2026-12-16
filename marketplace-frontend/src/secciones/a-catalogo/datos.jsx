import React, { createContext, useContext } from 'react'
import { useConfig } from '../../comun/configuracion.jsx'
import { usePedido } from '../../comun/usePedido.js'

// El listado se pide una sola vez y lo comparten la barra lateral (categorías) y la pantalla de catálogo.
const ContextoCatalogo = createContext([null, () => {}])

export function ProveedorCatalogo({ children }) {
  const config = useConfig()
  const valor = usePedido(config.catalogo, '/api/v1/productos')
  return <ContextoCatalogo.Provider value={valor}>{children}</ContextoCatalogo.Provider>
}

// useCatalogo -> [resultado, reintentar], con el resultado del cliente HTTP común.
export function useCatalogo() {
  return useContext(ContextoCatalogo)
}
