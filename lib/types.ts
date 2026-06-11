export type QuestionType = 'concept' | 'duel' | 'ordering' | 'matching' | 'mcq' | 'wireup' | 'failure'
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

// --- Diagramming interaction types ---

/** A component node placed on the architecture canvas. x/y are 0–100 (% of canvas). */
export interface GraphNode {
  id: string
  label: string
  icon?: string
  x: number
  y: number
}

export interface GraphEdge {
  from: string
  to: string
}

/** Wire-Up: tap source → target to draw the correct directed architecture edges. */
export interface WireupContent {
  scenario: string
  nodes: GraphNode[]
  edges: GraphEdge[] // the correct directed connections
  explanation: string
}

/** Failure-Injection: one node "dies" — tap every component in its blast radius. */
export interface FailureContent {
  scenario: string
  nodes: GraphNode[]
  edges?: GraphEdge[] // architecture wiring shown for context
  failedNodeId: string
  affectedNodeIds: string[]
  explanation: string
}

export type QuestionContent =
  | ConceptContent
  | DuelContent
  | OrderingContent
  | MatchingContent
  | MCQContent
  | WireupContent
  | FailureContent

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
