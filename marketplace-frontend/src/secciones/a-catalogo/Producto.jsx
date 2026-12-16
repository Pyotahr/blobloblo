import React from 'react'
import { useConfig } from '../../comun/configuracion.jsx'
import { Estado } from '../../comun/estado.jsx'
import { formatearPrecio } from '../../comun/formato.js'
import { Enlace, useRuta } from '../../comun/navegacion.jsx'
import { Ranura } from '../../comun/Ranura.jsx'
import { usePedido } from '../../comun/usePedido.js'
import { categoriaDe, SIN_CATEGORIA } from './filtros.js'
import { FichaFantasma } from './Fantasmas.jsx'
import { Imagen } from './Imagen.jsx'

const mensajes = {
  NO_ENCONTRADO: 'Producto no encontrado.',
  ID_INVALIDO: 'El enlace del producto no es válido.',
}

// Detalle (célula A) con las ranuras de C (disponibilidad) y B (compra).
export function Producto({ id }) {
  const config = useConfig()
  const { navegar } = useRuta()
  const [resultado, reintentar] = usePedido(config.catalogo, `/api/v1/productos/${encodeURIComponent(id)}`)
  return <section aria-labelledby="titulo-producto" className="producto">
    <nav className="migas" aria-label="Ruta de navegación"><Enlace a="/">Catálogo</Enlace><span aria-hidden="true">/</span><span>Producto</span></nav>
    <Estado resultado={resultado} mensajesError={mensajes} reintentar={reintentar} cargando={<FichaFantasma />}>
      {(p) => {
        const precio = formatearPrecio(p.precio, p.moneda)
        const cat = categoriaDe(p)
        return <article className="detalle-producto">
          <Imagen producto={p} grande />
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
              <Ranura nombre="producto.compra" producto={p} config={config} navegar={navegar} />
            </div>}
            <ul className="garantias">
              <li>El precio se fija al crear el pedido.</li>
              <li>Podrás seguir tu pedido con su código.</li>
            </ul>
          </div>
        </article>
      }}
    </Estado>
  </section>
}
