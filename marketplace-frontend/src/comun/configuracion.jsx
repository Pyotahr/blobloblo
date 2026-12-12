import React, { createContext, useContext, useEffect, useState } from 'react'
import { cargarConfig } from './config.js'

const ContextoConfig = createContext(null)

// ProveedorConfig carga config.json una vez; sin él la app no puede llamar APIs.
export function ProveedorConfig({ children }) {
  const [estado, setEstado] = useState({ config: null, error: null })
  useEffect(() => {
    cargarConfig().then((config) => setEstado({ config, error: null }), (e) => setEstado({ config: null, error: e.message }))
  }, [])
  if (estado.error) return <p role="alert" className="aviso aviso-error">No se pudo leer la configuración del sitio ({estado.error}). Recargue la página.</p>
  if (!estado.config) return <p className="aviso" aria-busy="true">Cargando…</p>
  return <ContextoConfig.Provider value={estado.config}>{children}</ContextoConfig.Provider>
}

export function useConfig() {
  return useContext(ContextoConfig)
}
