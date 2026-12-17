import React, { useState } from 'react'
import { useCatalogo } from '../secciones/a-catalogo/datos.jsx'
import { limitesValidos, parsePrecio, precioExtremos } from '../secciones/a-catalogo/filtros.js'
import { conFiltros, RANGOS } from './consulta.js'
import { EnlacePedidos } from './EnlacePedidos.jsx'
import { Enlace, useRuta } from './navegacion.jsx'

// miles muestra 10000 como «10.000» en las casillas de precio.
const miles = (n) => (n === null ? '' : n.toLocaleString('es-CL'))

// Barra lateral izquierda fija (célula A): margen de precios siempre a mano, mis compras e información.
// El precio vive en la URL (?min=&max=): desde otra página, usarlo abre el catálogo ya filtrado.
// En pantallas angostas se pliega detrás del botón «Filtros».
export function Lateral() {
  const { ruta, navegar } = useRuta()
  const [abierto, setAbierto] = useState(false)
  const [resultado] = useCatalogo()
  const enCatalogo = ruta.id === 'catalogo'
  const query = enCatalogo ? ruta.query ?? {} : {}
  const min = parsePrecio(query.min)
  const max = parsePrecio(query.max)
  const validos = limitesValidos({ min, max })
  const extremos = precioExtremos(resultado?.estado === 'exito' ? resultado.datos : [])
  const aplicar = (cambios) => navegar(conFiltros(query, cambios), { reemplazar: enCatalogo })

  return <aside className={`lateral${abierto ? ' lateral-abierto' : ''}`} aria-label="Filtros e información">
    <button type="button" className="lateral-menu" aria-expanded={abierto} aria-controls="lateral-contenido" onClick={() => setAbierto((v) => !v)}>
      {abierto ? 'Cerrar filtros' : 'Filtros e información'}
    </button>
    <div id="lateral-contenido" className="lateral-contenido">
      <section className="lateral-bloque" aria-labelledby="titulo-precio">
        <h2 id="titulo-precio" className="lateral-grupo">Precio</h2>
        <div className="precio-manual">
          <label className="precio-campo">
            <span>Desde</span>
            <span className="precio-caja"><span aria-hidden="true">$</span>
              <input inputMode="numeric" autoComplete="off" value={miles(min)} placeholder={extremos.min !== null ? miles(extremos.min) : 'mínimo'}
                aria-invalid={!validos} aria-describedby={validos ? undefined : 'precio-error'}
                onChange={(e) => aplicar({ min: parsePrecio(e.target.value) })} />
            </span>
          </label>
          <label className="precio-campo">
            <span>Hasta</span>
            <span className="precio-caja"><span aria-hidden="true">$</span>
              <input inputMode="numeric" autoComplete="off" value={miles(max)} placeholder={extremos.max !== null ? miles(extremos.max) : 'máximo'}
                aria-invalid={!validos} aria-describedby={validos ? undefined : 'precio-error'}
                onChange={(e) => aplicar({ max: parsePrecio(e.target.value) })} />
            </span>
          </label>
        </div>
        {!validos && <p id="precio-error" className="precio-error" role="alert">«Desde» es mayor que «Hasta». Mientras tanto no se filtra por precio.</p>}
        <ul className="rangos">
          {RANGOS.map((r) => {
            const activo = min === r.min && max === r.max
            return <li key={r.etiqueta}>
              <button type="button" className="rango" aria-pressed={activo} onClick={() => aplicar(activo ? { min: null, max: null } : { min: r.min, max: r.max })}>{r.etiqueta}</button>
            </li>
          })}
        </ul>
        {(min !== null || max !== null) && <button type="button" className="boton-suave precio-limpiar" onClick={() => aplicar({ min: null, max: null })}>Quitar filtro de precio</button>}
      </section>

      <nav className="lateral-bloque" aria-label="Mis compras">
        <h2 className="lateral-grupo">Mis compras</h2>
        <EnlacePedidos className="lateral-enlace" aria-current={ruta.id === 'buscar-pedido' || ruta.id === 'seguimiento' ? 'page' : undefined}>Consultar compra</EnlacePedidos>
      </nav>

      <nav className="lateral-bloque" aria-label="Información">
        <h2 className="lateral-grupo">Información</h2>
        <Enlace a="/ayuda" className="lateral-enlace" aria-current={ruta.id === 'ayuda' ? 'page' : undefined}>Preguntas frecuentes</Enlace>
      </nav>
    </div>
  </aside>
}
