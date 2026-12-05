import { gfmStrikethroughFromMarkdown } from 'mdast-util-gfm-strikethrough'
import { gfmTaskListItemFromMarkdown } from 'mdast-util-gfm-task-list-item'
import { gfmStrikethrough } from 'micromark-extension-gfm-strikethrough'
import { gfmTaskListItem } from 'micromark-extension-gfm-task-list-item'

/**
 * Plugin de remark para que react-markdown lea el contenido con la misma sintaxis que el
 * editor (MDXEditor): de GFM solo el tachado (~~texto~~) y las listas de tareas (* [ ] / * [x]),
 * con las mismas extensiones que usa el editor. No se usa remark-gfm completo porque también
 * convertiría las URL sueltas en enlaces y los textos con | en tablas, que el editor muestra
 * como texto.
 */
function remarkEditor() {
  const data = this.data()
  data.micromarkExtensions ??= []
  data.fromMarkdownExtensions ??= []
  data.micromarkExtensions.push(gfmStrikethrough(), gfmTaskListItem())
  data.fromMarkdownExtensions.push(gfmStrikethroughFromMarkdown(), gfmTaskListItemFromMarkdown())
}

export default remarkEditor
