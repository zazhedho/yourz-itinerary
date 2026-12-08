import { ArrowDown, ArrowUp } from 'lucide-react'
import { useT } from '../../i18n/useT'

const ReorderList = ({ item, index, count, onMove, disabled }) => {
  const { t } = useT()
  return <div className="journal-reorder">
    <button type="button" disabled={disabled || index === 0} aria-label={`${t('moveUp')} ${item.title}`} onClick={() => onMove(index, index - 1)}><ArrowUp size={18} aria-hidden="true" /></button>
    <button type="button" disabled={disabled || index === count - 1} aria-label={`${t('moveDown')} ${item.title}`} onClick={() => onMove(index, index + 1)}><ArrowDown size={18} aria-hidden="true" /></button>
  </div>
}
export default ReorderList
