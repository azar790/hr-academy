import { loadLegal } from './legislation'
import type { ArticleSummary } from './legislation'

export interface TeachingMaterial {
  articleId: string
  sourceChecksum: string
  explanation: string
  example: string
  takeaway: string
  clauses: { id: string; number: string; explanation: string }[]
  transcripts: { original: string; originalReadAloud: string; teacher: string }
}

export function loadStudy() {
  return loadLegal<Record<string, TeachingMaterial>>('study.json')
}

export async function loadTeaching(article: ArticleSummary) {
  const study = await loadStudy()
  const material = study[article.id]
  return material?.sourceChecksum === article.checksum ? material : undefined
}
