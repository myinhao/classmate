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

/* ---------------- 题目题图（图形描述格式） ----------------
 * 题目自带一份图形描述（Question.figure），由前端 QuestionFigure.vue 纯前端渲染。
 * 坐标系为数学坐标系（x 向右、y 向上），单位由 viewBox 决定；
 * 每个元素必须有 id，stepHighlights 通过 id 与分步讲解联动。
 */

/** 平面坐标点 [x, y] */
export type FigureVec = [number, number]

/** 画布取景范围（数学坐标） */
export interface FigureViewBox {
  xMin: number
  yMin: number
  xMax: number
  yMax: number
}

interface FigureElementBase {
  /** 元素 id，供分步高亮引用 */
  id: string
}

/** 平面直角坐标系（含网格、刻度、箭头） */
export interface FigureAxesSpec extends FigureElementBase {
  type: 'axes'
  xRange: [number, number]
  yRange: [number, number]
  grid?: boolean
  ticks?: boolean
  xLabel?: string
  yLabel?: string
}

/** 函数图像：一次函数 y = ax + b；二次函数一般式或顶点式 */
export interface FigureFunctionSpec extends FigureElementBase {
  type: 'function'
  kind: 'linear' | 'quadratic'
  linear?: { a: number; b: number }
  quadratic?: {
    form: 'general' | 'vertex'
    a: number
    /** form=general 时使用 b、c */
    b?: number
    c?: number
    /** form=vertex 时使用 h、k */
    h?: number
    k?: number
  }
  /** 绘制区间，缺省取坐标系 xRange */
  domain?: [number, number]
  color?: string
  /** 曲线旁的表达式标注 */
  label?: string
  dashed?: boolean
}

/** 点（可带字母标注） */
export interface FigurePointSpec extends FigureElementBase {
  type: 'point'
  at: FigureVec
  label?: string
  labelOffset?: FigureVec
  hollow?: boolean
  color?: string
}

/** 线段；辅助线用 dashed: true 表示 */
export interface FigureSegmentSpec extends FigureElementBase {
  type: 'segment'
  from: FigureVec
  to: FigureVec
  dashed?: boolean
  arrow?: boolean
  color?: string
  /** 线段中点标注，例如边长 6 */
  label?: string
  labelOffset?: FigureVec
}

/** 角（弧线标记），right: true 画直角符号 */
export interface FigureAngleSpec extends FigureElementBase {
  type: 'angle'
  vertex: FigureVec
  /** 角的两条边各取一个点确定方向 */
  from: FigureVec
  to: FigureVec
  /** 弧半径（数学坐标单位） */
  radius?: number
  label?: string
  right?: boolean
  color?: string
}

/** 多边形（三角形等），可填充、可只描边 */
export interface FigurePolygonSpec extends FigureElementBase {
  type: 'polygon'
  points: FigureVec[]
  fill?: string
  dashed?: boolean
  color?: string
  label?: string
  labelOffset?: FigureVec
}

/** 圆 */
export interface FigureCircleSpec extends FigureElementBase {
  type: 'circle'
  center: FigureVec
  r: number
  fill?: string
  dashed?: boolean
  color?: string
  label?: string
}

/** 文字标注 */
export interface FigureLabelSpec extends FigureElementBase {
  type: 'label'
  at: FigureVec
  text: string
  anchor?: 'start' | 'middle' | 'end'
  size?: number
  color?: string
  bold?: boolean
}

/** 区域高亮：象限或任意多边形区域 */
export interface FigureRegionSpec extends FigureElementBase {
  type: 'region'
  /** 象限 1~4（以坐标轴为界，取 viewBox 内范围） */
  quadrant?: 1 | 2 | 3 | 4
  /** 或用多边形顶点自定区域 */
  points?: FigureVec[]
  fill?: string
  color?: string
  label?: string
  labelAt?: FigureVec
}

export type FigureElement =
  | FigureAxesSpec
  | FigureFunctionSpec
  | FigurePointSpec
  | FigureSegmentSpec
  | FigureAngleSpec
  | FigurePolygonSpec
  | FigureCircleSpec
  | FigureLabelSpec
  | FigureRegionSpec

/** 题目图形描述 */
export interface QuestionFigure {
  /** 取景范围，缺省 [-5,5]×[-4,6] */
  viewBox?: FigureViewBox
  /**
   * 坐标轴缩放方式：
   * - equal（默认）：横纵等比例，几何图（圆、直角）不会被拉变形；
   * - stretch：横纵独立铺满画布，适合函数图象（否则抛物线会被压扁）。
   */
  aspect?: 'equal' | 'stretch'
  elements: FigureElement[]
  /** 与 Question.steps 下标对齐：该步需要高亮的元素 id */
  stepHighlights?: string[][]
  caption?: string
  legend?: { text: string; color: string }[]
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
  /** 题目题图（无图形的题可省略），由 QuestionFigure.vue 渲染 */
  figure?: QuestionFigure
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
