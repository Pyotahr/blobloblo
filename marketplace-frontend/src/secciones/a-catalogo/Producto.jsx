import React from 'react'
import { useConfig } from '../../comun/configuracion.jsx'
import { Estado } from '../../comun/estado.jsx'
import { formatearPrecio } from '../../comun/formato.js'
import { Enlace, useRuta } from '../../comun/navegacion.jsx'
import { Ranura } from '../../comun/Ranura.jsx'
import { usePedido } from '../../comun/usePedido.js'

const mensajes = {
  NO_ENCONTRADO: 'Producto no encontrado.',
  ID_INVALIDO: 'El enlace del producto no es válido.',
}

// Detalle (célula A) con las ranuras de C (disponibilidad) y B (compra).
export function Producto({ id }) {
  const config = useConfig()
  const { navegar } = useRuta()
  const [resultado, reintentar] = usePedidoProducto(config.catalogo, id)
  return <section aria-labelledby="titulo-producto">
    <p><Enlace a="/" className="volver">← Volver al catálogo</Enlace></p>
    <Estado resultado={resultado} mensajesError={mensajes} reintentar={reintentar}>
      {(p) => {
        const precio = formatearPrecio(p.precio, p.moneda)
        return <article className="detalle-producto">
          <h1 id="titulo-producto">{p.nombre}</h1>
          <p className="descripcion">{p.descripcion}</p>
          <p className="precio precio-grande">{precio ?? 'Precio no disponible'}</p>
          <p className="detalle">Precio vigente al {new Date(p.actualizadoEn).toLocaleString('es-CL')}</p>
          <Ranura nombre="producto.disponibilidad" producto={p} config={config} navegar={navegar} />
          {precio && <Ranura nombre="producto.compra" producto={p} config={config} navegar={navegar} />}
        </article>
      }}
    </Estado>
  </section>
}

function usePedidoProducto(base, id) {
  return usePedido(base, `/api/v1/productos/${encodeURIComponent(id)}`)
}
