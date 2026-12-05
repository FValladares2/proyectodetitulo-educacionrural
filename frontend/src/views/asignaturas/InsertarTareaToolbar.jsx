import {
  ButtonWithTooltip,
  activeEditor$,
  insertMarkdown$,
  useCellValue,
  usePublisher,
} from '@mdxeditor/editor'
import PropTypes from 'prop-types'
import { useState } from 'react'
import { FaRegClipboard } from 'react-icons/fa6'
import InsertarTareaModal from './InsertarTareaModal'
import { escaparTextoEnlace } from './markdownUtils'
import { crearTareaHref } from './tareaMarkdown'

/**
 * Botón de la barra del editor que inserta el enlace [título](tarea:<id>) de una tarea nueva o
 * de una existente de la asignatura. Una tarea nueva se crea al confirmar el formulario, aunque
 * luego no se guarde el contenido; en ese caso sigue disponible en la lista de tareas.
 */
const InsertarTareaToolbar = ({ idAsignatura }) => {
  const editor = useCellValue(activeEditor$)
  const insertMarkdown = usePublisher(insertMarkdown$)
  const [visible, setVisible] = useState(false)

  const handleInsertar = (tarea) => {
    const insertar = () =>
      insertMarkdown(`[${escaparTextoEnlace(tarea.titulo)}](${crearTareaHref(tarea._id)})`)
    // insertMarkdown$ no hace nada sin una selección, que se pierde al abrir el modal
    if (editor) {
      editor.focus(insertar)
    } else {
      insertar()
    }
  }

  return (
    <>
      <ButtonWithTooltip title="Insertar tarea" onClick={() => setVisible(true)}>
        <FaRegClipboard size={18} />
      </ButtonWithTooltip>
      <InsertarTareaModal
        visible={visible}
        onClose={() => setVisible(false)}
        idAsignatura={idAsignatura}
        onInsertar={handleInsertar}
      />
    </>
  )
}

InsertarTareaToolbar.propTypes = {
  idAsignatura: PropTypes.string.isRequired,
}

export default InsertarTareaToolbar
