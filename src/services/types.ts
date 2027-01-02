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
  /** 线宽（px），缺省 1.8；高亮覆盖线可用 3~4 */
  width?: number
  /** 线段中点标注，例如边长 6 */
  label?: string
  labelOffset?: FigureVec
}

/**
 * 中点标记：取两点连线的中点画点，并在两半各画一条等分小刻线。
 * 几何作图里「中点」的标准记号，比一个孤立的点更能说明 BD = DC。
 */
export interface FigureMidpointSpec extends FigureElementBase {
  type: 'midpoint'
  from: FigureVec
  to: FigureVec
  label?: string
  labelOffset?: FigureVec
  color?: string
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
  | FigureMidpointSpec
  | FigureSegmentSpec
  | FigureAngleSpec
  | FigurePolygonSpec
  | FigureCircleSpec
  | FigureLabelSpec
  | FigureRegionSpec

/**
 * 分步构建脚本：一项对应题目的一步讲解（下标与 Question.steps 对齐）。
 * 提供 build 后，题图进入「分步生长」模式：
 * 未出现在任何 reveal 里的元素视为题目原图，从第一步起就显示；
 * 出现在 reveal 里的元素，在其所属步骤之前不渲染，切换到该步时才生长出来。
 */
export interface FigureBuildStep {
  /** 本步新生长出来的元素 id，数组顺序即出现顺序（逐个错峰动画） */
  reveal?: string[]
  /** 本步要高亮（脉冲）的元素 id；提供 build 后覆盖 stepHighlights */
  highlight?: string[]
  /** 本步唯一一条公式或结论（KaTeX 源码，不带 $），例如 \therefore AD\perp BC */
  tex?: string
  /** 步骤短标签（2~8 字），用于图注与对话步骤号 */
  label?: string
}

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
  /** 分步构建脚本；提供后按步生长元素，适合几何证明类题目 */
  build?: FigureBuildStep[]
  caption?: string
  legend?: { text: string; color: string }[]
}

/* ---------------- 考生自己作图（只在前端暂存） ----------------
 * 与题目自带的 figure 分开：作图结果不写回题目、不参与分步播放，
 * 切步骤或播放时保留；样式统一走灰色系，蓝色只留给自动高亮。
 */

/** 作图工具 */
export type SketchTool = 'line' | 'midpoint' | 'point' | 'highlight'

/** 考生画出的一条内容 */
export interface SketchItem {
  id: string
  /** line：自己连的线；point：标的点（含中点）；highlight：给已有线加灰色高亮 */
  kind: 'line' | 'point' | 'highlight'
  /** line / highlight 的两端 */
  from?: FigureVec
  to?: FigureVec
  /** point 的落点 */
  at?: FigureVec
  /** point 取的是哪条线的中点，用于画等分刻线 */
  midOf?: [FigureVec, FigureVec]
}

/** 作图时一次点击 / 悬停的命中结果（坐标已完成吸附） */
export interface FigureHit {
  /** 吸附后的落点（数学坐标） */
  at: FigureVec
  /** 吸附到哪类对象；null 表示空白处自由落点 */
  snapped: 'vertex' | 'midpoint' | 'point' | 'segment' | null
  /** 命中的元素 id（吸附点或线段） */
  id?: string
  /** 命中线段时的两端，供「取中点」「高亮」使用 */
  from?: FigureVec
  to?: FigureVec
}

/* ---------------- AI 解题工作台：三维模型（Three.js 声明式描述） ----------------
 * 由 SolidFigure.vue 解析渲染。坐标系为右手系、y 轴向上（数学习惯），
 * 所有几何量用同一套世界单位；相机预设也用世界坐标描述。
 * 每个元素必须有 id，stepHighlights 通过 id 与题解步骤联动高亮。
 */

/** 三维坐标 [x, y, z] */
export type SolidVec3 = [number, number, number]

/** 顶点（可带字母标注，例如 A₁） */
export interface SolidVertex {
  id: string
  at: SolidVec3
  /** 顶点字母，缺省不显示 */
  label?: string
  /** 标注相对顶点的世界坐标偏移；缺省沿「远离模型中心」方向外移 */
  labelOffset?: SolidVec3
  color?: string
  /** 顶点小球半径，缺省按模型尺度自动取值 */
  size?: number
}

/** 棱 / 线段 / 辅助线 */
export interface SolidEdge {
  id: string
  /** 起点顶点 id */
  from: string
  /** 终点顶点 id */
  to: string
  /** 辅助线用虚线 */
  dashed?: boolean
  color?: string
  /** 线段标注（例如边长 2） */
  label?: string
  /** 标注位置：0~1 之间，缺省 0.5（中点） */
  labelAt?: number
}

/** 面 / 截面（顶点按顺序围成多边形，内部自动三角化） */
export interface SolidFace {
  id: string
  /** 按顺序排列的顶点 id */
  vertices: string[]
  color?: string
  /** 填充不透明度，缺省 0.16 */
  opacity?: number
  label?: string
  /** 面标注相对重心（面积中心）的世界坐标偏移 */
  labelOffset?: SolidVec3
  /** 面边框用虚线（截面常用） */
  dashed?: boolean
}

/** 相机预设（世界坐标） */
export interface SolidCamera {
  position: SolidVec3
  target?: SolidVec3
  /** 透视相机视野角，缺省 45 */
  fov?: number
}

/** 立体几何解题模型描述 */
export interface SolidModel {
  /** 相机预设；缺省自动取斜二测视角 */
  camera?: SolidCamera
  /** 显示 x/y/z 轴，缺省 false */
  axes?: boolean
  /** 显示 y=0 平面网格，缺省 false */
  grid?: boolean
  vertices: SolidVertex[]
  edges?: SolidEdge[]
  faces?: SolidFace[]
  caption?: string
  legend?: { text: string; color: string }[]
  /** 与题解步骤下标对齐：该步需要高亮的元素 id */
  stepHighlights?: string[][]
}

/** 工作台解题模型：平面/函数复用题图描述，立体几何用三维描述 */
export type WorkbenchModel =
  | { kind: '2d'; spec: QuestionFigure; hint?: string }
  | { kind: '3d'; spec: SolidModel; hint?: string }

/** 工作台预置题目（mock） */
export interface WorkbenchQuestion {
  id: string
  /** 题型，决定建模方式 */
  category: '立体几何' | '平面几何' | '函数'
  title: string
  stem: string
  answer: string
  difficulty: 1 | 2 | 3
  steps: ExplainStep[]
  model: WorkbenchModel
  /** 题干关键词，用于「直接输入题目」时的题型匹配 */
  keywords: string[]
  /** 模型能力说明，展示在模型区标题旁 */
  capability: string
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
