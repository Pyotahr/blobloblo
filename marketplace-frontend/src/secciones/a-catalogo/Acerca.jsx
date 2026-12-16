import React from 'react'
import { Enlace } from '../../comun/navegacion.jsx'

// Página «Sobre este sitio» (célula A, apartado Información): lo justo para entender qué es el sitio.
export function Acerca() {
  return <section className="pagina-info" aria-labelledby="titulo-acerca">
    <nav className="migas" aria-label="Ruta de navegación"><span>Información</span><span aria-hidden="true">/</span><span>Sobre este sitio</span></nav>
    <h1 id="titulo-acerca">Sobre este sitio</h1>
    <div className="tarjeta-info">
      <p><strong>Mercado Común es un prototipo universitario</strong> del ramo Arquitectura de Software (UTEM, 2026).</p>
      <ul className="lista-info">
        <li>No se hacen pagos reales ni se envían productos.</li>
        <li>Los productos, precios y pedidos son de prueba.</li>
        <li>Cada parte del sitio la construye un equipo distinto: catálogo (A), pedidos (B), inventario (C), pagos (D) y despacho y avisos (E).</li>
      </ul>
    </div>
    <p><Enlace a="/" className="boton-enlace">Ir al catálogo</Enlace></p>
  </section>
}
