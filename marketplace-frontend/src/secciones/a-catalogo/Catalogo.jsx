import React, { useMemo, useState } from 'react'
import { useConfig } from '../../comun/configuracion.jsx'
import { conFiltros } from '../../comun/consulta.js'
import { Estado } from '../../comun/estado.jsx'
import { formatearPrecio } from '../../comun/formato.js'
import { Enlace, useRuta } from '../../comun/navegacion.jsx'
import { Ranura } from '../../comun/Ranura.jsx'
import { construir } from '../../comun/rutas.js'
import { Destacados } from './Destacados.jsx'
import { useCatalogo } from './datos.jsx'
import { TarjetasFantasma } from './Fantasmas.jsx'
import { categoriaDe, filtrar, ORDENES, parsePrecio, SIN_CATEGORIA } from './filtros.js'
import { Imagen } from './Imagen.jsx'

// Pantalla de catálogo (célula A): GET /api/v1/productos del contrato v4.
// Búsqueda, categoría y precio llegan por la URL (cabecera fija y barra lateral); el filtrado es en el navegador.
export function Catalogo() {
  const [resultado, reintentar] = useCatalogo()
  const { ruta, navegar } = useRuta()
  const query = ruta.query ?? {}
  const categoria = query.categoria ?? ''
  const texto = query.q ?? ''
  const orden = ORDENES[query.orden] ? query.orden : 'destacados'
  const min = parsePrecio(query.min)
  const max = parsePrecio(query.max)
  const portada = !categoria && !texto && min === null && max === null

  return <section aria-labelledby="titulo-catalogo" className="catalogo">
    {portada && <>
      <header className="portada">
        <p className="portada-antetitulo">Mercado Común</p>
        <h1 id="titulo-catalogo">Todo el catálogo</h1>
        {/* Hito 1: catálogo de A (§3.2.1 caso 1), disponibilidad de C (§6.3), compra de B (§6.2) y seguimiento por pedidoId (§3.2.1 caso 7). */}
        <p className="portada-texto">Elige un producto, revisa su disponibilidad y cómpralo. Con el código del pedido consultas su seguimiento.</p>
      </header>
      {resultado?.estado === 'exito' && <Destacados productos={resultado.datos} />}
    </>}

    <div className="resultados-cabeza">
      {portada
        ? <h2 className="resultados-titulo">Todos los productos</h2>
        : <h1 id="titulo-catalogo" className="resultados-titulo">{texto ? <>Resultados para «{texto}»</> : categoria || 'Productos'}{texto && categoria && <span className="resultados-en"> en {categoria}</span>}</h1>}
      <label className="orden">
        <span>Ordenar</span>
        <select value={orden} onChange={(e) => navegar(conFiltros(query, { orden: e.target.value }), { reemplazar: true })}>
          {Object.entries(ORDENES).map(([valor, etiqueta]) => <option key={valor} value={valor}>{etiqueta}</option>)}
        </select>
      </label>
    </div>

    <Estado resultado={resultado} vacio="Todavía no hay productos publicados." reintentar={reintentar} cargando={<TarjetasFantasma />}>
      {(productos) => <Listado productos={productos} categoria={categoria} texto={texto} orden={orden} min={min} max={max} />}
    </Estado>
  </section>
}

// POR_PAGINA: con más de 100 productos la grilla se muestra por partes («Mostrar más»).
const POR_PAGINA = 24

function Listado({ productos, categoria, texto, orden, min, max }) {
  // Al cambiar cualquier filtro se vuelve a la primera página (la firma identifica la combinación).
  const firma = `${texto}|${categoria}|${min}|${max}|${orden}`
  const [pagina, setPagina] = useState({ firma, n: POR_PAGINA })
  const limite = pagina.firma === firma ? pagina.n : POR_PAGINA
  const visibles = useMemo(() => filtrar(productos, { texto, categoria, min, max, orden }), [productos, texto, categoria, min, max, orden])
  const config = useConfig()
  const { navegar } = useRuta()
  return <>
    <p id="resultados" className="conteo" aria-live="polite">{visibles.length} {visibles.length === 1 ? 'producto' : 'productos'}{visibles.length > limite && ` · mostrando ${limite}`}</p>
    {visibles.length === 0
      ? <div className="aviso sin-resultados"><p>No encontramos productos con esos filtros.</p>
          <p><Enlace a="/" className="boton-enlace">Quitar todos los filtros</Enlace></p></div>
      : <ul className="grilla">
          {visibles.slice(0, limite).map((p) => {
            const precio = formatearPrecio(p.precio, p.moneda)
            const cat = categoriaDe(p)
            return <li key={p.id} className="tarjeta">
              <Enlace a={construir('producto', { id: p.id })} className="tarjeta-enlace">
                <div className="tarjeta-media">
                  <Imagen producto={p} />
                </div>
                <div className="tarjeta-cuerpo">
                  {cat !== SIN_CATEGORIA && <p className="tarjeta-categoria">{cat}</p>}
                  <h2>{p.nombre}</h2>
                  <p className="descripcion">{p.descripcion}</p>
                  <div className="tarjeta-pie">
                    <p className="precio">{precio ?? 'Precio no disponible'}</p>
                    <span className="tarjeta-accion" aria-hidden="true">Ver producto →</span>
                  </div>
                </div>
              </Enlace>
              {/* Ranura de la célula C (Hito 1 §1.2 y §3.2.1 casos 1 y 5): disponibilidad por producto. Fuera del enlace. */}
              <Ranura nombre="catalogo.disponibilidad" producto={p} config={config} navegar={navegar} />
            </li>
          })}
        </ul>}
    {visibles.length > limite && <div className="mas-productos">
      <p>Viste {limite} de {visibles.length} productos</p>
      <span className="mas-barra" aria-hidden="true"><span className={`avance-relleno avance-${Math.round((limite / visibles.length) * 10) * 10}`} /></span>
      <button type="button" onClick={() => setPagina({ firma, n: limite + POR_PAGINA })}>Mostrar más productos</button>
    </div>}
  </>
}
