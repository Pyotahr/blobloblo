import React from 'react'
import { useConfig } from '../../comun/configuracion.jsx'
import { Estado } from '../../comun/estado.jsx'
import { formatearPrecio } from '../../comun/formato.js'
import { Enlace } from '../../comun/navegacion.jsx'
import { construir } from '../../comun/rutas.js'
import { usePedido } from '../../comun/usePedido.js'

// Pantalla de catálogo (célula A): GET /api/v1/productos del contrato v4.
export function Catalogo() {
  const config = useConfig()
  const [resultado, reintentar] = usePedido(config.catalogo, '/api/v1/productos')
  return <section aria-labelledby="titulo-catalogo">
    <div className="portada">
      <span className="portada-etiqueta">Comunidad UTEM</span>
      <h1 id="titulo-catalogo">Catálogo</h1>
      <p>Productos y precios vigentes del marketplace. Elige uno para ver su detalle, disponibilidad y compra.</p>
    </div>
    <Estado resultado={resultado} vacio="Todavía no hay productos publicados." reintentar={reintentar}>
      {(productos) => <ul className="grilla">
        {productos.map((p) => {
          const precio = formatearPrecio(p.precio, p.moneda)
          return <li key={p.id} className="tarjeta">
            <Enlace a={construir('producto', { id: p.id })} className="tarjeta-enlace">
              <h2>{p.nombre}</h2>
              <p className="descripcion">{p.descripcion}</p>
              <p className="precio">{precio ?? 'Precio no disponible'}</p>
              <span className="tarjeta-accion" aria-hidden="true">Ver detalle →</span>
            </Enlace>
          </li>
        })}
      </ul>}
    </Estado>
  </section>
}
