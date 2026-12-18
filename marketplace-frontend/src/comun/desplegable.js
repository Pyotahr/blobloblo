import { useEffect } from 'react'

// useCerrarFuera cierra un panel desplegable al hacer clic fuera de `caja` o con Escape (devuelve el foco a `boton`).
export function useCerrarFuera(abierto, cerrar, caja, boton) {
  useEffect(() => {
    if (!abierto) return undefined
    const fuera = (e) => { if (!caja.current?.contains(e.target)) cerrar() }
    const tecla = (e) => { if (e.key === 'Escape') { cerrar(); boton?.current?.focus() } }
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', tecla)
    return () => { document.removeEventListener('mousedown', fuera); document.removeEventListener('keydown', tecla) }
  }, [abierto, cerrar, caja, boton])
}
