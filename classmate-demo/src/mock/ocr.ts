import type { OcrStage, OcrTask, Question } from '@/services/types'
import { point } from './textbook'

/**
 * 拍照识题 mock 任务。
 * 接入后端后：图片走对象存储上传 → 返回 taskId → 轮询/推送 OCR 进度 → 拉取结构化题目。
 * 这里用固定的 stages + 定时器模拟这一过程，字段与后端契约保持一致。
 */
export const ocrStages: OcrStage[] = [
  { key: 'uploading', label: '上传图片', detail: '压缩照片并上传至识别服务', duration: 900 },
  { key: 'recognizing', label: 'OCR 文字识别', detail: '版面分析 + 文字 / 公式识别（演示为模拟结果）', duration: 1700 },
  { key: 'structuring', label: '题目结构化', detail: '按题号切分、还原公式与图形', duration: 1400 },
  { key: 'done', label: '知识点匹配入库', detail: '匹配教材知识点并写入题库', duration: 900 },
]

const ocrQuestions: Question[] = [
  {
    id: 'ocr-q1',
    stem: '下列函数中，$y$ 是 $x$ 的一次函数的是（　　）',
    type: 'choice',
    options: [
      { key: 'A', text: '$y=x^2+1$' },
      { key: 'B', text: '$y=2x-3$' },
      { key: 'C', text: '$y=\\dfrac{1}{x}$' },
      { key: 'D', text: '$y=\\sqrt{x}$' },
    ],
    answer: 'B',
    knowledgePointIds: [point('一次函数的定义').id],
    difficulty: 1,
    source: 'OCR 识别',
    origin: '学生作业 · 八年级上册第四章练习',
    steps: [
      { title: '第 1 步：回忆定义', body: '形如 $y=kx+b$（$k\\ne 0$）的函数是一次函数。' },
      { title: '第 2 步：逐项判断', body: 'A 是二次函数，C 是反比例函数，D 含根号不是整式，只有 B 符合 $k=2$、$b=-3$。' },
    ],
    tags: ['一次函数', '概念辨析'],
  },
  {
    id: 'ocr-q2',
    stem: '若一次函数 $y=kx+3$ 的图象经过点 $(1,5)$，则 $k=$ ______。',
    type: 'fill',
    answer: '$2$',
    knowledgePointIds: [point('一次函数的图象与性质').id, point('待定系数法求一次函数').id],
    difficulty: 1,
    source: 'OCR 识别',
    origin: '学生作业 · 八年级上册第四章练习',
    steps: [
      { title: '第 1 步：代入点的坐标', body: '把 $(1,5)$ 代入解析式：$5=k+3$。', tex: '5=k+3' },
      { title: '第 2 步：解方程', body: '$k=2$。', tex: 'k=2' },
    ],
    tags: ['一次函数', '待定系数法'],
  },
  {
    id: 'ocr-q3',
    stem: '已知一次函数 $y=-2x+4$。（1）求图象与 $x$ 轴、$y$ 轴的交点坐标；（2）求图象与坐标轴围成的三角形面积。',
    type: 'solve',
    answer: '（1）$(2,0)$、$(0,4)$；（2）$4$',
    knowledgePointIds: [point('一次函数的图象与性质').id, point('k、b 的几何意义').id],
    difficulty: 2,
    source: 'OCR 识别',
    origin: '学生作业 · 八年级上册第四章练习',
    steps: [
      { title: '第 1 步：求与 x 轴交点', body: '令 $y=0$：$-2x+4=0$，得 $x=2$，交点为 $(2,0)$。' },
      { title: '第 2 步：求与 y 轴交点', body: '令 $x=0$：$y=4$，交点为 $(0,4)$。' },
      { title: '第 3 步：求面积', body: '直角三角形两直角边为 $2$ 和 $4$，$S=\\dfrac{1}{2}\\times 2\\times 4=4$。', tex: 'S=4' },
    ],
    tags: ['一次函数', '面积'],
  },
  {
    id: 'ocr-q4',
    stem: '一次函数 $y=3x-2$ 的图象不经过第 ______ 象限。',
    type: 'fill',
    answer: '$二$',
    knowledgePointIds: [point('k、b 的几何意义').id],
    difficulty: 2,
    source: 'OCR 识别',
    origin: '学生作业 · 八年级上册第四章练习',
    steps: [
      { title: '第 1 步：看 k、b 的符号', body: '$k=3>0$，$b=-2<0$。' },
      { title: '第 2 步：判断经过的象限', body: '$k>0$、$b<0$ 时直线经过一、三、四象限，不经过第二象限。' },
    ],
    tags: ['一次函数', '象限'],
  },
]

export const ocrMockTask: OcrTask = {
  id: 'task-ocr-20261221',
  imageUrl: '/mock/homework-paper.svg',
  fileName: '数学作业_第四章_20261220.jpg',
  createdAt: '2026-12-21 09:12',
  paperTitle: '八年级上册 · 第四章 一次函数 课后作业',
  stages: ocrStages,
  questions: ocrQuestions.map((item, index) => ({
    ...item,
    rawText: [
      '7. 下列函数中，y是x的一次函数的是（ ） A. y=x²+1 B. y=2x-3 C. y=1/x D. y=√x',
      '8. 若一次函数 y=kx+3 的图象经过点(1,5)，则 k=____',
      '9. 已知一次函数 y=-2x+4。(1)求图象与x轴、y轴的交点坐标；(2)求图象与坐标轴围成的三角形面积。',
      '10. 一次函数 y=3x-2 的图象不经过第____象限。',
    ][index],
    confidence: [0.97, 0.95, 0.93, 0.96][index],
    stored: false,
  })),
  summary: {
    total: 4,
    correct: 2,
    wrong: 2,
    knowledgePoints: [
      { id: point('一次函数的图象与性质').id, name: point('一次函数的图象与性质').name, count: 2 },
      { id: point('k、b 的几何意义').id, name: point('k、b 的几何意义').name, count: 2 },
      { id: point('一次函数的定义').id, name: point('一次函数的定义').name, count: 1 },
      { id: point('待定系数法求一次函数').id, name: point('待定系数法求一次函数').name, count: 1 },
    ],
  },
}

/** 演示用：被标记为「订正错误」的题号，配合讲解页做错题入口 */
export const wrongQuestionIds = ['ocr-q3', 'ocr-q4']
