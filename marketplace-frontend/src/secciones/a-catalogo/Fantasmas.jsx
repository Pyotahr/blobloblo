import React from 'react'

// Tarjetas «fantasma»: muestran la forma del contenido mientras llega la respuesta del catálogo.
// Son decorativas (aria-hidden); el lector de pantalla escucha solo «Cargando productos…».
export function TarjetasFantasma({ cantidad = 6 }) {
  return <div aria-busy="true">
    <p className="oculto" role="status">Cargando productos…</p>
    <p className="conteo fantasma fantasma-linea fantasma-corta" aria-hidden="true" />
    <ul className="grilla" aria-hidden="true">
      {Array.from({ length: cantidad }, (_, i) => <li key={i} className="tarjeta tarjeta-fantasma">
        <div className="imagen fantasma" />
        <div className="tarjeta-cuerpo">
          <span className="fantasma fantasma-linea fantasma-titulo" />
          <span className="fantasma fantasma-linea" />
          <span className="fantasma fantasma-linea fantasma-media" />
          <div className="tarjeta-pie"><span className="fantasma fantasma-linea fantasma-precio" /><span className="fantasma fantasma-linea fantasma-corta" /></div>
        </div>
      </li>)}
    </ul>
  </div>
}

export function FichaFantasma() {
  return <div aria-busy="true">
    <p className="oculto" role="status">Cargando producto…</p>
    <div className="detalle-producto" aria-hidden="true">
      <div className="imagen imagen-grande fantasma" />
      <div className="detalle-info">
        <span className="fantasma fantasma-linea fantasma-corta" />
        <span className="fantasma fantasma-linea fantasma-titulo-grande" />
        <span className="fantasma fantasma-linea fantasma-media" />
        <span className="fantasma fantasma-linea fantasma-precio-grande" />
        <span className="fantasma fantasma-bloque" />
        <span className="fantasma fantasma-bloque" />
      </div>
    </div>
  </div>
}
