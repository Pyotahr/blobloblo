import React from 'react'
import { ESTADOS } from './http.js'

// Estado muestra de forma uniforme los cinco estados de toda llamada:
// cargando, éxito (children), vacío, error y no disponible. Nunca inventa un dato.
// `cargando` es opcional: permite mostrar tarjetas fantasma con la forma del contenido en vez del texto.
export function Estado({ resultado, vacio = 'No hay datos para mostrar.', mensajesError = {}, reintentar, cargando, children }) {
  if (!resultado) return cargando ?? <p className="aviso" aria-busy="true">Cargando…</p>
  switch (resultado.estado) {
    case ESTADOS.EXITO:
      return children(resultado.datos)
    case ESTADOS.VACIO:
      return <p className="aviso">{vacio}</p>
    case ESTADOS.ERROR:
      return <p role="alert" className="aviso aviso-error">{mensajesError[resultado.codigo] || 'No se pudo completar la solicitud.'}</p>
    default:
      return <div role="alert" className="aviso aviso-caido">
        <p><strong>Servicio no disponible.</strong> No mostramos datos que no podamos confirmar.</p>
        <p className="detalle">Referencia: {resultado.correlationId}</p>
        {reintentar && <button type="button" onClick={reintentar}>Reintentar</button>}
      </div>
  }
}
