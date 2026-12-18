import React, { useState } from 'react'
import { Enlace } from '../../comun/navegacion.jsx'

// Página «Cómo comprar» (célula A, apartado Información): el recorrido del cliente en 3 pasos y, si lo pide,
// qué célula trabaja en cada paso. El texto sigue el informe del Hito 1 (saga orquestada por B).
const pasos = [
  {
    id: 'elige', titulo: 'Elige',
    texto: 'Busca y filtra el catálogo. Cada ficha muestra el precio vigente y cuántas unidades quedan.',
    dentro: 'Catálogo (célula A) entrega los productos y sus precios. Inventario (célula C) informa la disponibilidad.',
    icono: <><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></>,
  },
  {
    id: 'compra', titulo: 'Compra',
    texto: 'Aprieta «Comprar» en la ficha, elige la cantidad y confirma. Ahí mismo ves el estado del pedido y el resultado del pago. El precio queda fijo al crear el pedido, aunque después cambie.',
    dentro: 'Pedidos (célula B) crea el pedido y coordina la compra: reserva el stock con Inventario (C) y cobra con Pagos (D). Si el pago se rechaza, libera la reserva y el pedido se cancela.',
    icono: <><path d="M5 8h14l-1.5 11a2 2 0 0 1-2 1.7h-7A2 2 0 0 1 6.5 19z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></>,
  },
  {
    id: 'sigue', titulo: 'Sigue tu pedido',
    texto: 'Con el código del pedido ves su estado, el pago, el despacho y los avisos.',
    dentro: 'Pedidos (B) informa el estado, Pagos (D) el resultado del cobro y Despacho y Notificaciones (E) el envío y los avisos. Si un servicio no responde, verás «no disponible», nunca un resultado inventado.',
    icono: <><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></>,
  },
]

export function ComoComprar() {
  const [verDentro, setVerDentro] = useState(false)
  return <section className="pagina-info" aria-labelledby="titulo-como-comprar">
    <nav className="migas" aria-label="Ruta de navegación"><span>Información</span><span aria-hidden="true">/</span><span>Cómo comprar</span></nav>
    <h1 id="titulo-como-comprar">Cómo comprar</h1>
    <p className="pagina-info-intro">Comprar toma tres pasos. Si quieres, puedes ver qué parte del sistema trabaja en cada uno.</p>
    <div className="como-comprar">
    <div className="como-cabecera">
      <span />
      <button type="button" className="boton-suave" aria-expanded={verDentro} aria-controls="flujo-compra" onClick={() => setVerDentro((v) => !v)}>
        {verDentro ? 'Ocultar qué pasa por dentro' : 'Ver qué pasa por dentro'}
      </button>
    </div>
    <ol className="flujo" id="flujo-compra">
      {pasos.map((p, i) => <li key={p.id} className="flujo-paso">
        <div className="flujo-icono" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{p.icono}</svg>
          <span className="flujo-numero">{i + 1}</span>
        </div>
        <h2>{p.titulo}</h2>
        <p>{p.texto}</p>
        {verDentro && <p className="flujo-dentro"><strong>Por dentro: </strong>{p.dentro}</p>}
      </li>)}
    </ol>
    </div>
    <p><Enlace a="/" className="boton-enlace">Ir al catálogo</Enlace></p>
  </section>
}
