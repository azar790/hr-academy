/* eslint-disable react/only-export-components */
import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import defaults from './default-curriculum.json'
import { readPreference, savePreference } from '../preferences'

export type LegalNode = string | {
  tag: string
  children: LegalNode[]
  href?: string
  target?: string
  colspan?: number
  rowspan?: number
}

export interface Block {
  nodes: LegalNode[]
  text: string
  provision?: string
  provisionId?: string
}

export interface ArticleSummary {
  id: string
  title: string
  number: string
  checksum: string
  struck: boolean
}

export interface Article extends ArticleSummary {
  heading: Block
  blocks: Block[]
}

export interface Chapter {
  id: string
  sectionId: string
  label: string
  title: string
  file: string
  articles: ArticleSummary[]
}

export interface DocumentIndex {
  schemaVersion: 1
  sourceUrl: string
  htmlUrl: string
  verifiedAt: string
  version: string
  checksum: string
  anchors: Record<string, { article?: string; area?: 'preamble' | 'appendices' | 'notes' }>
  sections: { id: string; label: string; title: string; chapterIds: string[] }[]
  chapters: Chapter[]
}

export interface Supplements {
  preamble: Block[]
  appendices: Block[]
  notes: Block[]
}

interface ReadingEntry { position?: number; read?: boolean; saved?: boolean }
interface ReadingState { version: 1; last?: string; entries: Record<string, ReadingEntry> }
const initialReading: ReadingState = { version: 1, entries: {} }

function readJson(key: string): unknown {
  try { return JSON.parse(readPreference(key, 'null')) } catch { return null }
}

function readCurriculum(): string[] | null {
  const saved = readJson('curriculum')
  if (!saved || typeof saved !== 'object' || !('version' in saved) || saved.version !== 1 || !('ids' in saved)) return null
  return Array.isArray(saved.ids) ? saved.ids.filter((id): id is string => typeof id === 'string') : null
}

function readHistory(): ReadingState {
  const saved = readJson('reading')
  if (saved && typeof saved === 'object' && 'version' in saved && saved.version === 1 && 'entries' in saved && saved.entries && typeof saved.entries === 'object') {
    return saved as ReadingState
  }
  return initialReading
}

const requests = new Map<string, Promise<unknown>>()
export function loadLegal<T>(file: string): Promise<T> {
  if (!requests.has(file)) {
    requests.set(file, fetch(import.meta.env.BASE_URL + 'legislation/' + file).then((response) => {
      if (!response.ok) throw new Error('Hüquqi sənəd yüklənmədi')
      return response.json()
    }).catch((error: unknown) => {
      requests.delete(file)
      throw error
    }))
  }
  return requests.get(file) as Promise<T>
}

export function loadChapter(chapter: Chapter) {
  return loadLegal<{ articles: Article[] }>(chapter.file)
}

const rules: Record<string, boolean | string[]> = defaults

function getCurriculum(document: DocumentIndex | null, stored: string[] | null) {
  if (!document) return []
  const ids = stored === null ? null : new Set(stored)
  return document.chapters.flatMap((chapter) => chapter.articles.filter(({id, number}) => {
    if (ids) return ids.has(id)
    const rule = rules[chapter.id]
    return rule === true || (Array.isArray(rule) && rule.includes(number))
  }))
}

export type MaterialKind = 'teacher' | 'examples' | 'audio' | 'quiz' | 'flashcards'
export interface MaterialVersion { articleId: string; sourceChecksum: string; kind: MaterialKind }

export function availableMaterials<T extends MaterialVersion>(items: T[], active: ArticleSummary[], kind: MaterialKind): T[] {
  const checksums = new Map(active.map(({id, checksum}) => [id, checksum]))
  return items.filter((entry) => entry.kind === kind && checksums.get(entry.articleId) === entry.sourceChecksum)
}

export interface TranscriptDraft {
  articleId: string
  sourceChecksum: string
  original: string
  teacher?: string
}

function useLegislationState() {
  const [document, setDocument] = useState<DocumentIndex | null>(null)
  const [error, setError] = useState(false)
  const [stored, setStored] = useState(readCurriculum)
  const [reading, setReading] = useState(readHistory)

  useEffect(() => {
    let mounted = true
    void loadLegal<DocumentIndex>('index.json').then((index) => {
      if (mounted) setDocument(index)
    }, () => {
      if (mounted) setError(true)
    })
    return () => { mounted = false }
  }, [])

  useEffect(() => {
    if (stored !== null) savePreference('curriculum', JSON.stringify({version: 1, ids: stored, source: document?.checksum}))
  }, [stored, document])

  useEffect(() => savePreference('reading', JSON.stringify(reading)), [reading])

  const active = useMemo(() => getCurriculum(document, stored), [document, stored])
  const activeIds = useMemo(() => new Set(active.map(({id}) => id)), [active])
  const all = useMemo(() => document?.chapters.flatMap(({articles}) => articles) ?? [], [document])

  function toggle(ids: string[]) {
    setStored((previous) => {
      const selected = new Set(previous ?? getCurriculum(document, null).map(({id}) => id))
      const remove = ids.every((id) => selected.has(id))
      for (const id of ids) {
        if (remove) selected.delete(id)
        else selected.add(id)
      }
      return [...selected]
    })
  }

  function updateReading(id: string, entry: ReadingEntry, last = false) {
    setReading((previous) => ({
      ...previous,
      last: last ? id : previous.last,
      entries: { ...previous.entries, [id]: { ...previous.entries[id], ...entry } },
    }))
  }

  function saveReadingPosition(id: string, position: number) {
    const stored = readHistory()
    savePreference('reading', JSON.stringify({
      ...stored,
      entries: { ...stored.entries, [id]: { ...stored.entries[id], position } },
    }))
  }

  return { document, error, active, activeIds, all, reading, toggle, updateReading, saveReadingPosition,
    selectAll: () => setStored(all.map(({id}) => id)),
    clear: () => setStored([]),
    reset: () => setStored(getCurriculum(document, null).map(({id}) => id)),
  }
}

const LegislationContext = createContext<ReturnType<typeof useLegislationState> | null>(null)

export function LegislationProvider({ children }: { children: ReactNode }) {
  const state = useLegislationState()
  return <LegislationContext.Provider value={state}>{children}</LegislationContext.Provider>
}

export function useLegislation() {
  const context = useContext(LegislationContext)
  if (!context) throw new Error('Legislation provider missing')
  return context
}
