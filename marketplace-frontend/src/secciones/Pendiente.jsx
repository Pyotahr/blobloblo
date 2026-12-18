import React from 'react'

// Marcador visible de un espacio que todavía no programa su célula. No simula datos.
// Lo reemplaza la célula dueña del espacio, nunca la célula A.
// Muestra el dato que A ya le entrega a la ranura (pedidoId o producto.id), para que la célula vea
// qué recibe su componente y cómo cambia al ingresar otro código o abrir otro producto.
export function Pendiente({ celula, que, pedidoId, producto, compacto }) {
  // En espacios angostos (la campana) basta una línea.
  if (compacto) return <p className="pendiente pendiente-compacto" data-pendiente={celula}>{que}: <em>pendiente de la célula {celula}</em></p>
  return <div className="pendiente" data-pendiente={celula}>
    <p className="pendiente-celula">Espacio de la célula {celula}</p>
    <p>{que}: <em>pendiente de implementar por la célula {celula}</em>.</p>
    {pedidoId && <p className="pendiente-dato">Recibe <code>pedidoId</code> = <code>{pedidoId}</code></p>}
    {producto?.id && <p className="pendiente-dato">Recibe <code>producto.id</code> = <code>{producto.id}</code></p>}
  </div>
}
