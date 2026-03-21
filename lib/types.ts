export type QuestionType = 'concept' | 'duel' | 'ordering' | 'matching' | 'mcq'
export type LevelTag = 'universal' | 'mid' | 'senior' | 'staff'

// --- Content shapes per question type ---

export interface ConceptContent {
  front: {
    emoji: string
    scenario: string
    hint: string
  }
  back: {
    term: string
    definition: string
    example: string
    tags: string[]
  }
}

export interface DuelOption {
  name: string
  icon: string
  desc: string
}

export interface DuelContent {
  scenario: string
  optionA: DuelOption
  optionB: DuelOption
  correct: 'A' | 'B'
  explanation: string
}

export interface OrderingItem {
  id: string
  text: string
  correctPos: number
}

export interface OrderingContent {
  scenario: string
  items: OrderingItem[]
  explanation: string
}

export interface MatchingPair {
  id: string
  left: string
  right: string
}

export interface MatchingContent {
  scenario: string
  pairs: MatchingPair[]
  explanation: string
}

export interface MCQOption {
  id: string
  text: string
}

export interface MCQContent {
  scenario: string
  options: MCQOption[]
  correctId: string
  explanation: string
}

export type QuestionContent = ConceptContent | DuelContent | OrderingContent | MatchingContent | MCQContent

export interface Question {
  id: string
  topic_id: string
  question_type: QuestionType
  level_tag: LevelTag
  content: QuestionContent
  hints: string[]
}

export interface SessionData {
  sessionId: string
  questions: Question[]
}

export interface AnswerRecord {
  isCorrect: boolean
  xpEarned: number
}
