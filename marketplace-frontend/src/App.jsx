import React, { useEffect } from 'react'
import { Lateral } from './comun/Lateral.jsx'
import { useRuta } from './comun/navegacion.jsx'
import { Acerca } from './secciones/a-catalogo/Acerca.jsx'
import { Catalogo } from './secciones/a-catalogo/Catalogo.jsx'
import { ComoComprar } from './secciones/a-catalogo/ComoComprar.jsx'
import { MisPedidos } from './secciones/a-catalogo/MisPedidos.jsx'
import { NoEncontrada } from './secciones/a-catalogo/NoEncontrada.jsx'
import { ProveedorCatalogo } from './secciones/a-catalogo/datos.jsx'
import { Producto } from './secciones/a-catalogo/Producto.jsx'
import { Seguimiento } from './secciones/a-catalogo/Seguimiento.jsx'

function Pagina() {
  const { ruta } = useRuta()
  switch (ruta.id) {
    case 'catalogo': return <Catalogo />
    case 'producto': return <Producto key={ruta.params.id} id={ruta.params.id} />
    case 'seguimiento': return <Seguimiento key={ruta.params.pedidoId} pedidoId={ruta.params.pedidoId} />
    case 'mis-pedidos': return <MisPedidos />
    case 'como-comprar': return <ComoComprar />
    case 'acerca': return <Acerca />
    default: return <NoEncontrada />
  }
}

const titulos = { catalogo: 'Catálogo', producto: 'Producto', seguimiento: 'Seguimiento', 'mis-pedidos': 'Mis pedidos', 'como-comprar': 'Cómo comprar', acerca: 'Sobre este sitio', 'no-encontrada': 'Página no encontrada' }

export default function App() {
  const { ruta } = useRuta()
  useEffect(() => { document.title = `${titulos[ruta.id]} · Mercado Común` }, [ruta.id])
  return <ProveedorCatalogo>
    <a href="#contenido" className="saltar">Saltar al contenido</a>
    <div className="marco">
      <Lateral />
      <div className="principal">
        <main id="contenido"><Pagina /></main>
        <footer className="pie">Arquitectura de Software · UTEM 2026 · Prototipo académico, sin pagos reales</footer>
      </div>
    </div>
  </ProveedorCatalogo>
}
