import { Document, Page, StyleSheet, Text, View } from '@react-pdf/renderer'
import PropTypes from 'prop-types'
import { formatearFecha } from 'src/components/tareas/tareaFechas'
import { armarReporte, formatearPromedio } from './reporteNotas'

/*
 * Documento PDF del reporte de notas (@react-pdf/renderer). Solo se carga al descargar un
 * reporte (ver descargarReporteNotas.js), porque la biblioteca es pesada.
 * - Una tarea: hoja vertical con una fila por estudiante (fecha de envío, nota y comentario).
 * - Asignatura completa: hojas horizontales con una columna por tarea (T1, T2...) y el promedio
 *   de cada estudiante; sobre MAX_COLUMNAS tareas, las siguientes continúan en otra hoja.
 * - Un estudiante (vista 'estudiante'): hoja vertical con una fila por tarea (fecha de envío,
 *   nota y comentario) y su promedio.
 * Quienes ya no integran la asignatura se marcan con fondo rojo claro y un aviso.
 * Las fuentes estándar del PDF (Helvetica) incluyen los caracteres del español.
 */

const MAX_COLUMNAS = 10

const COLOR = {
  texto: '#212529',
  secundario: '#6c757d',
  borde: '#dee2e6',
  encabezado: '#f1f3f5',
  antiguo: '#fdecec',
  aviso: '#b42318',
}

