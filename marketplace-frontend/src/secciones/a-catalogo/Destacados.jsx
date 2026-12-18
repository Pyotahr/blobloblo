import React, { useRef } from 'react'
import { formatearPrecio } from '../../comun/formato.js'
import { destacadosDelDia } from '../../comun/marketing.js'
import { Enlace } from '../../comun/navegacion.jsx'
import { construir } from '../../comun/rutas.js'
import { categoriaDe, SIN_CATEGORIA } from './filtros.js'
import { Imagen } from './Imagen.jsx'

// «Destacados» (célula A): carrusel horizontal con una selección del catálogo que cambia cada día.
// Solo muestra datos de A (nombre, categoría y precio): nada de stock, ventas ni plazos inventados.
export function Destacados({ productos }) {
  const lista = destacadosDelDia(productos, new Date(), 10)
  const pista = useRef(null)
  if (lista.length === 0) return null
  const mover = (dir) => {
    const el = pista.current
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: 'smooth' })
  }
  return <section className="destacados" aria-labelledby="titulo-destacados">
    <div className="destacados-cabeza">
      <h2 id="titulo-destacados">Destacados</h2>
      <div className="destacados-flechas">
        <button type="button" className="flecha-redonda" onClick={() => mover(-1)} aria-label="Ver destacados anteriores">‹</button>
        <button type="button" className="flecha-redonda" onClick={() => mover(1)} aria-label="Ver más destacados">›</button>
      </div>
    </div>
    <ul className="destacados-pista" ref={pista}>
      {lista.map((p) => {
        const cat = categoriaDe(p)
        return <li key={p.id} className="destacado">
          <Enlace a={construir('producto', { id: p.id })} className="destacado-enlace">
            <Imagen producto={p} />
            <div className="destacado-cuerpo">
              {cat !== SIN_CATEGORIA && <p className="tarjeta-categoria">{cat}</p>}
              <h3>{p.nombre}</h3>
              <p className="precio">{formatearPrecio(p.precio, p.moneda)}</p>
            </div>
          </Enlace>
        </li>
      })}
    </ul>
  </section>
}

