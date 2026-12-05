import { CSpinner } from '@coreui/react'
import PropTypes from 'prop-types'
import { useRecursoSrc } from 'src/components/recursos/recursoSrc'

/*
 * Tamaño de una imagen redimensionada en el editor, que la guarda como <img width height>.
 * El CSS del contenido usa height: auto para que la imagen se achique en pantallas angostas, lo
 * que ignoraría el alto guardado; con aspect-ratio se conserva la proporción elegida en el editor
 * (también si se estiró con un borde lateral), y max-width: 100% la sigue achicando.
 */
const estiloTamano = (width, height) => {
  const ancho = Number(width)
  const alto = Number(height)
  if (ancho > 0 && alto > 0) return { aspectRatio: `${ancho} / ${alto}` }
  // solo el alto (borde superior o inferior en una imagen sin ancho guardado)
  if (alto > 0) return { height: `${alto}px`, width: 'auto' }
  return null
}

// react-markdown entrega también el nodo hast, que no debe llegar al <img>
const ImagenMarkdown = ({ src, alt = '', node, ...props }) => {
  const { url, estado } = useRecursoSrc(src)

  if (estado === 'cargando') {
    return <CSpinner size="sm" color="secondary" aria-label="Cargando imagen" />
  }

  if (estado === 'error') {
    return (
      <span className="d-inline-block text-body-secondary small fst-italic">
        No se pudo cargar la imagen{alt ? `: ${alt}` : ''}.
      </span>
    )
  }

  const tamano = estiloTamano(props.width, props.height)
  const style = tamano ? { ...props.style, ...tamano } : props.style
  return <img src={url} alt={alt} loading="lazy" {...props} style={style} />
}

ImagenMarkdown.propTypes = {
  src: PropTypes.string,
  alt: PropTypes.string,
  node: PropTypes.object,
  width: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  height: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
  style: PropTypes.object,
}

export default ImagenMarkdown
