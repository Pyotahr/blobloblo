import React from 'react'
import { EnlacePedidos } from '../../comun/EnlacePedidos.jsx'
import { Enlace } from '../../comun/navegacion.jsx'

// Página 404 del frontend (célula A): una dirección que no existe en el sitio.
export function NoEncontrada() {
  return <section className="no-encontrada" aria-labelledby="titulo-404">
    <svg viewBox="0 0 120 120" aria-hidden="true" className="no-encontrada-icono">
      <path d="M30 44h60l-5 52a8 8 0 0 1-8 7H43a8 8 0 0 1-8-7z" fill="currentColor" opacity=".12" />
      <path d="M30 44h60l-5 52a8 8 0 0 1-8 7H43a8 8 0 0 1-8-7zM46 44v-6a14 14 0 0 1 28 0v6" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" />
      <text x="60" y="86" textAnchor="middle" fontSize="22" fontWeight="700" fill="currentColor">?</text>
    </svg>
    <p className="no-encontrada-codigo">Error 404</p>
    <h1 id="titulo-404">Esta página no existe</h1>
    <p className="pagina-info-intro">Puede que el enlace esté incompleto o que la dirección se haya escrito mal.</p>
    <div className="no-encontrada-acciones">
      <Enlace a="/" className="boton-enlace">Ir al catálogo</Enlace>
      <EnlacePedidos className="boton-enlace boton-enlace-suave">Consultar compra</EnlacePedidos>
    </div>
  </section>
}
