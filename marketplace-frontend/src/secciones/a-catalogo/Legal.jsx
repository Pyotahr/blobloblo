import React from 'react'
import { DOCUMENTOS } from './legales.js'

// TextoLegal: texto de «Sobre este sitio», que se muestra en un modal del pie.
export function TextoLegal({ doc }) {
  const d = DOCUMENTOS[doc]
  if (!d) return null
  return <div className="legal-texto">
    {d.secciones.map(([id, t, parrafos]) => <section key={id} aria-label={t}>
      <h3>{t}</h3>
      {parrafos.map((p) => <p key={p}>{p}</p>)}
    </section>)}
  </div>
}
