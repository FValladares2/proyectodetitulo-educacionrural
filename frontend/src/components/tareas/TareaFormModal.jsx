import { CModal, CModalHeader, CModalTitle } from '@coreui/react'
import PropTypes from 'prop-types'
import TareaFormulario from './TareaFormulario'

/**
 * Modal para crear una tarea (sin `tarea`) o editarla. La tarea se guarda en el servidor al
 * confirmar, y `onGuardada` recibe la tarea resultante.
 */
const TareaFormModal = ({ visible, onClose, idAsignatura, tarea = null, onGuardada }) => (
  <CModal
    visible={visible}
    onClose={onClose}
    alignment="center"
    size="lg"
    backdrop="static"
    fullscreen="sm"
  >
    <CModalHeader>
      <CModalTitle>{tarea ? 'Editar tarea' : 'Nueva tarea'}</CModalTitle>
    </CModalHeader>
    <TareaFormulario
      key={tarea?._id ?? 'nueva'}
      idAsignatura={idAsignatura}
      tarea={tarea}
      onGuardada={onGuardada}
      onCerrar={onClose}
    />
  </CModal>
)

TareaFormModal.propTypes = {
  visible: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  idAsignatura: PropTypes.string.isRequired,
  /** Tarea a editar; sin ella se crea una nueva */
  tarea: PropTypes.object,
  /** Recibe la tarea guardada (con su _id y estado) */
  onGuardada: PropTypes.func.isRequired,
}

export default TareaFormModal
