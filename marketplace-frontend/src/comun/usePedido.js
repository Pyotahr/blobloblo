import { useCallback, useEffect, useState } from 'react'
import { pedir } from './http.js'

// usePedido hace una llamada GET al montar y expone reintentar(). Cancela si el componente se desmonta.
export function usePedido(baseUrl, ruta) {
  const [resultado, setResultado] = useState(null)
  const [intento, setIntento] = useState(0)
  useEffect(() => {
    const control = new AbortController()
    let vigente = true
    pedir(baseUrl, ruta, { signal: control.signal }).then((r) => { if (vigente) setResultado(r) })
    return () => { vigente = false; control.abort() }
  }, [baseUrl, ruta, intento])
  const reintentar = useCallback(() => { setResultado(null); setIntento((n) => n + 1) }, [])
  return [resultado, reintentar]
}
