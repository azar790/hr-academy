export interface LegalReference {
  articleNumber: string
  provisionPath?: string[]
  articleId?: string
  clauseId?: string
  sourceVersion?: string
}

export interface LegalProvision {
  number: string
  originalText: string
  plainLanguageExplanation?: string
  provisions?: LegalProvision[]
}

export interface LaborCodeArticle {
  number: string
  title: string
  chapterId: string
  categoryIds: string[]
  originalText: string
  provisions: LegalProvision[]
  plainLanguageExplanation?: string
  hrExamples: string[]
  keyPoints: string[]
  relatedArticles: LegalReference[]
  sourceUrl: string
  revisionDate: string
  verifiedAt: string
  quizQuestionIds: string[]
  audioLessons: AudioLesson[]
}

export interface AudioLesson {
  id: string
  kind: 'original-text' | 'teacher-explanation'
  transcript: string
  filePath: string
  durationSeconds: number
}

interface QuestionDetails {
  id: string
  prompt: string
  scenario?: string
  topicIds: string[]
  explanation: string
  legalBasis: { reference: LegalReference; rationale: string }[]
}

export type QuizQuestion = QuestionDetails & (
  | {
      kind: 'multiple-choice'
      options: { id: string; text: string }[]
      correctOptionId: string
    }
  | { kind: 'true-false'; correctAnswer: boolean }
)

export interface ContentCatalog {
  schemaVersion: 1
  chapters: { id: string; number: string; title: string }[]
  categories: { id: string; title: string }[]
  articles: LaborCodeArticle[]
  questions: QuizQuestion[]
}
