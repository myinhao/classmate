/**
 * 前后端约定的数据结构（demo 阶段仅前端使用）。
 * 后续接入真实后端时，只需保证接口返回相同字段，页面无需改动。
 */

export type Grade = '七年级' | '八年级' | '九年级'
export type Term = '上册' | '下册'

/** 知识点 */
export interface KnowledgePoint {
  id: string
  name: string
  /** 1 基础 / 2 中档 / 3 压轴 */
  difficulty: 1 | 2 | 3
  /** 中考考察频度标签，用于列表展示 */
  weight: '高频' | '中频' | '低频'
  tags: string[]
  /** 若已有精讲课程，则指向课程 id */
  lessonId?: string
  bookId: string
  chapterId: string
  sectionId: string
  sectionTitle: string
  chapterTitle: string
}

/** 小节（教材目录最小层级） */
export interface Section {
  id: string
  title: string
  points: KnowledgePoint[]
}

/** 章 */
export interface Chapter {
  id: string
  index: number
  title: string
  sections: Section[]
  /** 本章知识点数量，便于目录展示 */
  pointCount: number
}

/** 教材册次 */
export interface Textbook {
  id: string
  grade: Grade
  term: Term
  title: string
  publisher: string
  edition: string
  chapters: Chapter[]
}

/** 教材版本信息（界面顶部标注，便于后续替换） */
export interface TextbookMeta {
  publisher: string
  edition: string
  region: string
  note: string
  /** 目录数据所在文件，方便后续替换为其他版本 */
  sourceFile: string
}

/* ---------------- 课程 ---------------- */

export interface ConceptItem {
  title: string
  /** 支持行内 $...$ 公式 */
  body: string
}

export interface FormulaItem {
  tex: string
  caption: string
}

export interface ExplainStep {
  title: string
  body: string
  tex?: string
}

export interface WorkedExample {
  id: string
  title: string
  question: string
  steps: ExplainStep[]
  answer: string
  tip?: string
}

export interface GraphParam {
  key: string
  label: string
  min: number
  max: number
  step: number
  value: number
}

/** 交互函数图像配置：由 mock 提供函数体，真实后端可下发表达式字符串后前端解析 */
export interface FunctionGraphSpec {
  kind: 'function'
  /** 展示用表达式，例如 y = kx + b */
  expression: string
  /** 求值表达式（参数名与 params.key 一致），仅 demo 使用，真实环境应换成安全解析器 */
  evalExpr: string
  params: GraphParam[]
  domain: [number, number]
  yRange?: [number, number]
}

/** 几何示意图配置 */
export interface FigureSpec {
  kind: 'pythagoras' | 'similar' | 'circle-chord' | 'parallel-lines' | 'three-view'
  title?: string
  params?: GraphParam[]
}

export interface ManimClip {
  id: string
  title: string
  video: string
  poster: string
  duration: string
  description: string
  /** 生成该片段的 Manim 场景文件（位于仓库 manim/scenes） */
  source: string
  scene: string
  renderCommand: string
}

export type LessonBlock =
  | { type: 'concept'; title: string; items: ConceptItem[] }
  | { type: 'formula'; title: string; items: FormulaItem[] }
  | { type: 'graph'; title: string; spec: FunctionGraphSpec }
  | { type: 'figure'; title: string; spec: FigureSpec }
  | { type: 'manim'; title: string; clip: ManimClip }
  | { type: 'example'; title: string; example: WorkedExample }
  | { type: 'note'; title: string; body: string }

export interface Lesson {
  id: string
  knowledgePointId: string
  title: string
  subtitle: string
  grade: Grade
  bookTitle: string
  chapterTitle: string
  objectives: string[]
  blocks: LessonBlock[]
  relatedQuestionIds: string[]
  updatedAt: string
}

/* ---------------- 题目 ---------------- */

export interface QuestionOption {
  key: string
  text: string
}

export interface Question {
  id: string
  stem: string
  type: 'choice' | 'fill' | 'solve'
  options?: QuestionOption[]
  answer: string
  /** 关联知识点 id 列表 */
  knowledgePointIds: string[]
  difficulty: 1 | 2 | 3
  /** 题目来源：本地题库 / OCR 识别 / Agent 生成 */
  source: '本地题库' | 'OCR 识别' | 'Agent 生成'
  /** 原题出处，例如「2024 深圳中考 第 18 题」 */
  origin?: string
  steps: ExplainStep[]
  figure?: FigureSpec
  tags: string[]
}

/* ---------------- OCR ---------------- */

export type OcrStatus = 'queued' | 'uploading' | 'recognizing' | 'structuring' | 'done' | 'failed'

export interface OcrStage {
  key: OcrStatus
  label: string
  detail: string
  /** 该阶段模拟耗时（毫秒） */
  duration: number
}

export interface OcrQuestion extends Question {
  /** OCR 原文片段，用于展示识别可信度 */
  rawText: string
  confidence: number
  /** 是否已入库 */
  stored: boolean
}

export interface OcrTask {
  id: string
  imageUrl: string
  fileName: string
  createdAt: string
  /** 识别出的试卷/作业标题 */
  paperTitle: string
  stages: OcrStage[]
  questions: OcrQuestion[]
  summary: {
    total: number
    correct: number
    wrong: number
    knowledgePoints: { id: string; name: string; count: number }[]
  }
}

/* ---------------- Agent 搜题 ---------------- */

export interface AgentTraceStep {
  label: string
  detail: string
  duration: number
  /** 联网检索来源（演示用占位链接） */
  sources?: { title: string; url: string }[]
}

export interface AgentSearchTask {
  id: string
  query: string
  knowledgePointId: string
  knowledgePointName: string
  trace: AgentTraceStep[]
  results: Question[]
  generated: Question[]
  createdAt: string
}

/* ---------------- 复习 ---------------- */

export interface ReviewItem {
  id: string
  questionId: string
  knowledgePointId: string
  knowledgePointName: string
  wrongAt: string
  /** 下次复习时间（间隔重复模拟） */
  dueAt: string
  stage: number
  mastered: boolean
}

export interface StudentProfile {
  name: string
  school: string
  grade: Grade
  region: string
  streakDays: number
  weeklyGoal: number
  weeklyDone: number
  stats: { label: string; value: string; hint: string }[]
}

/* ---------------- 通用 ---------------- */

export interface DemoScene {
  id: string
  title: string
  description: string
  route: string
  tag: string
}
