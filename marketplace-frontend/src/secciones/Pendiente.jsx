import React from 'react'

// Marcador visible de un espacio que todavía no programa su célula. No simula datos.
export function Pendiente({ celula, que }) {
  return <div className="pendiente">
    <p className="pendiente-celula">Célula {celula}</p>
    <p>{que}: <em>pendiente de implementar por la célula {celula}</em>.</p>
  </div>
}
