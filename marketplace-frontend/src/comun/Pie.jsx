import React, { useRef, useState } from 'react'
import { TextoLegal } from '../secciones/a-catalogo/Legal.jsx'
import { DOCUMENTOS } from '../secciones/a-catalogo/legales.js'
import { Enlace } from './navegacion.jsx'

const CONTACTO = 'pcarvajall@utem.cl'

const AYUDA = [['/ayuda', 'Preguntas frecuentes']]

// Pie común (célula A): marca, ayuda y «Sobre este sitio» en un modal.
// Sin sellos, medios de pago, Compra Protegida, envíos ni devoluciones: el Hito 1 no los asigna a ninguna célula.
export function Pie() {
  const dialogo = useRef(null)
  const [doc, setDoc] = useState(null)
  const abrir = (clave) => { setDoc(clave); dialogo.current?.showModal() }
  const cerrar = () => dialogo.current?.close()
  const boton = (clave, texto) => <button type="button" className="pie-boton" aria-haspopup="dialog" onClick={() => abrir(clave)}>{texto}</button>

  return <footer className="pie">
    <div className="pie-columnas">
      <div className="pie-marca">
        <p className="pie-logo">Mercado <strong>Común</strong></p>
        <p>Catálogo con precios en pesos chilenos y seguimiento de cada pedido con su código.</p>
        <p className="pie-contacto">Contacto: <a href={`mailto:${CONTACTO}`}>{CONTACTO}</a></p>
      </div>
      <nav aria-label="Ayuda">
        <p className="pie-titulo">Ayuda</p>
        <ul>{AYUDA.map(([a, t]) => <li key={a}><Enlace a={a}>{t}</Enlace></li>)}</ul>
      </nav>
      <div>
        <p className="pie-titulo">Este sitio</p>
        <ul><li>{boton('acerca', 'Sobre este sitio')}</li></ul>
      </div>
    </div>
    <div className="pie-final">
      <p>© 2026 Mercado Común</p>
      <p className="pie-aviso">Prototipo académico · Arquitectura de Software UTEM 2026 · Pago y despacho simulados</p>
    </div>

    <dialog ref={dialogo} className="modal" aria-labelledby="titulo-modal" onClick={(e) => { if (e.target === dialogo.current) cerrar() }}>
      {doc && <div className="modal-caja">
        <div className="modal-cabeza">
          <h2 id="titulo-modal">{DOCUMENTOS[doc].titulo}</h2>
          <button type="button" className="modal-cerrar" onClick={cerrar} aria-label="Cerrar">×</button>
        </div>
        <div className="modal-cuerpo"><TextoLegal doc={doc} /></div>
      </div>}
    </dialog>
  </footer>
}
