import React, { useCallback } from 'react'
import { avisarCompra } from '../../comun/avisosCompra.js'
import { useConfig } from '../../comun/configuracion.jsx'
import { Estado } from '../../comun/estado.jsx'
import { formatearPrecio } from '../../comun/formato.js'
import { useFotos } from '../../comun/fotos.js'
import { Enlace, useRuta } from '../../comun/navegacion.jsx'
import { esPedidoId } from '../../comun/pedidoId.js'
import { Ranura } from '../../comun/Ranura.jsx'
import { construir } from '../../comun/rutas.js'
import { usePedido } from '../../comun/usePedido.js'
import { ranuras } from '../ranuras.js'
import { Imagen } from './Imagen.jsx'

// Pantalla de compra (célula A, ADR A-0004). Es la segunda de las tres pantallas que pide el enunciado
// (catálogo, compra y seguimiento). A pone la página, el resumen del producto y el orden de los pasos;
// cada célula llena su espacio:
//   1. Disponibilidad (C) · 2. Tu pedido (B) · 3. Estado del pedido (B) · 4. Pago (D) · 5. Avisos (E).
// El cobro NO se pide desde aquí: lo hace B dentro de la saga. D solo muestra el resultado.
// Los pasos 3 a 5 se montan cuando B avisa con alCrearPedido(pedidoId): antes nadie recibe un pedidoId vacío.
// El pedidoId queda en la URL (?pedido=...) para que recargar no pierda el resultado.

const mensajes = {
  NO_ENCONTRADO: 'Producto no encontrado.',
  ID_INVALIDO: 'El enlace del producto no es válido.',
}

const despues = [
  { ranura: 'compra.estado', titulo: 'Estado del pedido', que: 'Estado del pedido' },
  { ranura: 'compra.pago', titulo: 'Pago', que: 'Resultado del pago' },
  { ranura: 'compra.avisos', titulo: 'Avisos', que: 'Notificaciones' },
]

export function PaginaCompra({ id }) {
  const config = useConfig()
  const { ruta, navegar } = useRuta()
  const pedido = ruta.query?.pedido
  const pedidoId = esPedidoId(pedido) ? pedido.trim().toLowerCase() : ''
  const [resultado, reintentar] = usePedido(config.catalogo, `/api/v1/productos/${encodeURIComponent(id)}`)
  return <section aria-labelledby="titulo-compra" className="compra">
    <nav className="migas" aria-label="Ruta de navegación">
      <Enlace a="/">Catálogo</Enlace><span aria-hidden="true">/</span>
      <Enlace a={construir('producto', { id })}>Producto</Enlace><span aria-hidden="true">/</span>
      <span>Compra</span>
    </nav>
    <h1 id="titulo-compra">Comprar</h1>
    <Estado resultado={resultado} mensajesError={mensajes} reintentar={reintentar}>
      {(p) => <Contenido producto={p} pedidoId={pedidoId} config={config} navegar={navegar} />}
    </Estado>
  </section>
}

function Contenido({ producto, pedidoId, config, navegar }) {
  const precio = formatearPrecio(producto.precio, producto.moneda)
  // B la llama después del 202. A deja el código en la URL y hace sonar la campana de la cabecera.
  const alCrearPedido = useCallback((nuevo) => {
    if (!esPedidoId(nuevo)) return false
    const codigo = nuevo.trim().toLowerCase()
    navegar(`${construir('compra', { id: producto.id })}?pedido=${encodeURIComponent(codigo)}`, { reemplazar: true })
    avisarCompra({ pedidoId: codigo, nombre: producto.nombre })
    return true
  }, [navegar, producto.id, producto.nombre])

  // Sin un precio válido no se ofrece comprar: B nunca recibe un precio inventado.
  if (!precio) return <div role="alert" className="aviso aviso-error">
    <p><strong>Este producto no se puede comprar ahora:</strong> el catálogo no entregó un precio válido.</p>
    <p><Enlace a={construir('producto', { id: producto.id })}>Volver a la ficha</Enlace></p>
  </div>

  const comunes = { config, navegar }
  return <>
    <Resumen producto={producto} precio={precio} />
    <ol className="pasos compra-pasos">
      <li className="paso">
        <h2 className="paso-titulo"><span className="paso-numero" aria-hidden="true">1</span>Disponibilidad</h2>
        <Ranura nombre="compra.disponibilidad" producto={producto} {...comunes} />
      </li>
      <li className="paso">
        <h2 className="paso-titulo"><span className="paso-numero" aria-hidden="true">2</span>Tu pedido</h2>
        <Ranura nombre="compra.pedido" producto={producto} pedidoId={pedidoId || undefined} alCrearPedido={alCrearPedido} {...comunes} />
      </li>
      {despues.map((paso, i) => <li key={`${pedidoId}|${paso.ranura}`} className="paso">
        <h2 className="paso-titulo"><span className="paso-numero" aria-hidden="true">{i + 3}</span>{paso.titulo}</h2>
        {pedidoId ? <Ranura nombre={paso.ranura} pedidoId={pedidoId} {...comunes} /> : <SinPedido {...paso} />}
      </li>)}
    </ol>
    {pedidoId && <p className="compra-seguir">
      <Enlace a={construir('seguimiento', { pedidoId })} className="boton-enlace boton-enlace-suave">Ver el seguimiento completo, con el despacho →</Enlace>
    </p>}
  </>
}

function Resumen({ producto, precio }) {
  const fotos = useFotos(producto.id)
  return <div className="compra-resumen">
    <div className="compra-foto"><Imagen producto={producto} variante={0} foto={fotos[0]} /></div>
    <div>
      <p className="compra-nombre">{producto.nombre}</p>
      <p className="precio">{precio}</p>
      <p className="detalle">Precio vigente al {new Date(producto.actualizadoEn).toLocaleString('es-CL')}. Queda fijo al crear el pedido.</p>
      <p><Enlace a={construir('producto', { id: producto.id })} className="compra-ficha">Ver la ficha del producto</Enlace></p>
    </div>
  </div>
}

// Espacio de una sección antes de crear el pedido: no monta la ranura ni llama a ninguna API.
function SinPedido({ ranura, que }) {
  return <div className="pendiente">
    <p className="pendiente-celula">Espacio de la célula {ranuras[ranura].celula}</p>
    <p>{que}: <em>se muestra cuando se cree el pedido</em>.</p>
  </div>
}
