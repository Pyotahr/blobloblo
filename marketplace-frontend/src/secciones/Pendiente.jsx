import React from 'react'

// Marcador visible de un espacio que todavía no programa su célula. No simula datos.
// Lo reemplaza la célula dueña del espacio, nunca la célula A.
export function Pendiente({ celula, que }) {
  return <div className="pendiente" data-pendiente={celula}>
    <p className="pendiente-celula">Espacio de la célula {celula}</p>
    <p>{que}: <em>pendiente de implementar por la célula {celula}</em>.</p>
  </div>
}
