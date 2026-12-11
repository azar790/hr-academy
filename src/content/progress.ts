export interface AudioProgress {
  lessonId: string
  positionSeconds: number
  updatedAt: string
}

export interface QuizAnswer {
  questionId: string
  answer: string | boolean
  correct: boolean
  answeredAt: string
}

export type QuizSelection =
  | { mode: 'article'; articleNumber: string }
  | { mode: 'topic'; topicId: string }
  | { mode: 'mixed' | 'exam' }

export interface QuizAttempt {
  id: string
  selection: QuizSelection
  startedAt: string
  completedAt?: string
  answers: QuizAnswer[]
}

export interface ReviewSchedule {
  itemId: string
  itemKind: 'question' | 'flashcard'
  nextReviewAt: string
  intervalDays: number
  repetitions: number
}

export interface LearningProgress {
  schemaVersion: 1
  savedArticleNumbers: string[]
  audio: AudioProgress[]
  attempts: QuizAttempt[]
  reviews: ReviewSchedule[]
}
