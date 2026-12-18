import React, { useState } from 'react'
import { Enlace } from '../../comun/navegacion.jsx'
import { normalizar } from './filtros.js'

// Preguntas frecuentes (célula A). Cada respuesta cita lo que dice el informe del Hito 1; nada más.
// Sin medios de pago, envíos, devoluciones, garantía ni horarios: el Hito 1 no los asigna a ninguna célula.
const GRUPOS = [
  { titulo: 'Compras', preguntas: [
    // §6.2 y §3.2.1 caso 6 (sección de B)
    ['¿Cómo compro un producto?', 'Entra a la ficha del producto y usa «Comprar». En la pantalla de compra eliges la cantidad y confirmas; al crearse el pedido ves ahí mismo su estado, el pago y los avisos, y la campana guarda el código para el seguimiento.'],
    // §3.2.1 caso 2
    ['¿El precio puede cambiar después de comprar?', 'No. El precio queda fijo al crear el pedido, aunque después cambie en el catálogo.'],
    // §3.2.2 caso 3
    ['¿Qué pasa si mi pago es rechazado?', 'El pedido se cancela y se libera la reserva del producto.'],
  ] },
  { titulo: 'Seguimiento', preguntas: [
    // Figura 3 («Consultar compra»), §1.2 y §3.2.1 caso 7
    ['¿Cómo consulto mi compra?', 'Usa «Seguimiento» en la barra lateral: ingresa el código del pedido y verás su estado, el pago, el despacho y los avisos.'],
  ] },
]

export function Ayuda() {
  const [texto, setTexto] = useState('')
  const buscado = normalizar(texto)
  const grupos = GRUPOS.map((g) => ({ ...g, preguntas: g.preguntas.filter(([p, r]) => !buscado || normalizar(`${p} ${r}`).includes(buscado)) }))
    .filter((g) => g.preguntas.length)
  return <section className="pagina-info" aria-labelledby="titulo-ayuda">
    <nav className="migas" aria-label="Ruta de navegación"><Enlace a="/">Inicio</Enlace><span aria-hidden="true">/</span><span>Preguntas frecuentes</span></nav>
    <h1 id="titulo-ayuda">Preguntas frecuentes</h1>
    <p className="pagina-info-intro">Dudas sobre la compra y el seguimiento de un pedido.</p>
    <label className="buscador buscador-ayuda">
      <span className="oculto">Buscar en las preguntas</span>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="m20 20-4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
      <input type="search" placeholder="Busca tu duda: compra, precio, pedido…" value={texto} onChange={(e) => setTexto(e.target.value)} />
    </label>
    {grupos.length === 0 && <p className="aviso">No encontramos preguntas con «{texto}». Prueba con otra palabra.</p>}
    {grupos.map((g) => <div key={g.titulo} className="faq-grupo">
      <h2>{g.titulo}</h2>
      {g.preguntas.map(([p, r, a]) => <details key={p} className="faq" open={Boolean(buscado)}>
        <summary>{p}</summary>
        <p>{r} {a && <Enlace a={a}>Más información</Enlace>}</p>
      </details>)}
    </div>)}
    <div className="tarjeta-info ayuda-contacto">
      <p><strong>¿No encontraste tu respuesta?</strong></p>
      <p>Escríbenos a pcarvajall@utem.cl.</p>
    </div>
  </section>
}
