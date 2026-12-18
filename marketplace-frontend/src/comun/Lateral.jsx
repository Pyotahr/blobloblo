import React, { useState } from 'react'
import { useCatalogo } from '../secciones/a-catalogo/datos.jsx'
import { filtrar, limitesValidos, ORDENES, parsePrecio, precioExtremos } from '../secciones/a-catalogo/filtros.js'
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
  // Cuántos productos verá el cliente con los filtros actuales (mismo cálculo que la grilla del catálogo).
  const cuantos = resultado?.estado === 'exito'
    ? filtrar(resultado.datos, { texto: query.q ?? '', categoria: query.categoria ?? '', min, max, orden: ORDENES[query.orden] ? query.orden : 'destacados' }).length
    : null
  const verResultados = () => {
    setAbierto(false)
    if (!enCatalogo) navegar(conFiltros(query, {}))
    requestAnimationFrame(() => {
      // La cabecera es fija y su alto cambia según el ancho: se descuenta para que no tape el conteo.
      const alto = document.querySelector('.cabecera')?.getBoundingClientRect().height ?? 0
      document.documentElement.style.setProperty('--alto-cabecera', `${Math.ceil(alto)}px`)
      document.getElementById('resultados')?.scrollIntoView({ block: 'start' })
    })
  }

  return <aside className={`lateral${abierto ? ' lateral-abierto' : ''}`} aria-label="Filtros e información">
    <button type="button" className="lateral-menu" aria-expanded={abierto} aria-controls="lateral-contenido" onClick={() => setAbierto((v) => !v)}>
      {abierto ? 'Cerrar filtros' : 'Filtros e información'}
    </button>
    <div id="lateral-contenido" className="lateral-contenido">
      <section className="lateral-bloque" aria-labelledby="titulo-precio">
        <h2 id="titulo-precio" className="lateral-grupo">Precio</h2>
        <div className="precio-manual">
          <CampoPrecio etiqueta="Desde" valor={min} sugerido={extremos.min} respaldo="mínimo" validos={validos}
            onCambio={(n) => aplicar({ min: n })} onListo={() => setAbierto(false)} />
          <CampoPrecio etiqueta="Hasta" valor={max} sugerido={extremos.max} respaldo="máximo" validos={validos}
            onCambio={(n) => aplicar({ max: n })} onListo={() => setAbierto(false)} />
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
        {/* Solo en pantallas angostas (CSS): el panel tapa la grilla, así que este botón lo cierra y lleva a los resultados. */}
        {cuantos !== null && <button type="button" className="ver-resultados" onClick={verResultados}>
          Ver {cuantos} {cuantos === 1 ? 'producto' : 'productos'}
        </button>}
      </section>

      <nav className="lateral-bloque" aria-label="Mis compras">
        <h2 className="lateral-grupo">Mis compras</h2>
        <EnlacePedidos className="lateral-enlace" aria-current={ruta.id === 'buscar-pedido' || ruta.id === 'seguimiento' ? 'page' : undefined}>Seguimiento</EnlacePedidos>
      </nav>

      <nav className="lateral-bloque" aria-label="Información">
        <h2 className="lateral-grupo">Información</h2>
        <Enlace a="/ayuda" className="lateral-enlace" aria-current={ruta.id === 'ayuda' ? 'page' : undefined}>Preguntas frecuentes</Enlace>
      </nav>
    </div>
  </aside>
}

// CampoPrecio: mientras se escribe guarda solo los dígitos tal cual (sin punto de miles), para que el cursor no
// salte y borrar funcione en teléfonos; el punto de miles se pone al salir de la casilla. «Listo» del teclado la cierra.
function CampoPrecio({ etiqueta, valor, sugerido, respaldo, validos, onCambio, onListo }) {
  const [texto, setTexto] = useState(null) // null = no se está editando: se muestra el valor de la URL formateado
  // Si el valor cambió desde fuera (un atajo de rango, «Quitar filtro»), manda la URL y no lo escrito.
  const editando = texto !== null && parsePrecio(texto) === valor
  return <label className="precio-campo">
    <span>{etiqueta}</span>
    <span className="precio-caja"><span aria-hidden="true">$</span>
      <input inputMode="numeric" pattern="[0-9]*" enterKeyHint="done" autoComplete="off"
        value={editando ? texto : miles(valor)} placeholder={sugerido !== null ? miles(sugerido) : respaldo}
        aria-invalid={!validos} aria-describedby={validos ? undefined : 'precio-error'}
        onFocus={() => setTexto(valor === null ? '' : String(valor))}
        onChange={(e) => { const solo = e.target.value.replace(/\D/g, '').slice(0, 9); setTexto(solo); onCambio(parsePrecio(solo)) }}
        onBlur={() => setTexto(null)}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); onListo() } }} />
    </span>
  </label>
}
