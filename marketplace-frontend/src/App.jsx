import React, { useEffect } from 'react'
import { Anuncios } from './comun/Anuncios.jsx'
import { Cabecera } from './comun/Cabecera.jsx'
import { Lateral } from './comun/Lateral.jsx'
import { Pie } from './comun/Pie.jsx'
import { useRuta } from './comun/navegacion.jsx'
import { Ayuda } from './secciones/a-catalogo/Ayuda.jsx'
import { Catalogo } from './secciones/a-catalogo/Catalogo.jsx'
import { ComoComprar } from './secciones/a-catalogo/ComoComprar.jsx'
import { NoEncontrada } from './secciones/a-catalogo/NoEncontrada.jsx'
import { ProveedorCatalogo } from './secciones/a-catalogo/datos.jsx'
import { Producto } from './secciones/a-catalogo/Producto.jsx'
import { Seguimiento } from './secciones/a-catalogo/Seguimiento.jsx'
import { BuscarPedido } from './secciones/a-catalogo/BuscarPedido.jsx'

function Pagina() {
  const { ruta } = useRuta()
  switch (ruta.id) {
    case 'catalogo': return <Catalogo />
    case 'producto': return <Producto key={ruta.params.id} id={ruta.params.id} />
    case 'buscar-pedido': return <BuscarPedido />
    case 'seguimiento': return <Seguimiento key={ruta.params.pedidoId} pedidoId={ruta.params.pedidoId} />
    case 'como-comprar': return <ComoComprar />
    case 'ayuda': return <Ayuda />
    default: return <NoEncontrada />
  }
}

const titulos = { catalogo: 'Catálogo', producto: 'Producto', seguimiento: 'Seguimiento', 'buscar-pedido': 'Consultar compra', 'como-comprar': 'Cómo comprar', ayuda: 'Preguntas frecuentes', 'no-encontrada': 'Página no encontrada' }

// Estructura: anuncios · cabecera fija (categorías + buscador) · barra lateral fija de precio + contenido · pie.
export default function App() {
  const { ruta } = useRuta()
  useEffect(() => { document.title = `${titulos[ruta.id]} · Mercado Común` }, [ruta.id])
  return <ProveedorCatalogo>
    <a href="#contenido" className="saltar">Saltar al contenido</a>
    <Anuncios />
    <Cabecera />
    <div className="marco">
      <Lateral />
      <main id="contenido"><Pagina /></main>
    </div>
    <Pie />
  </ProveedorCatalogo>
}
