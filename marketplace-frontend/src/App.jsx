import React, { useEffect } from 'react'
import { Enlace, useRuta } from './comun/navegacion.jsx'
import { Catalogo } from './secciones/a-catalogo/Catalogo.jsx'
import { Producto } from './secciones/a-catalogo/Producto.jsx'
import { Seguimiento } from './secciones/a-catalogo/Seguimiento.jsx'

function Pagina() {
  const { ruta } = useRuta()
  switch (ruta.id) {
    case 'catalogo': return <Catalogo />
    case 'producto': return <Producto key={ruta.params.id} id={ruta.params.id} />
    case 'seguimiento': return <Seguimiento key={ruta.params.pedidoId} pedidoId={ruta.params.pedidoId} />
    default: return <section><h1>Página no encontrada</h1><p><Enlace a="/">Volver al catálogo</Enlace></p></section>
  }
}

const titulos = { catalogo: 'Catálogo', producto: 'Producto', seguimiento: 'Seguimiento', 'no-encontrada': 'Página no encontrada' }

export default function App() {
  const { ruta } = useRuta()
  useEffect(() => { document.title = `${titulos[ruta.id]} · Mercado Común` }, [ruta.id])
  return <>
    <a href="#contenido" className="saltar">Saltar al contenido</a>
    <header className="cabecera">
      <Enlace a="/" className="marca">Mercado Común</Enlace>
      <nav aria-label="Navegación principal"><Enlace a="/" aria-current={ruta.id === 'catalogo' ? 'page' : undefined}>Catálogo</Enlace></nav>
    </header>
    <main id="contenido"><Pagina /></main>
    <footer className="pie">Arquitectura de Software · UTEM 2026 · Prototipo académico, sin pagos reales</footer>
  </>
}
