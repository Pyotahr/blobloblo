import React, { useState } from 'react'
import { pages } from './pages.js'

export default function App() {
  const [selected, setSelected] = useState('catalogo')
  const page = pages.find((item) => item.id === selected)
  return <main>
    <header><p>Arquitectura de Software · UTEM</p><h1>Mercado Común</h1></header>
    <nav aria-label="Navegación principal">{pages.map((item) => <button key={item.id} aria-current={selected === item.id ? 'page' : undefined} onClick={() => setSelected(item.id)}>{item.title}</button>)}</nav>
    <section aria-labelledby="page-title"><h2 id="page-title">{page.title}</h2><p>{page.description}</p><p className="notice">Base docente: esta pantalla todavía no realiza operaciones de negocio.</p></section>
  </main>
}
