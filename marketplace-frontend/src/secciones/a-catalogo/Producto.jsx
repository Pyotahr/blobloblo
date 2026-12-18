import React, { useState } from 'react'
import { useConfig } from '../../comun/configuracion.jsx'
import { Estado } from '../../comun/estado.jsx'
import { formatearPrecio } from '../../comun/formato.js'
import { siguiente } from '../../comun/marketing.js'
import { Enlace, useRuta } from '../../comun/navegacion.jsx'
import { Ranura } from '../../comun/Ranura.jsx'
import { construir } from '../../comun/rutas.js'
import { usePedido } from '../../comun/usePedido.js'
import { categoriaDe, SIN_CATEGORIA } from './filtros.js'
import { FichaFantasma } from './Fantasmas.jsx'
import { Imagen } from './Imagen.jsx'
import { useFotos } from '../../comun/fotos.js'

const mensajes = {
  NO_ENCONTRADO: 'Producto no encontrado.',
  ID_INVALIDO: 'El enlace del producto no es válido.',
}


// Detalle (célula A) con la ranura de C (disponibilidad) y el botón «Comprar» de A, que abre la pantalla
// de compra /compra/:id donde B, C, D y E montan sus secciones (ADR A-0004).
// Solo muestra campos del contrato de A (id, nombre, descripcion, precio, moneda, actualizadoEn) y la categoría
// (mejora del Hito 2). Sin especificaciones, envíos, ofertas, medios de pago ni devoluciones: el Hito 1 no los asigna.
export function Producto({ id }) {
  const config = useConfig()
  const { navegar } = useRuta()
  const [resultado, reintentar] = usePedido(config.catalogo, `/api/v1/productos/${encodeURIComponent(id)}`)
  return <section aria-labelledby="titulo-producto" className="producto">
    <Estado resultado={resultado} mensajesError={mensajes} reintentar={reintentar} cargando={<FichaFantasma />}>
      {(p) => {
        const precio = formatearPrecio(p.precio, p.moneda)
        const cat = categoriaDe(p)
        return <>
          <nav className="migas migas-producto" aria-label="Ruta de navegación">
            <Enlace a="/">Inicio</Enlace><span aria-hidden="true">/</span>
            {cat !== SIN_CATEGORIA && <><Enlace a={`/?categoria=${encodeURIComponent(cat)}`}>{cat}</Enlace><span aria-hidden="true">/</span></>}
            <span>{p.nombre}</span>
            <span className="migas-sku">ID: {p.id}</span>
          </nav>
          <article className="detalle-producto">
            <Galeria producto={p} />
            <div className="detalle-info">
              {cat !== SIN_CATEGORIA && <p className="tarjeta-categoria"><Enlace a={`/?categoria=${encodeURIComponent(cat)}`}>{cat}</Enlace></p>}
              <h1 id="titulo-producto">{p.nombre}</h1>
              <p className="descripcion">{p.descripcion}</p>
              <p className="precio precio-grande">{precio ?? 'Precio no disponible'}</p>
              <p className="detalle">Precio vigente al {new Date(p.actualizadoEn).toLocaleString('es-CL')}</p>

              <div className="bloque">
                <h2 className="bloque-titulo">Disponibilidad</h2>
                <Ranura nombre="producto.disponibilidad" producto={p} config={config} navegar={navegar} />
              </div>
              {precio && <div className="bloque bloque-compra">
                <h2 className="bloque-titulo">Comprar</h2>
                <Enlace a={construir('compra', { id: p.id })} className="boton-enlace boton-comprar">Comprar</Enlace>
                <p className="detalle">En el siguiente paso eliges la cantidad y confirmas. El precio queda fijo al crear el pedido.</p>
              </div>}

            </div>
          </article>
        </>
      }}
    </Estado>
  </section>
}

// Galería con miniaturas y flechas. Usa las fotos de public/productos/{id}/; sin fotos, tres ilustraciones.
const ILUSTRACIONES = 3

function Galeria({ producto }) {
  const fotos = useFotos(producto.id)
  const VISTAS = fotos.length || ILUSTRACIONES
  const [elegida, setActual] = useState(0)
  const actual = Math.min(elegida, VISTAS - 1)
  return <div className="galeria">
    <ul className="galeria-miniaturas" aria-label="Vistas del producto">
      {Array.from({ length: VISTAS }, (_, i) => <li key={i}>
        <button type="button" className="galeria-miniatura" aria-pressed={i === actual} aria-label={`Vista ${i + 1} de ${VISTAS}`} onClick={() => setActual(i)}>
          <Imagen producto={producto} variante={i} foto={fotos[i]} />
        </button>
      </li>)}
    </ul>
    <div className="galeria-principal">
      <Imagen producto={producto} grande variante={actual} foto={fotos[actual]} />
      <button type="button" className="flecha-redonda galeria-anterior" aria-label="Vista anterior" onClick={() => setActual((i) => siguiente(i, VISTAS, -1))}>‹</button>
      <button type="button" className="flecha-redonda galeria-siguiente" aria-label="Vista siguiente" onClick={() => setActual((i) => siguiente(i, VISTAS))}>›</button>
    </div>
  </div>
}
