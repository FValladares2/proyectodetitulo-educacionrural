import {
  CAlert,
  CBadge,
  CButton,
  CFormInput,
  CListGroup,
  CListGroupItem,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CNav,
  CNavItem,
  CNavLink,
  CSpinner,
} from '@coreui/react'
import { markdown$, useCellValue } from '@mdxeditor/editor'
import PropTypes from 'prop-types'
import { useContext, useMemo, useState } from 'react'
import TareaFormulario from 'src/components/tareas/TareaFormulario'
import { insigniaTarea } from 'src/components/tareas/tareaFechas'
import { TareasAsignaturaContext } from './tareaMarkdown'

const PESTANAS = [
  { clave: 'nueva', texto: 'Crear nueva' },
  { clave: 'existente', texto: 'Elegir existente' },
]

// enlaces [título](tarea:<id>) presentes en el contenido
const PATRON_ENLACE_TAREA = /\]\(tarea:([0-9a-f]{24})\)/gi

// sin mayúsculas ni tildes, para buscar "guia" y encontrar "Guía"
const normalizar = (texto) =>
  String(texto || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()

/**
 * Lista de las tareas de la asignatura para enlazar una que ya existe. Lee el contenido actual
 * del editor para indicar cuáles ya están enlazadas (se pueden enlazar de nuevo).
 */
const SelectorTareaExistente = ({ onSeleccionar, onCerrar, onCrearNueva }) => {
  const { tareas, estado } = useContext(TareasAsignaturaContext)
  const markdown = useCellValue(markdown$)
  const [busqueda, setBusqueda] = useState('')

  const enlazadas = useMemo(
    () => new Set([...(markdown || '').matchAll(PATRON_ENLACE_TAREA)].map((m) => m[1])),
    [markdown],
  )
  const lista = tareas ? [...tareas.values()] : []
  const termino = normalizar(busqueda.trim())
  const visibles = termino ? lista.filter((t) => normalizar(t.titulo).includes(termino)) : lista

  let contenido
  if (estado === 'cargando') {
    contenido = (
      <div className="text-center py-4">
        <CSpinner />
      </div>
    )
  } else if (estado === 'error' || !tareas) {
    contenido = <CAlert color="danger">No se pudieron cargar las tareas de la asignatura.</CAlert>
  } else if (lista.length === 0) {
    contenido = (
      <p className="text-body-secondary mb-0">
        La asignatura aún no tiene tareas.{' '}
        <CButton color="link" className="p-0 align-baseline" onClick={onCrearNueva}>
          Crear una nueva
        </CButton>
      </p>
    )
  } else {
    contenido = (
      <>
        <CFormInput
          type="search"
          className="mb-3"
          placeholder="Buscar por título"
          aria-label="Buscar tarea por título"
          value={busqueda}
          onChange={(event) => setBusqueda(event.target.value)}
        />
        {visibles.length === 0 ? (
          <p className="text-body-secondary mb-0">Ninguna tarea coincide con la búsqueda.</p>
        ) : (
          <CListGroup className="insertar-tarea-lista">
            {visibles.map((tarea) => {
              const insignia = insigniaTarea(tarea)
              const yaEnlazada = enlazadas.has(String(tarea._id))
              return (
                <CListGroupItem
                  key={tarea._id}
                  as="button"
                  type="button"
                  className="d-flex flex-column flex-sm-row align-items-sm-center gap-1 gap-sm-3 text-start"
                  onClick={() => onSeleccionar(tarea)}
                >
                  <span className="flex-grow-1 text-break">
                    <span className="d-block fw-semibold">{tarea.titulo}</span>
                    {yaEnlazada && (
                      <small className="text-body-secondary">Ya está en el contenido</small>
                    )}
                  </span>
                  <CBadge color={insignia.color} className="fw-normal align-self-start">
                    {insignia.texto}
                  </CBadge>
                </CListGroupItem>
              )
            })}
          </CListGroup>
        )}
      </>
    )
  }

  return (
    <>
      <CModalBody>{contenido}</CModalBody>
      <CModalFooter>
        <CButton color="secondary" variant="ghost" onClick={onCerrar}>
          Cancelar
        </CButton>
      </CModalFooter>
    </>
  )
}

SelectorTareaExistente.propTypes = {
  onSeleccionar: PropTypes.func.isRequired,
  onCerrar: PropTypes.func.isRequired,
  onCrearNueva: PropTypes.func.isRequired,
}

// contenido del modal: se monta al abrirlo, así que siempre parte en "Crear nueva"
const ContenidoInsertarTarea = ({ idAsignatura, onClose, onInsertar }) => {
  const { recargar } = useContext(TareasAsignaturaContext)
  const [pestana, setPestana] = useState('nueva')

  return (
    <>
      <CModalHeader>
        <CModalTitle>Insertar tarea</CModalTitle>
      </CModalHeader>
      <div className="px-3 pt-3">
        <CNav variant="tabs" role="tablist">
          {PESTANAS.map(({ clave, texto }) => (
            <CNavItem key={clave} role="presentation">
              <CNavLink
                as="button"
                type="button"
                role="tab"
                id={`insertar-tarea-${clave}`}
                aria-selected={pestana === clave}
                aria-controls="insertar-tarea-panel"
                active={pestana === clave}
                onClick={() => setPestana(clave)}
              >
                {texto}
              </CNavLink>
            </CNavItem>
          ))}
        </CNav>
      </div>
      <div id="insertar-tarea-panel" role="tabpanel" aria-labelledby={`insertar-tarea-${pestana}`}>
        {pestana === 'nueva' ? (
          <TareaFormulario
            idAsignatura={idAsignatura}
            onGuardada={(tarea) => {
              // la lista de la página (y sus enlaces) debe incluir la tarea nueva
              recargar()
              onInsertar(tarea)
            }}
            onCerrar={onClose}
          />
        ) : (
          <SelectorTareaExistente
            onSeleccionar={(tarea) => {
              onInsertar(tarea)
              onClose()
            }}
            onCerrar={onClose}
            onCrearNueva={() => setPestana('nueva')}
          />
        )}
      </div>
    </>
  )
}

ContenidoInsertarTarea.propTypes = {
  idAsignatura: PropTypes.string.isRequired,
  onClose: PropTypes.func.isRequired,
  onInsertar: PropTypes.func.isRequired,
}

/**
 * Modal del botón "Insertar tarea" del editor: crea una tarea nueva o elige una existente de la
 * asignatura, y `onInsertar` recibe la tarea para enlazarla en el contenido.
 */
const InsertarTareaModal = ({ visible, onClose, idAsignatura, onInsertar }) => (
  <CModal
    visible={visible}
    onClose={onClose}
    alignment="center"
    size="lg"
    backdrop="static"
    fullscreen="sm"
  >
    <ContenidoInsertarTarea idAsignatura={idAsignatura} onClose={onClose} onInsertar={onInsertar} />
  </CModal>
)

InsertarTareaModal.propTypes = {
  visible: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  idAsignatura: PropTypes.string.isRequired,
  onInsertar: PropTypes.func.isRequired,
}

export default InsertarTareaModal
