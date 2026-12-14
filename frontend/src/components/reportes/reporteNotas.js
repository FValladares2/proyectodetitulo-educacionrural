// Datos del reporte de notas, sin dependencias del PDF para poder probarlos por separado.
// Las calificaciones se muestran tal como se ingresaron (no se asume una escala), y el promedio
// considera solo las entregas calificadas: "Sin calificar" y "Sin entregar" no cuentan.

const SIN_ENTREGAR = 'Sin entregar'
const SIN_CALIFICAR = 'Sin calificar'

/** Celda de una tarea: la calificación, o por qué no la hay. */
const celdaDe = (entrega) => {
  if (!entrega) return { tipo: 'sin-entregar', texto: SIN_ENTREGAR, valor: null }
  if (entrega.calificacion === null || entrega.calificacion === undefined) {
    return { tipo: 'sin-calificar', texto: SIN_CALIFICAR, valor: null }
  }
  return { tipo: 'nota', texto: String(entrega.calificacion), valor: entrega.calificacion }
}

/** Promedio simple de las celdas con nota; null si no hay ninguna. */
const promedioDe = (celdas) => {
  const notas = celdas.filter((c) => c.tipo === 'nota').map((c) => c.valor)
  if (notas.length === 0) return null
  return notas.reduce((suma, n) => suma + n, 0) / notas.length
}

// hasta dos decimales, sin ceros sobrantes (6.5, 6.25, 6.33)
const formatearPromedio = (promedio) =>
  promedio === null ? '—' : String(Math.round(promedio * 100) / 100)

/**
 * Arma las filas del reporte a partir de la respuesta del endpoint de calificaciones.
 * @returns {{ filas: object[], promediosTarea: (number|null)[] }}
 *   cada fila: { _id, nombre, correo, integrante, celdas, entregas, promedio }, con una celda
 *   y una entrega (o null) por tarea, en el orden de `datos.tareas`
 */
const armarReporte = (datos) => {
  const porClave = new Map((datos.entregas || []).map((e) => [`${e.id_tarea}:${e.id_usuario}`, e]))
  const filas = (datos.estudiantes || []).map((estudiante) => {
    const entregas = datos.tareas.map(
      (tarea) => porClave.get(`${tarea._id}:${estudiante._id}`) ?? null,
    )
    const celdas = entregas.map(celdaDe)
    return { ...estudiante, entregas, celdas, promedio: promedioDe(celdas) }
  })
  const promediosTarea = datos.tareas.map((_, i) => promedioDe(filas.map((f) => f.celdas[i])))
  return { filas, promediosTarea }
}

// "Guía N°1: Fracciones" -> "guia-n1-fracciones"
const aSlug = (texto) =>
  String(texto || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)

// con `estudiante`, el reporte propio de ese estudiante
const nombreArchivo = (datos, tarea = null, estudiante = null) => {
  const fecha = new Date(datos.generado_en || Date.now())
  const dia = [
    fecha.getFullYear(),
    String(fecha.getMonth() + 1).padStart(2, '0'),
    String(fecha.getDate()).padStart(2, '0'),
  ].join('-')
  const partes = [
    'notas',
    aSlug(datos.asignatura?.nombre),
    tarea && aSlug(tarea.titulo),
    estudiante && aSlug(estudiante.nombre),
    dia,
  ]
  return `${partes.filter(Boolean).join('_')}.pdf`
}

export {
  SIN_CALIFICAR,
  SIN_ENTREGAR,
  armarReporte,
  celdaDe,
  formatearPromedio,
  nombreArchivo,
  promedioDe,
}
