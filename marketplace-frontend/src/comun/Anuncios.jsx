import React, { useEffect, useState } from 'react'
import { ANUNCIOS } from './marketing.js'
import { EnlacePedidos } from './EnlacePedidos.jsx'
import { Enlace } from './navegacion.jsx'

const INTERVALO_MS = 2000
const N = ANUNCIOS.length

const sinMovimiento = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

// Carrusel de anuncios (célula A): avanza solo cada 2 s deslizándose hacia la izquierda.
// La pista lleva una copia del primer anuncio al final: al llegar a ella se vuelve al inicio sin animación,
// así el ciclo se ve continuo. Se pausa con el mouse o el foco (para poder leer o hacer clic).
export function Anuncios() {
  const [pos, setPos] = useState(0)
  const [animar, setAnimar] = useState(true)
  const [pausado, setPausado] = useState(false)
  const reducir = sinMovimiento()

  useEffect(() => {
    if (pausado) return undefined
    const t = setInterval(() => { setAnimar(!reducir); setPos((p) => (reducir ? (p + 1) % N : Math.min(p + 1, N))) }, INTERVALO_MS)
    return () => clearInterval(t)
  }, [pausado, reducir])

  // Al terminar de deslizarse hasta la copia, salta al original sin animación.
  const alTerminar = () => { if (pos >= N) { setAnimar(false); setPos(0) } }
  const adelante = () => { setAnimar(!reducir); setPos((p) => (p >= N ? 1 : reducir ? (p + 1) % N : p + 1)) }
  const atras = () => {
    if (pos > 0 && pos < N) { setAnimar(!reducir); setPos(pos - 1); return }
    // Desde el primero: se ubica en la copia sin animación y luego se desliza al último.
    setAnimar(false); setPos(N)
    requestAnimationFrame(() => requestAnimationFrame(() => { setAnimar(!reducir); setPos(N - 1) }))
  }
  const visible = pos % N

  return <div className="anuncios" role="region" aria-roledescription="carrusel" aria-label="Novedades de la tienda"
    onMouseEnter={() => setPausado(true)} onMouseLeave={() => setPausado(false)}
    onFocus={() => setPausado(true)} onBlur={() => setPausado(false)}>
    <button type="button" className="anuncios-flecha" onClick={atras} aria-label="Anuncio anterior">‹</button>
    <div className="anuncios-ventana" aria-live={pausado ? 'polite' : 'off'}>
      <ul className={`anuncios-pista pos-${pos}${animar ? '' : ' sin-animacion'}`} onTransitionEnd={alTerminar}>
        {[...ANUNCIOS, ANUNCIOS[0]].map((an, i) => {
          const oculto = i !== pos
          return <li key={i} className="anuncios-texto" aria-hidden={oculto} aria-roledescription="anuncio" aria-label={`${(i % N) + 1} de ${N}`}>
            <IconoAnuncio nombre={an.icono} />
            <Destino anuncio={an} oculto={oculto} />
          </li>
        })}
      </ul>
    </div>
    <button type="button" className="anuncios-flecha" onClick={adelante} aria-label="Anuncio siguiente">›</button>
    <ol className="anuncios-puntos" aria-hidden="true">
      {ANUNCIOS.map((_, i) => <li key={i} className={i === visible ? 'activo' : undefined} />)}
    </ol>
  </div>
}

// El anuncio de «Consultar compra» va a /seguimiento (pide el código); el otro, al catálogo.
function Destino({ anuncio, oculto }) {
  const tab = oculto ? -1 : undefined
  if (anuncio.pedidos) return <EnlacePedidos tabIndex={tab}>{anuncio.texto}</EnlacePedidos>
  if (anuncio.a) return <Enlace a={anuncio.a} tabIndex={tab}>{anuncio.texto}</Enlace>
  return <span>{anuncio.texto}</span>
}

// Un ícono simple por mensaje. Decorativo.
const ICONOS = {
  lupa: <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20 20l-4-4" />,
  bolsa: <path d="M5 8h14l-1.5 12h-11z M9 8V6a3 3 0 0 1 6 0v2" />,
}

function IconoAnuncio({ nombre }) {
  return <svg viewBox="0 0 24 24" aria-hidden="true" className="anuncios-icono">{ICONOS[nombre]}</svg>
}
