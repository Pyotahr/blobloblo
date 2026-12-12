import React from 'react'
import { ranuras } from '../secciones/ranuras.js'
import { componentes } from '../secciones/registro.jsx'

// Aislamiento: si la sección de una célula falla al renderizar, solo esa caja muestra
// «no disponible»; el resto de la página (y las otras células) siguen funcionando.
class Aislamiento extends React.Component {
  constructor(props) {
    super(props)
    this.state = { fallo: false }
  }
  static getDerivedStateFromError() {
    return { fallo: true }
  }
  componentDidCatch(error) {
    console.error(`[ranura ${this.props.nombre}]`, error)
  }
  render() {
    if (this.state.fallo) return <p role="alert" className="aviso aviso-caido">Sección no disponible.</p>
    return this.props.children
  }
}

export function Ranura({ nombre, ...propiedades }) {
  const def = ranuras[nombre]
  const Componente = componentes[nombre]
  if (!def || !Componente) return null
  return <div className={`ranura ranura-${def.carpeta}`} data-ranura={nombre} data-celula={def.celula}>
    <Aislamiento nombre={nombre}><Componente {...propiedades} /></Aislamiento>
  </div>
}
