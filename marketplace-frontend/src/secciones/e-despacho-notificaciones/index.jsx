// Sección de la célula E. Reemplazar el contenido de cada componente; mantener los nombres exportados.
// Propiedades disponibles: ver docs/COMO-AGREGAR-TU-SECCION.md.
import React from 'react'
import { Pendiente } from '../Pendiente.jsx'

export function EstadoDespacho() {
  return <Pendiente celula="E" que="Estado del despacho" />
}

export function Notificaciones() {
  return <Pendiente celula="E" que="Notificaciones" />
}

