import { EmptyState } from './ui/primitives'
import { availableMaterials, useLegislation } from '../content/legislation'
import type { MaterialKind } from '../content/legislation'
import { lessonCatalog } from '../content/lesson-catalog'

export function CurriculumMaterials({ kind, title, children }: { kind: MaterialKind; title: string; children: string }) {
  const { active } = useLegislation()
  const materials = availableMaterials(lessonCatalog, active, kind)
  return <EmptyState title={active.length ? title : 'Aktiv maddə yoxdur'}>
    {active.length ? children : 'Materialları seçmək üçün tədris proqramına maddə əlavə edin.'}
    <small className="block mt-2">{active.length} aktiv maddə · {materials.length} yayımlanmış material</small>
  </EmptyState>
}
