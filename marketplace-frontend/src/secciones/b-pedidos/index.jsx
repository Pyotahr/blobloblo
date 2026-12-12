// Sección de la célula B. Reemplazar el contenido de cada componente; mantener los nombres exportados.
// Propiedades disponibles: ver docs/COMO-AGREGAR-TU-SECCION.md.
import React from 'react'
import { Pendiente } from '../Pendiente.jsx'

export function Compra() {
  return <Pendiente celula="B" que="Crear pedido" />
}

export function EstadoPedido() {
  return <Pendiente celula="B" que="Estado del pedido" />
}

