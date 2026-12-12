import React from 'react'
import { Enlace, useRuta } from './comun/navegacion.jsx'

function Pagina() {
  const { ruta } = useRuta()
  switch (ruta.id) {
    case 'catalogo': return <section><h2>Catálogo</h2></section>
    case 'producto': return <section><h2>Producto {ruta.params.id}</h2></section>
    case 'seguimiento': return <section><h2>Seguimiento del pedido {ruta.params.pedidoId}</h2></section>
    default: return <section><h2>Página no encontrada</h2><Enlace a="/">Volver al catálogo</Enlace></section>
  }
}

export default function App() {
  return <>
    <header className="cabecera">
      <Enlace a="/" className="marca">Mercado Común</Enlace>
      <nav aria-label="Navegación principal"><Enlace a="/">Catálogo</Enlace></nav>
    </header>
    <main><Pagina /></main>
  </>
}
