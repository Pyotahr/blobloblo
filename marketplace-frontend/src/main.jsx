import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { ProveedorConfig } from './comun/configuracion.jsx'
import { ProveedorRuta } from './comun/navegacion.jsx'
import './style.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ProveedorConfig>
      <ProveedorRuta>
        <App />
      </ProveedorRuta>
    </ProveedorConfig>
  </React.StrictMode>,
)
