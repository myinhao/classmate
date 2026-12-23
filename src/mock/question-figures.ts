import type { QuestionFigure } from '@/services/types'

/**
 * 题目题图（mock）。
 *
 * 每道需要图形的题在此登记一份 QuestionFigure（格式见 services/types.ts）。
 * 接入后端后，这份描述可由 Agent 依据题干生成并随题目一起下发，
 * 前端渲染逻辑不变；本文件届时可删除。
 *
 * 约定：
 * - 坐标为数学坐标系（x 向右、y 向上），单位自定，viewBox 决定取景；
 * - 每个元素的 id 唯一，stepHighlights[i] 对应 question.steps[i] 要高亮的元素；
 * - 辅助线用 segment.dashed = true 表示。
 */

const FILL_BLUE = 'rgba(63,91,255,0.12)'
const FILL_ORANGE = 'rgba(255,138,61,0.16)'

export const questionFigures: Record<string, QuestionFigure> = {
  /* 1. 一次函数图象经过哪几个象限（示例取 m = 1，即 y = -x + 3） */
  'q-linear-1': {
    viewBox: { xMin: -5, yMin: -4, xMax: 5, yMax: 6 },
    aspect: 'stretch',
    caption: '以 k<0、b=3 的一次函数为例：直线过第一、二、四象限',
    legend: [
      { text: '函数图象', color: '#3f5bff' },
      { text: '经过的象限', color: 'rgba(63,91,255,0.35)' },
    ],
    elements: [
      { id: 'axes', type: 'axes', xRange: [-5, 5], yRange: [-4, 6], grid: true, ticks: true },
      { id: 'r1', type: 'region', quadrant: 1, fill: 'rgba(63,91,255,0.18)', label: '第一象限', labelAt: [3, 5] },
      { id: 'r2', type: 'region', quadrant: 2, fill: 'rgba(63,91,255,0.18)', label: '第二象限', labelAt: [-3, 5] },
      { id: 'r3', type: 'region', quadrant: 3, fill: 'rgba(63,91,255,0.05)', label: '第三象限', labelAt: [-3, -3.4] },
      { id: 'r4', type: 'region', quadrant: 4, fill: 'rgba(63,91,255,0.18)', label: '第四象限', labelAt: [3, -3.4] },
      {
        id: 'f',
        type: 'function',
        kind: 'linear',
        linear: { a: -1, b: 3 },
        domain: [-5, 5],
        label: 'y = (m-2)x + 3',
      },
      { id: 'p-b', type: 'point', at: [0, 3], label: '(0, 3)', labelOffset: [0.25, 0.25] },
    ],
    stepHighlights: [
      ['f', 'p-b'],
      ['p-b'],
      ['r1', 'r2', 'r4', 'f'],
    ],
  },

  /* 2. 平行直线 + 已知点求解析式 */
  'q-linear-2': {
    viewBox: { xMin: -2, yMin: -3, xMax: 4, yMax: 9 },
    aspect: 'stretch',
    caption: '两条平行直线斜率相同，所求直线过点 P(1,3)',
    elements: [
      { id: 'axes', type: 'axes', xRange: [-2, 4], yRange: [-3, 9], grid: true, ticks: true },
      {
        id: 'f1',
        type: 'function',
        kind: 'linear',
        linear: { a: -2, b: 1 },
        domain: [-2, 3.5],
        label: 'y = -2x + 1',
        color: '#98a2b3',
      },
      {
        id: 'f2',
        type: 'function',
        kind: 'linear',
        linear: { a: -2, b: 5 },
        domain: [-2, 3.6],
        label: 'y = -2x + 5',
      },
      { id: 'p', type: 'point', at: [1, 3], label: 'P(1, 3)', labelOffset: [0.25, 0.3] },
    ],
    stepHighlights: [
      ['f1', 'f2'],
      ['p', 'f2'],
      ['f2'],
    ],
  },

  /* 3. 二次函数顶点式：开口、对称轴、顶点 */
  'q-quad-1': {
    viewBox: { xMin: -2, yMin: -6, xMax: 4, yMax: 6 },
    aspect: 'stretch',
    caption: 'y = -2(x-1)² + 3 的图象：开口向下，顶点 (1,3)，对称轴 x = 1',
    elements: [
      { id: 'axes', type: 'axes', xRange: [-2, 4], yRange: [-6, 6], grid: true, ticks: true },
      {
        id: 'f',
        type: 'function',
        kind: 'quadratic',
        quadratic: { form: 'vertex', a: -2, h: 1, k: 3 },
        domain: [-1.35, 3.35],
        label: 'y = -2(x-1)² + 3',
      },
      { id: 'axis', type: 'segment', from: [1, -6], to: [1, 6], dashed: true, label: 'x = 1', labelOffset: [0.95, 0.2], color: '#98a2b3' },
      { id: 'p-vertex', type: 'point', at: [1, 3], label: '顶点 (1, 3)', labelOffset: [0.3, 0.45] },
    ],
    stepHighlights: [
      ['f'],
      ['p-vertex', 'axis'],
      ['p-vertex', 'axis', 'f'],
    ],
  },

  /* 4. 实际应用：利润函数最值（纵轴以百元为单位，否则图象会被压成一条竖线） */
  'q-quad-2': {
    viewBox: { xMin: 32, yMin: -3, xMax: 108, yMax: 23 },
    aspect: 'stretch',
    caption: '利润 y（百元）= -0.02(x-70)² + 18：售价 70 元时利润最大 1800 元',
    elements: [
      { id: 'axes', type: 'axes', xRange: [35, 105], yRange: [-2, 22], grid: true, ticks: true },
      {
        id: 'f',
        type: 'function',
        kind: 'quadratic',
        quadratic: { form: 'vertex', a: -0.02, h: 70, k: 18 },
        domain: [38, 102],
      },
      { id: 'lbl-f', type: 'label', at: [44, 20], text: 'y = -0.02(x-70)² + 18', anchor: 'start', size: 12 },
      { id: 'vline', type: 'segment', from: [70, 0], to: [70, 18], dashed: true, label: 'x = 70', labelOffset: [2.4, 1.2], color: '#98a2b3' },
      { id: 'p-vertex', type: 'point', at: [70, 18], label: '(70, 18)', labelOffset: [2.2, 0.6] },
      { id: 'lbl-x', type: 'label', at: [104, -1.5], text: '售价 x / 元', anchor: 'end' },
      { id: 'lbl-y', type: 'label', at: [33.5, 21.2], text: '利润 y / 百元', anchor: 'start' },
    ],
    stepHighlights: [
      ['f', 'lbl-f', 'lbl-x', 'lbl-y'],
      ['f', 'lbl-f'],
      ['p-vertex', 'vline'],
      ['p-vertex'],
    ],
  },

  /* 5. 勾股定理基础：已知两直角边求斜边 */
  'q-pyth-1': {
    viewBox: { xMin: -1.2, yMin: -1.6, xMax: 10, yMax: 8.8 },
    caption: '直角三角形：直角边 6、8，斜边待求',
    elements: [
      { id: 'tri', type: 'polygon', points: [[0, 0], [6, 0], [0, 8]], fill: FILL_BLUE },
      { id: 'side-a', type: 'segment', from: [0, 0], to: [6, 0], label: '6', labelOffset: [0, 0.45] },
      { id: 'side-b', type: 'segment', from: [0, 0], to: [0, 8], label: '8', labelOffset: [-0.45, 0] },
      { id: 'side-c', type: 'segment', from: [6, 0], to: [0, 8], label: 'c = ?', color: '#ff8a3d', labelOffset: [0.5, 0.35] },
      { id: 'angle-c', type: 'angle', vertex: [0, 0], from: [6, 0], to: [0, 8], radius: 0.9, right: true },
      { id: 'p-a', type: 'point', at: [0, 0], label: 'A', labelOffset: [-0.5, -0.75] },
      { id: 'p-b', type: 'point', at: [6, 0], label: 'B', labelOffset: [0.2, -0.75] },
      { id: 'p-c', type: 'point', at: [0, 8], label: 'C', labelOffset: [-0.55, 0.35] },
    ],
    stepHighlights: [
      ['tri', 'side-a', 'side-b', 'angle-c'],
      ['side-a', 'side-b', 'side-c'],
      ['side-c'],
    ],
  },

  /* 6. 梯子滑动（勾股定理实际应用） */
  'q-pyth-2': {
    viewBox: { xMin: -1.4, yMin: -1, xMax: 3.3, yMax: 3.4 },
    caption: '滑动前后两个直角三角形：梯子长 2.5 m 不变',
    elements: [
      { id: 'wall', type: 'segment', from: [0, 0], to: [0, 3], color: '#98a2b3' },
      { id: 'ground', type: 'segment', from: [-0.4, 0], to: [3.1, 0], color: '#98a2b3' },
      { id: 'tri-1', type: 'polygon', points: [[0, 0], [0.7, 0], [0, 2.4]], fill: FILL_BLUE },
      { id: 'tri-2', type: 'polygon', points: [[0, 0], [1.5, 0], [0, 2]], fill: FILL_ORANGE },
      { id: 'ladder-1', type: 'segment', from: [0.7, 0], to: [0, 2.4], label: '2.5 m', labelOffset: [0.55, -0.1] },
      { id: 'ladder-2', type: 'segment', from: [1.5, 0], to: [0, 2], dashed: true, color: '#ff8a3d', label: '2.5 m', labelOffset: [0.85, 0.25] },
      { id: 'd0', type: 'segment', from: [0, 0], to: [0.7, 0], label: '0.7', labelOffset: [0, -0.25], color: '#3f5bff' },
      { id: 'd1', type: 'segment', from: [0.7, 0], to: [1.5, 0], label: '0.8', labelOffset: [0, -0.25], color: '#ff8a3d' },
      { id: 'h1', type: 'segment', from: [0, 0], to: [0, 2.4], label: '2.4', labelOffset: [-0.5, 0], color: '#3f5bff' },
      { id: 'h2', type: 'segment', from: [0, 0], to: [0, 2], label: '2', labelOffset: [-0.95, 0], color: '#ff8a3d' },
      { id: 'shrink', type: 'segment', from: [0, 2], to: [0, 2.4], color: '#f04438', label: '?', labelOffset: [-0.45, 0] },
      { id: 'angle-g', type: 'angle', vertex: [0, 0], from: [0.7, 0], to: [0, 2.4], radius: 0.35, right: true },
    ],
    stepHighlights: [
      ['tri-1', 'ladder-1', 'd0', 'h1'],
      ['tri-2', 'ladder-2', 'd1', 'h2'],
      ['shrink', 'h1', 'h2'],
    ],
  },

  /* 7. 平行线：同旁内角互补 */
  'q-parallel-1': {
    viewBox: { xMin: -3.8, yMin: -3.6, xMax: 3.8, yMax: 3.8 },
    caption: 'AB ∥ CD，∠1 与 ∠2 是同旁内角',
    elements: [
      { id: 'ab', type: 'segment', from: [-3.2, 2], to: [3.3, 2], arrow: true },
      { id: 'cd', type: 'segment', from: [-3.2, -2], to: [3.3, -2], arrow: true },
      { id: 'trans', type: 'segment', from: [0.18, -3], to: [2.36, 3.1] },
      { id: 'p-p', type: 'point', at: [2, 2], label: 'P', labelOffset: [0.2, 0.25] },
      { id: 'p-q', type: 'point', at: [0.543, -2], label: 'Q', labelOffset: [-0.75, -0.3] },
      { id: 'p-a', type: 'label', at: [-3.35, 2.35], text: 'A' },
      { id: 'p-b', type: 'label', at: [3.35, 2.35], text: 'B' },
      { id: 'p-c', type: 'label', at: [-3.35, -1.65], text: 'C' },
      { id: 'p-d', type: 'label', at: [3.35, -1.65], text: 'D' },
      { id: 'a1', type: 'angle', vertex: [2, 2], from: [0.543, -2], to: [-3.2, 2], radius: 0.85, label: '∠1 = 70°' },
      { id: 'a2', type: 'angle', vertex: [0.543, -2], from: [2, 2], to: [-3.2, -2], radius: 0.85, label: '∠2 = ?' },
      { id: 'sum', type: 'label', at: [-1.4, 0.05], text: '同旁内角互补：∠1 + ∠2 = 180°', size: 12, color: '#667085' },
    ],
    stepHighlights: [
      ['a1', 'a2'],
      ['a1', 'a2', 'sum'],
    ],
  },

  /* 8. 平行线 + 拐点（过拐点作平行线） */
  'q-parallel-2': {
    viewBox: { xMin: -3.8, yMin: -2.9, xMax: 4.9, yMax: 3 },
    caption: 'AB ∥ CD，点 E 在两平行线之间；辅助线 EF ∥ AB',
    elements: [
      { id: 'ab', type: 'segment', from: [-3, 2], to: [1.6, 2], arrow: true },
      { id: 'cd', type: 'segment', from: [-3, -2], to: [3.2, -2], arrow: true },
      { id: 'be', type: 'segment', from: [1.6, 2], to: [3.4, 0] },
      { id: 'de', type: 'segment', from: [3.2, -2], to: [3.4, 0] },
      { id: 'ef', type: 'segment', from: [-1, 0], to: [4.4, 0], dashed: true, color: '#ff8a3d' },
      { id: 'p-a', type: 'label', at: [-3.15, 2.35], text: 'A' },
      { id: 'p-b', type: 'point', at: [1.6, 2], label: 'B', labelOffset: [-0.1, 0.3] },
      { id: 'p-c', type: 'label', at: [-3.15, -1.65], text: 'C' },
      { id: 'p-d', type: 'point', at: [3.2, -2], label: 'D', labelOffset: [0.15, -0.35] },
      { id: 'p-e', type: 'point', at: [3.4, 0], label: 'E', labelOffset: [0.2, -0.3] },
      { id: 'p-f', type: 'label', at: [-1.15, -0.35], text: 'F' },
      { id: 'ang-b', type: 'angle', vertex: [1.6, 2], from: [-3, 2], to: [3.4, 0], radius: 0.75, label: '35°' },
      { id: 'ang-d', type: 'angle', vertex: [3.2, -2], from: [-3, -2], to: [3.4, 0], radius: 0.75, label: '25°' },
      { id: 'ang-bef', type: 'angle', vertex: [3.4, 0], from: [-1, 0], to: [1.6, 2], radius: 0.7, label: '35°' },
      { id: 'ang-def', type: 'angle', vertex: [3.4, 0], from: [3.2, -2], to: [-1, 0], radius: 0.7, label: '25°' },
      { id: 'ang-bed', type: 'angle', vertex: [3.4, 0], from: [1.6, 2], to: [3.2, -2], radius: 1.35, label: '∠BED', color: '#f04438' },
    ],
    stepHighlights: [
      ['ef', 'p-e', 'p-f'],
      ['ang-b', 'ang-d', 'ang-bef', 'ang-def', 'ef'],
      ['ang-bed', 'ang-bef', 'ang-def'],
    ],
  },

  /* 9. 相似三角形：周长比等于相似比 */
  'q-similar-1': {
    viewBox: { xMin: -1, yMin: -1.8, xMax: 10, yMax: 4.8 },
    caption: '△ABC ∽ △DEF，相似比 3 : 2',
    elements: [
      { id: 'tri-a', type: 'polygon', points: [[0, 0], [4.5, 0], [0, 3]], fill: FILL_BLUE },
      { id: 'tri-d', type: 'polygon', points: [[6, 0], [9, 0], [6, 2]], fill: FILL_ORANGE },
      { id: 'p-a', type: 'label', at: [-0.35, -0.35], text: 'A' },
      { id: 'p-b', type: 'label', at: [4.65, -0.35], text: 'B' },
      { id: 'p-c', type: 'label', at: [-0.35, 3.2], text: 'C' },
      { id: 'p-d', type: 'label', at: [5.7, -0.35], text: 'D' },
      { id: 'p-e', type: 'label', at: [9.1, -0.35], text: 'E' },
      { id: 'p-f', type: 'label', at: [5.7, 2.2], text: 'F' },
      { id: 'cap-a', type: 'label', at: [1.5, -0.95], text: '周长 24', bold: true, size: 12 },
      { id: 'cap-d', type: 'label', at: [7.5, -0.95], text: '周长 ?', bold: true, size: 12 },
      { id: 'cap-k', type: 'label', at: [4.5, 4.2], text: '相似比 3 : 2', color: '#ff8a3d', bold: true, size: 13 },
    ],
    stepHighlights: [
      ['tri-a', 'tri-d', 'cap-k'],
      ['tri-a', 'tri-d', 'cap-a', 'cap-d'],
    ],
  },

  /* 11. 垂径定理：弦心距 */
  'q-chord-1': {
    viewBox: { xMin: -6.2, yMin: -6.2, xMax: 6.2, yMax: 6.2 },
    caption: '圆 O 半径 5，弦 AB = 8，OD ⊥ AB 于 D',
    elements: [
      { id: 'circle', type: 'circle', center: [0, 0], r: 5, label: '⊙O' },
      { id: 'chord', type: 'segment', from: [-4, -3], to: [4, -3], label: 'AB = 8', labelOffset: [-2.6, 0.6] },
      { id: 'oa', type: 'segment', from: [0, 0], to: [4, -3], label: '5', labelOffset: [0.55, 0.15], color: '#3f5bff' },
      { id: 'od', type: 'segment', from: [0, 0], to: [0, -3], dashed: true, label: 'd = ?', labelOffset: [0.45, 0], color: '#ff8a3d' },
      { id: 'angle-d', type: 'angle', vertex: [0, -3], from: [0, 0], to: [4, -3], radius: 0.75, right: true },
      { id: 'p-o', type: 'point', at: [0, 0], label: 'O', labelOffset: [-0.55, 0.3] },
      { id: 'p-a', type: 'point', at: [-4, -3], label: 'A', labelOffset: [-0.65, -0.35] },
      { id: 'p-b', type: 'point', at: [4, -3], label: 'B', labelOffset: [0.2, -0.35] },
      { id: 'p-d', type: 'point', at: [0, -3], label: 'D', labelOffset: [-0.2, 0.5] },
      { id: 'lbl-ad', type: 'label', at: [-2, -3.85], text: '4', size: 12, bold: true },
      { id: 'lbl-db', type: 'label', at: [2, -3.85], text: '4', size: 12, bold: true },
    ],
    stepHighlights: [
      ['chord', 'od', 'angle-d', 'p-d', 'lbl-ad', 'lbl-db'],
      ['oa', 'od', 'angle-d', 'lbl-ad'],
    ],
  },

  /* 12. 两条平行弦之间的距离（同侧） */
  'q-chord-2': {
    viewBox: { xMin: -11, yMin: -11, xMax: 11, yMax: 11 },
    caption: '圆 O 半径 10，弦 AB = 16、CD = 12，两弦在圆心同侧',
    elements: [
      { id: 'circle', type: 'circle', center: [0, 0], r: 10, label: '⊙O' },
      { id: 'ab', type: 'segment', from: [-8, 6], to: [8, 6], label: 'AB = 16', labelOffset: [-4.2, -0.95] },
      { id: 'cd', type: 'segment', from: [-6, 8], to: [6, 8], label: 'CD = 12', labelOffset: [3.6, 0.95] },
      { id: 'oe', type: 'segment', from: [0, 0], to: [0, 6], dashed: true, label: '6', labelOffset: [1, 0.2], color: '#ff8a3d' },
      { id: 'of', type: 'segment', from: [0, 0], to: [0, 8], dashed: true, label: '8', labelOffset: [1, 1], color: '#3f5bff' },
      { id: 'gap', type: 'segment', from: [0, 6], to: [0, 8], color: '#f04438', label: 'd = ?', labelOffset: [1.35, 0.1] },
      { id: 'angle-e', type: 'angle', vertex: [0, 6], from: [0, 0], to: [8, 6], radius: 0.8, right: true },
      { id: 'angle-f', type: 'angle', vertex: [0, 8], from: [0, 0], to: [6, 8], radius: 0.8, right: true },
      { id: 'p-o', type: 'point', at: [0, 0], label: 'O', labelOffset: [-0.9, -0.7] },
      { id: 'p-e', type: 'point', at: [0, 6], label: 'E', labelOffset: [0.25, 0.45] },
      { id: 'p-f', type: 'point', at: [0, 8], label: 'F', labelOffset: [-0.6, 0.45] },
    ],
    stepHighlights: [
      ['ab', 'cd', 'oe', 'of', 'angle-e', 'angle-f'],
      ['gap'],
      ['gap'],
    ],
  },

  /* 13. 三视图：由三视图还原几何体 */
  'q-view-1': {
    viewBox: { xMin: -1, yMin: -1.8, xMax: 11, yMax: 5.4 },
    caption: '主视图、左视图为正方形，俯视图为圆',
    elements: [
      { id: 'front', type: 'polygon', points: [[0, 0], [3, 0], [3, 3], [0, 3]], fill: FILL_BLUE },
      { id: 'left', type: 'polygon', points: [[4, 0], [7, 0], [7, 3], [4, 3]], fill: FILL_BLUE },
      { id: 'top', type: 'circle', center: [9.5, 1.5], r: 1.5, fill: FILL_ORANGE },
      { id: 'lbl-front', type: 'label', at: [1.5, -0.75], text: '主视图（正方形）', size: 12 },
      { id: 'lbl-left', type: 'label', at: [5.5, -0.75], text: '左视图（正方形）', size: 12 },
      { id: 'lbl-top', type: 'label', at: [9.5, -0.75], text: '俯视图（圆）', size: 12 },
      { id: 'title', type: 'label', at: [5, 4.4], text: '三视图', bold: true, size: 14 },
    ],
    stepHighlights: [
      ['top', 'lbl-top'],
      ['front', 'left', 'lbl-front', 'lbl-left'],
      ['front', 'left', 'top', 'lbl-front', 'lbl-left', 'lbl-top'],
    ],
  },

  /* 14. 俯视图方格数字：数小正方体 */
  'q-view-2': {
    viewBox: { xMin: -2.4, yMin: -0.9, xMax: 4.2, yMax: 3.9 },
    caption: '俯视图（方格内数字表示该位置小正方体的个数）',
    elements: [
      { id: 'r1c1', type: 'polygon', points: [[0, 2], [1, 2], [1, 3], [0, 3]], fill: FILL_BLUE },
      { id: 'r1c2', type: 'polygon', points: [[1, 2], [2, 2], [2, 3], [1, 3]], fill: FILL_BLUE },
      { id: 'r1c3', type: 'polygon', points: [[2, 2], [3, 2], [3, 3], [2, 3]], fill: FILL_BLUE },
      { id: 'r2c1', type: 'polygon', points: [[0, 1], [1, 1], [1, 2], [0, 2]], fill: FILL_ORANGE },
      { id: 'r2c2', type: 'polygon', points: [[1, 1], [2, 1], [2, 2], [1, 2]], fill: FILL_ORANGE },
      { id: 'r2c3', type: 'polygon', points: [[2, 1], [3, 1], [3, 2], [2, 2]], fill: FILL_ORANGE },
      { id: 'r3c1', type: 'polygon', points: [[0, 0], [1, 0], [1, 1], [0, 1]], fill: FILL_BLUE },
      { id: 'r3c2', type: 'polygon', points: [[1, 0], [2, 0], [2, 1], [1, 1]], fill: FILL_BLUE },
      { id: 'r3c3', type: 'polygon', points: [[2, 0], [3, 0], [3, 1], [2, 1]], fill: FILL_BLUE },
      { id: 'n-r1c1', type: 'label', at: [0.5, 2.45], text: '1', bold: true, size: 15 },
      { id: 'n-r1c2', type: 'label', at: [1.5, 2.45], text: '2', bold: true, size: 15 },
      { id: 'n-r1c3', type: 'label', at: [2.5, 2.45], text: '1', bold: true, size: 15 },
      { id: 'n-r2c1', type: 'label', at: [0.5, 1.45], text: '0', bold: true, size: 15 },
      { id: 'n-r2c2', type: 'label', at: [1.5, 1.45], text: '1', bold: true, size: 15 },
      { id: 'n-r2c3', type: 'label', at: [2.5, 1.45], text: '0', bold: true, size: 15 },
      { id: 'n-r3c1', type: 'label', at: [0.5, 0.45], text: '1', bold: true, size: 15 },
      { id: 'n-r3c2', type: 'label', at: [1.5, 0.45], text: '0', bold: true, size: 15 },
      { id: 'n-r3c3', type: 'label', at: [2.5, 0.45], text: '1', bold: true, size: 15 },
      { id: 'row1', type: 'label', at: [-1.15, 2.5], text: '第一行', size: 11, anchor: 'middle', color: '#667085' },
      { id: 'row2', type: 'label', at: [-1.15, 1.5], text: '第二行', size: 11, anchor: 'middle', color: '#667085' },
      { id: 'row3', type: 'label', at: [-1.15, 0.5], text: '第三行', size: 11, anchor: 'middle', color: '#667085' },
    ],
    stepHighlights: [
      [],
      [
        'r1c1', 'r1c2', 'r1c3', 'n-r1c1', 'n-r1c2', 'n-r1c3',
        'r2c1', 'r2c2', 'r2c3', 'n-r2c1', 'n-r2c2', 'n-r2c3',
        'r3c1', 'r3c2', 'r3c3', 'n-r3c1', 'n-r3c2', 'n-r3c3',
      ],
      [],
    ],
  },
}