const estilos = StyleSheet.create({
  pagina: {
    paddingTop: 36,
    paddingBottom: 48,
    paddingHorizontal: 36,
    fontFamily: 'Helvetica',
    fontSize: 9,
    color: COLOR.texto,
  },
  organizacion: {
    fontSize: 8,
    color: COLOR.secundario,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  titulo: { fontFamily: 'Helvetica-Bold', fontSize: 16, marginBottom: 2 },
  subtitulo: { fontSize: 11, marginBottom: 6 },
  meta: { fontSize: 8.5, color: COLOR.secundario, marginBottom: 2 },
  encabezado: {
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLOR.borde,
  },
  seccion: { fontFamily: 'Helvetica-Bold', fontSize: 10, marginBottom: 6 },
  clave: { flexDirection: 'row', marginBottom: 2 },
  claveCodigo: { fontFamily: 'Helvetica-Bold', width: 28 },
  claveTexto: { flex: 1 },
  tabla: { borderWidth: 0.75, borderColor: COLOR.borde, marginBottom: 10 },
  fila: {
    flexDirection: 'row',
    borderBottomWidth: 0.5,
    borderBottomColor: COLOR.borde,
  },
  filaEncabezado: { backgroundColor: COLOR.encabezado, fontFamily: 'Helvetica-Bold' },
  filaAntigua: { backgroundColor: COLOR.antiguo },
  filaPromedio: { backgroundColor: COLOR.encabezado },
  celda: { paddingVertical: 4, paddingHorizontal: 5 },
  centrada: { textAlign: 'center' },
  nombre: { fontFamily: 'Helvetica-Bold' },
  correo: { fontSize: 7.5, color: COLOR.secundario },
  aviso: { fontSize: 7, color: COLOR.aviso, marginTop: 1 },
  sinNota: { fontFamily: 'Helvetica-Oblique', color: COLOR.secundario, fontSize: 8 },
  negrita: { fontFamily: 'Helvetica-Bold' },
  vacio: { fontFamily: 'Helvetica-Oblique', color: COLOR.secundario, marginVertical: 8 },
  pie: {
    position: 'absolute',
    bottom: 20,
    left: 36,
    right: 36,
    flexDirection: 'row',
    justifyContent: 'space-between',
    fontSize: 7.5,
    color: COLOR.secundario,
  },
})

// columnas de la hoja de una tarea (vertical)
const ANCHO_TAREA = { estudiante: '34%', enviada: '19%', nota: '13%', comentario: '34%' }
// columnas de la hoja de un estudiante (vertical); la primera es la tarea
const ANCHO_PROPIO = { tarea: '34%', enviada: '19%', nota: '13%', comentario: '34%' }
// columnas de la hoja de la asignatura (horizontal); las de tareas reparten el resto
const ANCHO_ESTUDIANTE = 170
const ANCHO_PROMEDIO = 58

const Encabezado = ({ datos, tarea, estudiante }) => (
  <View style={estilos.encabezado}>
    {datos.organizacion?.nombre && (
      <Text style={estilos.organizacion}>{datos.organizacion.nombre}</Text>
    )}
    <Text style={estilos.titulo}>Reporte de calificaciones</Text>
    <Text style={estilos.subtitulo}>
      {datos.asignatura.nombre}
      {tarea ? ` · ${tarea.titulo}` : ''}
    </Text>
    {estudiante && (
      <Text style={estilos.meta}>
        Estudiante: {estudiante.nombre}
        {estudiante.correo ? ` · ${estudiante.correo}` : ''}
      </Text>
    )}
    {tarea && (
      <Text style={estilos.meta}>
        Apertura: {formatearFecha(tarea.apertura)} · Límite: {formatearFecha(tarea.limite)}
      </Text>
    )}
    {datos.docentes?.length > 0 && (
      <Text style={estilos.meta}>
        {datos.docentes.length === 1 ? 'Docente' : 'Docentes'}: {datos.docentes.join(', ')}
      </Text>
    )}
    <Text style={estilos.meta}>Generado el {formatearFecha(datos.generado_en)}</Text>
  </View>
)

Encabezado.propTypes = {
  datos: PropTypes.object.isRequired,
  tarea: PropTypes.object,
  estudiante: PropTypes.object,
}

const Pie = ({ datos }) => (
  <View style={estilos.pie} fixed>
    <Text>
      {datos.asignatura.nombre} · Reporte de calificaciones · {formatearFecha(datos.generado_en)}
    </Text>
    <Text render={({ pageNumber, totalPages }) => `Página ${pageNumber} de ${totalPages}`} />
  </View>
)

Pie.propTypes = { datos: PropTypes.object.isRequired }

// nombre sobre el correo, como en las tablas de usuarios e integrantes
const CeldaEstudiante = ({ fila, ancho }) => (
  <View style={[estilos.celda, { width: ancho }]}>
    <Text style={estilos.nombre}>{fila.nombre}</Text>
    {fila.correo ? <Text style={estilos.correo}>{fila.correo}</Text> : null}
    {!fila.integrante && <Text style={estilos.aviso}>Ya no integra la asignatura</Text>}
  </View>
)

CeldaEstudiante.propTypes = {
  fila: PropTypes.object.isRequired,
  ancho: PropTypes.oneOfType([PropTypes.number, PropTypes.string]).isRequired,
}

const TextoCelda = ({ celda, centrada = false }) => (
  <Text style={[celda.tipo === 'nota' ? null : estilos.sinNota, centrada && estilos.centrada]}>
    {celda.texto}
  </Text>
)

TextoCelda.propTypes = { celda: PropTypes.object.isRequired, centrada: PropTypes.bool }

const estiloFila = (fila) => [estilos.fila, !fila.integrante && estilos.filaAntigua]

const SinEstudiantes = () => <Text style={estilos.vacio}>La asignatura no tiene estudiantes.</Text>

// --- una tarea ---

const HojaTarea = ({ datos }) => {
  const tarea = datos.tareas[0]
  const { filas, promediosTarea } = armarReporte(datos)

  return (
    <Page size="A4" style={estilos.pagina}>
      <Encabezado datos={datos} tarea={tarea} />
      {filas.length === 0 ? (
        <SinEstudiantes />
      ) : (
        <View style={estilos.tabla}>
          <View style={[estilos.fila, estilos.filaEncabezado]} fixed>
            <Text style={[estilos.celda, { width: ANCHO_TAREA.estudiante }]}>Estudiante</Text>
            <Text style={[estilos.celda, { width: ANCHO_TAREA.enviada }]}>Enviada el</Text>
            <Text style={[estilos.celda, estilos.centrada, { width: ANCHO_TAREA.nota }]}>
              Calificación
            </Text>
            <Text style={[estilos.celda, { width: ANCHO_TAREA.comentario }]}>Comentario</Text>
          </View>
          {filas.map((fila) => {
            const entrega = fila.entregas[0]
            return (
              <View key={fila._id} style={estiloFila(fila)} wrap={false}>
                <CeldaEstudiante fila={fila} ancho={ANCHO_TAREA.estudiante} />
                <Text style={[estilos.celda, { width: ANCHO_TAREA.enviada }]}>
                  {entrega ? formatearFecha(entrega.enviada_en) : '—'}
                </Text>
                <View style={[estilos.celda, { width: ANCHO_TAREA.nota }]}>
                  <TextoCelda celda={fila.celdas[0]} centrada />
                </View>
                <Text style={[estilos.celda, { width: ANCHO_TAREA.comentario }]}>
                  {entrega?.comentario || ''}
                </Text>
              </View>
            )
          })}
        </View>
      )}
      {filas.length > 0 && (
        <Text>
          <Text style={estilos.negrita}>Promedio de la tarea: </Text>
          {promediosTarea[0] === null ? 'sin calificaciones' : formatearPromedio(promediosTarea[0])}
        </Text>
      )}
      <Pie datos={datos} />
    </Page>
  )
}

HojaTarea.propTypes = { datos: PropTypes.object.isRequired }

// --- un estudiante: sus propias notas ---

const HojaEstudiante = ({ datos }) => {
  const { filas } = armarReporte(datos)
  const fila = filas[0]

  return (
    <Page size="A4" style={estilos.pagina}>
      <Encabezado datos={datos} estudiante={fila} />
      {datos.tareas.length === 0 || !fila ? (
        <Text style={estilos.vacio}>La asignatura aún no tiene tareas.</Text>
      ) : (
        <>
          <View style={estilos.tabla}>
            <View style={[estilos.fila, estilos.filaEncabezado]} fixed>
              <Text style={[estilos.celda, { width: ANCHO_PROPIO.tarea }]}>Tarea</Text>
              <Text style={[estilos.celda, { width: ANCHO_PROPIO.enviada }]}>Enviada el</Text>
              <Text style={[estilos.celda, estilos.centrada, { width: ANCHO_PROPIO.nota }]}>
                Calificación
              </Text>
              <Text style={[estilos.celda, { width: ANCHO_PROPIO.comentario }]}>Comentario</Text>
            </View>
            {datos.tareas.map((tarea, i) => {
              const entrega = fila.entregas[i]
              return (
                <View key={tarea._id} style={estilos.fila} wrap={false}>
                  <View style={[estilos.celda, { width: ANCHO_PROPIO.tarea }]}>
                    <Text style={estilos.nombre}>{tarea.titulo}</Text>
                    <Text style={estilos.correo}>Límite: {formatearFecha(tarea.limite)}</Text>
                  </View>
                  <Text style={[estilos.celda, { width: ANCHO_PROPIO.enviada }]}>
                    {entrega ? formatearFecha(entrega.enviada_en) : '—'}
                  </Text>
                  <View style={[estilos.celda, { width: ANCHO_PROPIO.nota }]}>
                    <TextoCelda celda={fila.celdas[i]} centrada />
                  </View>
                  <Text style={[estilos.celda, { width: ANCHO_PROPIO.comentario }]}>
                    {entrega?.comentario || ''}
                  </Text>
                </View>
              )
            })}
          </View>
          <Text style={{ marginBottom: 4 }}>
            <Text style={estilos.negrita}>Promedio: </Text>
            {fila.promedio === null ? 'sin calificaciones' : formatearPromedio(fila.promedio)}
          </Text>
          <Text style={estilos.correo}>
            El promedio considera solo las entregas calificadas; &quot;Sin calificar&quot; y
            &quot;Sin entregar&quot; no se incluyen en el cálculo.
          </Text>
        </>
      )}
      <Pie datos={datos} />
    </Page>
  )
}

HojaEstudiante.propTypes = { datos: PropTypes.object.isRequired }

// --- asignatura completa ---

const TablaMatriz = ({ filas, promediosTarea, desde, hasta, conPromedio }) => {
  const indices = Array.from({ length: hasta - desde }, (_, i) => desde + i)
  const anchoTarea = { flex: 1 }
  return (
    <View style={estilos.tabla}>
      <View style={[estilos.fila, estilos.filaEncabezado]} fixed>
        <Text style={[estilos.celda, { width: ANCHO_ESTUDIANTE }]}>Estudiante</Text>
        {indices.map((i) => (
          <Text key={i} style={[estilos.celda, estilos.centrada, anchoTarea]}>
            T{i + 1}
          </Text>
        ))}
        {conPromedio && (
          <Text style={[estilos.celda, estilos.centrada, { width: ANCHO_PROMEDIO }]}>Promedio</Text>
        )}
      </View>
      {filas.map((fila) => (
        <View key={fila._id} style={estiloFila(fila)} wrap={false}>
          <CeldaEstudiante fila={fila} ancho={ANCHO_ESTUDIANTE} />
          {indices.map((i) => (
            <View key={i} style={[estilos.celda, anchoTarea, { justifyContent: 'center' }]}>
              <TextoCelda celda={fila.celdas[i]} centrada />
            </View>
          ))}
          {conPromedio && (
            <Text
              style={[
                estilos.celda,
                estilos.centrada,
                estilos.negrita,
                { width: ANCHO_PROMEDIO, alignSelf: 'center' },
              ]}
            >
              {formatearPromedio(fila.promedio)}
            </Text>
          )}
        </View>
      ))}
      <View style={[estilos.fila, estilos.filaPromedio]} wrap={false}>
        <Text style={[estilos.celda, estilos.negrita, { width: ANCHO_ESTUDIANTE }]}>
          Promedio de la tarea
        </Text>
        {indices.map((i) => (
          <Text key={i} style={[estilos.celda, estilos.centrada, estilos.negrita, anchoTarea]}>
            {formatearPromedio(promediosTarea[i])}
          </Text>
        ))}
        {conPromedio && <Text style={[estilos.celda, { width: ANCHO_PROMEDIO }]} />}
      </View>
    </View>
  )
}

TablaMatriz.propTypes = {
  filas: PropTypes.array.isRequired,
  promediosTarea: PropTypes.array.isRequired,
  desde: PropTypes.number.isRequired,
  hasta: PropTypes.number.isRequired,
  conPromedio: PropTypes.bool.isRequired,
}

const ClaveTareas = ({ tareas }) => (
  <View style={{ marginBottom: 12 }}>
    <Text style={estilos.seccion}>Tareas</Text>
    {tareas.map((tarea, i) => (
      <View key={tarea._id} style={estilos.clave} wrap={false}>
        <Text style={estilos.claveCodigo}>T{i + 1}</Text>
        <Text style={estilos.claveTexto}>
          {tarea.titulo}
          <Text style={{ color: COLOR.secundario }}>
            {'  '}· Límite: {formatearFecha(tarea.limite)}
          </Text>
        </Text>
      </View>
    ))}
  </View>
)

ClaveTareas.propTypes = { tareas: PropTypes.array.isRequired }

const HojasAsignatura = ({ datos }) => {
  const { filas, promediosTarea } = armarReporte(datos)
  const total = datos.tareas.length
  const grupos = []
  for (let desde = 0; desde < Math.max(total, 1); desde += MAX_COLUMNAS) {
    grupos.push({ desde, hasta: Math.min(desde + MAX_COLUMNAS, total) })
  }
  const sinContenido = total === 0 || filas.length === 0

  return grupos.map(({ desde, hasta }, g) => (
    <Page key={desde} size="A4" orientation="landscape" style={estilos.pagina}>
      {g === 0 ? (
        <>
          <Encabezado datos={datos} />
          {total === 0 ? (
            <Text style={estilos.vacio}>La asignatura aún no tiene tareas.</Text>
          ) : (
            <ClaveTareas tareas={datos.tareas} />
          )}
          {total > 0 && filas.length === 0 && <SinEstudiantes />}
        </>
      ) : (
        <Text style={estilos.seccion}>
          {datos.asignatura.nombre} · Tareas T{desde + 1} a T{hasta} (continuación)
        </Text>
      )}
      {!sinContenido && (
        <>
          {grupos.length > 1 && g === 0 && (
            <Text style={estilos.seccion}>
              Tareas T1 a T{hasta} (T{hasta + 1} a T{total} y el promedio, más adelante)
            </Text>
          )}
          <TablaMatriz
            filas={filas}
            promediosTarea={promediosTarea}
            desde={desde}
            hasta={hasta}
            conPromedio={g === grupos.length - 1}
          />
          {g === grupos.length - 1 && (
            <Text style={estilos.correo}>
              El promedio considera solo las entregas calificadas; &quot;Sin calificar&quot; y
              &quot;Sin entregar&quot; no se incluyen en el cálculo.
            </Text>
          )}
        </>
      )}
      <Pie datos={datos} />
    </Page>
  ))
}

HojasAsignatura.propTypes = { datos: PropTypes.object.isRequired }

const tituloDocumento = (datos, tareaUnica) => {
  const partes = ['Calificaciones', datos.asignatura.nombre]
  if (tareaUnica) partes.push(datos.tareas[0]?.titulo)
  if (datos.vista === 'estudiante') partes.push(datos.estudiantes[0]?.nombre)
  return partes.filter(Boolean).join(' · ')
}

/**
 * @param datos respuesta de GET /api/tarea/asignatura/:id/calificaciones; con
 *   `vista: 'estudiante'` se genera el reporte propio del estudiante
 * @param tareaUnica true para el reporte de una tarea (hoja vertical con comentarios)
 */
const ReporteNotasPdf = ({ datos, tareaUnica = false }) => {
  let hojas = <HojasAsignatura datos={datos} />
  if (datos.vista === 'estudiante') hojas = <HojaEstudiante datos={datos} />
  else if (tareaUnica) hojas = <HojaTarea datos={datos} />
  return (
    <Document title={tituloDocumento(datos, tareaUnica)} language="es">
      {hojas}
    </Document>
  )
}

ReporteNotasPdf.propTypes = {
  datos: PropTypes.shape({
    asignatura: PropTypes.shape({ nombre: PropTypes.string }).isRequired,
    organizacion: PropTypes.shape({ nombre: PropTypes.string }),
    docentes: PropTypes.arrayOf(PropTypes.string),
    vista: PropTypes.oneOf(['docente', 'estudiante']),
    generado_en: PropTypes.string,
    tareas: PropTypes.array.isRequired,
    estudiantes: PropTypes.array.isRequired,
    entregas: PropTypes.array.isRequired,
  }).isRequired,
  tareaUnica: PropTypes.bool,
}

export default ReporteNotasPdf
