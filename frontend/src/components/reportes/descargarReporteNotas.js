import { createElement, useState } from 'react'
import { ApiError } from 'src/services/apiClient'
import { fetchCalificaciones } from 'src/services/tareaServices'
import { nombreArchivo } from './reporteNotas'

/**
 * Genera en el navegador el PDF de notas de una asignatura (o de una de sus tareas) y lo
 * descarga. @react-pdf/renderer y el documento se importan aquí de forma dinámica, para que la
 * biblioteca (~1,5 MB) quede en un archivo aparte que solo se descarga al pedir un reporte.
 */
const descargarReporteNotas = async (idAsignatura, idTarea = null) => {
  const [datos, { pdf }, { default: ReporteNotasPdf }] = await Promise.all([
    fetchCalificaciones(idAsignatura, { id_tarea: idTarea || undefined }),
    import('@react-pdf/renderer'),
    import('./ReporteNotasPdf'),
  ])
  const tareaUnica = Boolean(idTarea)
  const blob = await pdf(createElement(ReporteNotasPdf, { datos, tareaUnica })).toBlob()

  const url = URL.createObjectURL(blob)
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombreArchivo(
    datos,
    tareaUnica ? datos.tareas[0] : null,
    datos.vista === 'estudiante' ? datos.estudiantes[0] : null,
  )
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  // algunos navegadores leen el enlace después del clic
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Estado de una descarga de notas para un botón: { descargar, descargando, error }. */
const useDescargaNotas = (idAsignatura, idTarea = null) => {
  const [descargando, setDescargando] = useState(false)
  const [error, setError] = useState('')

  const descargar = async () => {
    if (descargando) return
    setDescargando(true)
    setError('')
    try {
      await descargarReporteNotas(idAsignatura, idTarea)
    } catch (err) {
      console.error('Error al generar el reporte de notas:', err)
      // los errores de la API ya vienen explicados; los demás (p. ej. no se pudo cargar el
      // generador de PDF sin conexión) se resumen en un mensaje general
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo generar el reporte de notas. Revisa tu conexión e intenta de nuevo.',
      )
    } finally {
      setDescargando(false)
    }
  }

  return { descargar, descargando, error }
}

export { descargarReporteNotas, useDescargaNotas }
