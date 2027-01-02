import type { WorkbenchQuestion } from '@/services/types'

/**
 * 「AI 解题工作台」预置题目（mock）。
 *
 * 每道题 = 题干 + 分步题解 + 一份解题模型描述：
 * - 立体几何：model.kind = '3d'，按 SolidModel（顶点/棱/面/相机预设）描述，Three.js 渲染；
 * - 平面几何 / 函数：model.kind = '2d'，复用题目题图格式（QuestionFigure），SVG 渲染。
 *
 * 接入真实 Agent 后，这份文件由「题干 → 题解 steps + 模型 JSON」的服务端返回替代，
 * 前端渲染与交互逻辑不需要改动。
 */

const FACE_BLUE = '#3f5bff'
const FACE_ORANGE = '#ff8a3d'

/* ------------------------------------------------------------------ */
/* 0. 平面几何：等腰三角形三线合一（分步生长演示）                       */
/*    题目原图 → 证明底角相等 → 作中线 → 逐段高亮 → 出直角 → 结论        */
/* ------------------------------------------------------------------ */
const isoThreeLines: WorkbenchQuestion = {
  id: 'wb-iso-bisect',
  category: '平面几何',
  title: '等腰三角形三线合一',
  stem: '在 $\\triangle ABC$ 中，$AB=AC=5$，$BC=6$，$D$ 为 $BC$ 的中点。求证：$AD\\perp BC$。',
  answer: '$AD\\perp BC$',
  difficulty: 1,
  capability: '二维模型 · 逐元素生长 / 虚线辅助线 / 逐段高亮',
  keywords: ['等腰', '三线合一', '中线', '中点', '垂直', '全等', '三角形', '证明', '底角'],
  steps: [
    { title: '第 1 步：原图', body: '', tex: 'AB=AC=5,\\ BC=6' },
    { title: '第 2 步：底角相等', body: '', tex: '\\because AB=AC\\ \\therefore \\angle B=\\angle C' },
    { title: '第 3 步：作中线', body: '', tex: 'BD=DC=\\dfrac{1}{2}BC=3' },
    { title: '第 4 步：两边全等', body: '', tex: '\\triangle ABD\\cong\\triangle ACD' },
    { title: '第 5 步：出现直角', body: '', tex: '\\angle ADB=\\angle ADC=90^\\circ' },
    { title: '第 6 步：三线合一', body: '', tex: '\\therefore AD\\perp BC' },
  ],
  model: {
    kind: '2d',
    hint: '每个元素写在 build.reveal 里：切到该步才生长（线段用 stroke-dashoffset 遮罩），build.highlight 负责本步脉冲高亮',
    spec: {
      viewBox: { xMin: -1.8, yMin: -0.9, xMax: 7.8, yMax: 4.7 },
      aspect: 'equal',
      legend: [
        { text: '已知', color: '#344054' },
        { text: '辅助线', color: FACE_ORANGE },
      ],
      elements: [
        {
          id: 't-abc',
          type: 'polygon',
          points: [
            [0, 0],
            [6, 0],
            [3, 4],
          ],
          fill: 'rgba(63,91,255,0.07)',
          color: '#344054',
        },
        { id: 's-bc', type: 'segment', from: [0, 0], to: [6, 0], label: '6', labelOffset: [-1.7, -0.44] },
        { id: 's-ab', type: 'segment', from: [0, 0], to: [3, 4], label: '5', labelOffset: [-0.36, 0.16] },
        { id: 's-ac', type: 'segment', from: [6, 0], to: [3, 4], label: '5', labelOffset: [0.36, 0.16] },
        { id: 'p-a', type: 'point', at: [3, 4], label: 'A', labelOffset: [-0.3, 0.3] },
        { id: 'p-b', type: 'point', at: [0, 0], label: 'B', labelOffset: [-0.48, -0.14] },
        { id: 'p-c', type: 'point', at: [6, 0], label: 'C', labelOffset: [0.36, -0.14] },
        /* 第 2 步：两个底角弧线（同一个半径 = 两角相等） */
        { id: 'a-b', type: 'angle', vertex: [0, 0], from: [3, 4], to: [6, 0], radius: 0.9, color: '#3f5bff' },
        { id: 'a-c', type: 'angle', vertex: [6, 0], from: [3, 4], to: [0, 0], radius: 0.9, color: '#3f5bff' },
        /* 第 3 步：中点记号 + 辅助线 AD */
        { id: 'm-d', type: 'midpoint', from: [0, 0], to: [6, 0], label: 'D', labelOffset: [0.3, -0.46], color: FACE_ORANGE },
        { id: 's-ad', type: 'segment', from: [3, 4], to: [3, 0], dashed: true, color: FACE_ORANGE },
        /* 第 4 步：底边两段的高亮覆盖线，逐段出现 */
        { id: 'h-bd', type: 'segment', from: [0, 0], to: [3, 0], color: FACE_ORANGE, width: 3.4 },
        { id: 'h-dc', type: 'segment', from: [3, 0], to: [6, 0], color: FACE_ORANGE, width: 3.4 },
        /* 第 5 步：直角符号 */
        { id: 'a-right', type: 'angle', vertex: [3, 0], from: [3, 4], to: [6, 0], right: true, radius: 0.5, color: FACE_ORANGE },
        /* 第 6 步：顶角被平分（两条等半径弧线） */
        { id: 'a-bad', type: 'angle', vertex: [3, 4], from: [0, 0], to: [3, 0], radius: 1, color: FACE_ORANGE },
        { id: 'a-cad', type: 'angle', vertex: [3, 4], from: [3, 0], to: [6, 0], radius: 1, color: FACE_ORANGE },
      ],
      build: [
        {
          label: '原图',
          reveal: [],
          highlight: ['t-abc', 's-ab', 's-ac', 's-bc', 'p-a', 'p-b', 'p-c'],
          tex: 'AB=AC=5,\\ BC=6',
        },
        {
          label: '底角相等',
          reveal: ['a-b', 'a-c'],
          highlight: ['a-b', 'a-c', 's-ab', 's-ac'],
          tex: '\\because AB=AC\\ \\therefore \\angle B=\\angle C',
        },
        {
          label: '作中线',
          reveal: ['m-d', 's-ad'],
          highlight: ['m-d', 's-ad', 's-bc'],
          tex: 'BD=DC=\\dfrac{1}{2}BC=3',
        },
        {
          label: '两边全等',
          reveal: ['h-bd', 'h-dc'],
          highlight: ['h-bd', 'h-dc', 's-ab', 's-ac', 's-ad'],
          tex: '\\triangle ABD\\cong\\triangle ACD',
        },
        {
          label: '出现直角',
          reveal: ['a-right'],
          highlight: ['a-right', 's-ad', 'h-bd'],
          tex: '\\angle ADB=\\angle ADC=90^\\circ',
        },
        {
          label: '三线合一',
          reveal: ['a-bad', 'a-cad'],
          highlight: ['a-right', 's-ad', 'a-bad', 'a-cad'],
          tex: '\\therefore AD\\perp BC',
        },
      ],
    },
  },
}


/* ------------------------------------------------------------------ */
/* 1. 立体几何：正方体截面                                              */
/* ------------------------------------------------------------------ */
const cubeSection: WorkbenchQuestion = {
  id: 'wb-cube-section',
  category: '立体几何',
  title: '正方体截面面积',
  stem:
    '正方体 $ABCD-A_1B_1C_1D_1$ 的棱长为 $2$，求过 $A_1$、$B$、$D$ 三点的截面面积。',
  answer: '$2\\sqrt{3}$',
  difficulty: 2,
  capability: '三维模型 · 拖拽旋转 / 滚轮缩放 / 截面高亮',
  keywords: ['正方体', '截面', '棱', '面', '立体', '空间', '体积'],
  steps: [
    {
      title: '第 1 步：找出截面的三条边',
      body:
        '截面由 $A_1$、$B$、$D$ 三点确定。分别连接 $A_1B$、$A_1D$、$BD$，截面就是三角形 $A_1BD$。',
    },
    {
      title: '第 2 步：计算三条边长',
      body:
        '正方体棱长为 $2$：$BD$ 是底面对角线，$BD=2\\sqrt{2}$；$A_1B$、$A_1D$ 是侧面对角线，也都是 $2\\sqrt{2}$。',
      tex: 'BD=A_1B=A_1D=2\\sqrt{2}',
    },
    {
      title: '第 3 步：求等边三角形面积',
      body:
        '截面是边长为 $2\\sqrt{2}$ 的等边三角形，面积 $S=\\dfrac{\\sqrt{3}}{4}a^2=\\dfrac{\\sqrt{3}}{4}\\times 8=2\\sqrt{3}$。',
      tex: 'S=\\dfrac{\\sqrt{3}}{4}(2\\sqrt{2})^2=2\\sqrt{3}',
    },
  ],
  model: {
    kind: '3d',
    hint: '正方体用 12 条棱 + 8 个顶点描述，截面 △A₁BD 用 face 描述并高亮',
    spec: {
      camera: { position: [4.2, 3.5, 5.0], target: [1, 1, 1], fov: 42 },
      caption: '正方体 ABCD-A₁B₁C₁D₁ 棱长 2，橙色平面为截面 △A₁BD',
      legend: [
        { text: '正方体棱', color: '#475467' },
        { text: '被遮挡的棱（虚线）', color: '#c7cdd8' },
        { text: '截面 △A₁BD', color: FACE_ORANGE },
      ],
      vertices: [
        { id: 'A', at: [0, 0, 0], label: 'A', labelOffset: [-0.26, -0.2, -0.26] },
        { id: 'B', at: [2, 0, 0], label: 'B', labelOffset: [0.26, -0.2, -0.26] },
        { id: 'C', at: [2, 0, 2], label: 'C', labelOffset: [0.26, -0.2, 0.26] },
        { id: 'D', at: [0, 0, 2], label: 'D', labelOffset: [-0.26, -0.2, 0.26] },
        { id: 'A1', at: [0, 2, 0], label: 'A₁', labelOffset: [-0.24, 0.24, -0.24] },
        { id: 'B1', at: [2, 2, 0], label: 'B₁', labelOffset: [0.24, 0.24, -0.24] },
        { id: 'C1', at: [2, 2, 2], label: 'C₁', labelOffset: [0.24, 0.24, 0.24] },
        { id: 'D1', at: [0, 2, 2], label: 'D₁', labelOffset: [-0.24, 0.24, 0.24] },
      ],
      faces: [
        { id: 'f-bottom', vertices: ['A', 'B', 'C', 'D'], color: FACE_BLUE, opacity: 0.08 },
        {
          id: 'f-section',
          vertices: ['A1', 'B', 'D'],
          color: FACE_ORANGE,
          opacity: 0.3,
        },
      ],
      edges: [
        { id: 'e-ab', from: 'A', to: 'B', dashed: true },
        { id: 'e-bc', from: 'B', to: 'C', label: '2' },
        { id: 'e-cd', from: 'C', to: 'D' },
        { id: 'e-da', from: 'D', to: 'A', dashed: true },
        { id: 'e-a1b1', from: 'A1', to: 'B1' },
        { id: 'e-b1c1', from: 'B1', to: 'C1' },
        { id: 'e-c1d1', from: 'C1', to: 'D1' },
        { id: 'e-d1a1', from: 'D1', to: 'A1' },
        { id: 'e-aa1', from: 'A', to: 'A1', dashed: true },
        { id: 'e-bb1', from: 'B', to: 'B1' },
        { id: 'e-cc1', from: 'C', to: 'C1' },
        { id: 'e-dd1', from: 'D', to: 'D1' },
        { id: 'e-a1b', from: 'A1', to: 'B', color: FACE_ORANGE },
        { id: 'e-a1d', from: 'A1', to: 'D', color: FACE_ORANGE },
        { id: 'e-bd', from: 'B', to: 'D', color: FACE_ORANGE },
      ],
      stepHighlights: [
        ['A1', 'B', 'D', 'e-a1b', 'e-a1d', 'e-bd', 'f-section'],
        ['e-a1b', 'e-a1d', 'e-bd', 'A1', 'B', 'D'],
        ['f-section', 'e-a1b', 'e-a1d', 'e-bd'],
      ],
    },
  },
}

/* ------------------------------------------------------------------ */
/* 2. 立体几何：三棱锥体积                                              */
/* ------------------------------------------------------------------ */
const pyramidVolume: WorkbenchQuestion = {
  id: 'wb-pyramid-volume',
  category: '立体几何',
  title: '三棱锥体积',
  stem:
    '在三棱锥 $P-ABC$ 中，$PA\\perp$ 平面 $ABC$，$AB=AC=2$，$\\angle BAC=90^\\circ$，$PA=3$，求三棱锥的体积。',
  answer: '$2$',
  difficulty: 2,
  capability: '三维模型 · 底面/高线高亮 / 视角预设',
  keywords: ['三棱锥', '棱锥', '体积', '垂直', '高', '立体'],
  steps: [
    {
      title: '第 1 步：确定底面与高',
      body:
        '因为 $PA\\perp$ 平面 $ABC$，所以 $PA$ 就是三棱锥的高，$h=PA=3$，底面是 $\\triangle ABC$。',
      tex: 'h=PA=3',
    },
    {
      title: '第 2 步：求底面面积',
      body:
        '$\\triangle ABC$ 是直角三角形，两条直角边 $AB=AC=2$，所以 $S_{\\triangle ABC}=\\dfrac{1}{2}\\times 2\\times 2=2$。',
      tex: 'S_{\\triangle ABC}=2',
    },
    {
      title: '第 3 步：代入体积公式',
      body: '三棱锥体积 $V=\\dfrac{1}{3}S h=\\dfrac{1}{3}\\times 2\\times 3=2$。',
      tex: 'V=\\dfrac{1}{3}Sh=2',
    },
  ],
  model: {
    kind: '3d',
    hint: '底面 f-abc 与高线 e-pa 分开描述，便于按步骤单独高亮',
    spec: {
      camera: { position: [4.4, 3.7, 4.9], target: [0.7, 1.1, 0.7], fov: 45 },
      caption: '三棱锥 P-ABC：PA⊥底面 ABC，PA=3，底面为等腰直角三角形',
      legend: [
        { text: '棱', color: '#475467' },
        { text: '底面 △ABC', color: FACE_BLUE },
        { text: '高 PA', color: FACE_ORANGE },
      ],
      vertices: [
        { id: 'A', at: [0, 0, 0], label: 'A', labelOffset: [-0.25, -0.2, -0.25] },
        { id: 'B', at: [2, 0, 0], label: 'B', labelOffset: [0.26, -0.18, -0.2] },
        { id: 'C', at: [0, 0, 2], label: 'C', labelOffset: [-0.2, -0.18, 0.26] },
        { id: 'P', at: [0, 3, 0], label: 'P', labelOffset: [-0.2, 0.24, -0.2] },
      ],
      faces: [
        {
          id: 'f-abc',
          vertices: ['A', 'B', 'C'],
          color: FACE_BLUE,
          opacity: 0.16,
          label: '底面',
          labelOffset: [0.3, -0.3, 0.5],
        },
        { id: 'f-pbc', vertices: ['P', 'B', 'C'], color: FACE_BLUE, opacity: 0.06 },
        { id: 'f-pab', vertices: ['P', 'A', 'B'], color: FACE_BLUE, opacity: 0.05 },
        { id: 'f-pac', vertices: ['P', 'A', 'C'], color: FACE_BLUE, opacity: 0.05 },
      ],
      edges: [
        { id: 'e-ab', from: 'A', to: 'B', label: '2' },
        { id: 'e-ac', from: 'A', to: 'C', label: '2' },
        { id: 'e-bc', from: 'B', to: 'C' },
        { id: 'e-pa', from: 'P', to: 'A', label: '3', color: FACE_ORANGE },
        { id: 'e-pb', from: 'P', to: 'B' },
        { id: 'e-pc', from: 'P', to: 'C' },
      ],
      stepHighlights: [
        ['e-pa', 'P', 'A', 'f-abc'],
        ['f-abc', 'e-ab', 'e-ac', 'e-bc', 'A', 'B', 'C'],
        ['f-abc', 'e-pa', 'e-pb', 'e-pc'],
      ],
    },
  },
}

/* ------------------------------------------------------------------ */
/* 3. 平面几何：等腰三角形三线合一 + 勾股定理                            */
/* ------------------------------------------------------------------ */
const isoTriangle: WorkbenchQuestion = {
  id: 'wb-iso-triangle',
  category: '平面几何',
  title: '等腰三角形求高',
  stem: '在 $\\triangle ABC$ 中，$AB=AC=5$，$BC=6$，$AD\\perp BC$ 于点 $D$，求 $AD$ 的长。',
  answer: '$AD=4$',
  difficulty: 1,
  capability: '二维模型 · 三线合一 / 直角符号 / 步骤联动高亮',
  keywords: ['三角形', '等腰', '直角', '勾股', '中线', '平面', '角'],
  steps: [
    {
      title: '第 1 步：等腰三角形三线合一',
      body:
        '因为 $AB=AC$，所以 $\\triangle ABC$ 是等腰三角形；底边上的高 $AD$、中线、顶角平分线互相重合。',
    },
    {
      title: '第 2 步：求 BD',
      body: '由三线合一，$D$ 是 $BC$ 的中点，所以 $BD=\\dfrac{1}{2}BC=3$。',
      tex: 'BD=\\dfrac{1}{2}\\times 6=3',
    },
    {
      title: '第 3 步：勾股定理求高',
      body:
        '在 $Rt\\triangle ABD$ 中，$AD^2=AB^2-BD^2=25-9=16$，所以 $AD=4$。',
      tex: 'AD=\\sqrt{5^2-3^2}=4',
    },
  ],
  model: {
    kind: '2d',
    hint: '复用题图 SVG 渲染器：三角形、线段、直角符号、点标注',
    spec: {
      viewBox: { xMin: -1.2, yMin: -1.6, xMax: 7.2, yMax: 5.6 },
      aspect: 'equal',
      caption: '等腰 △ABC 中 AB=AC=5，BC=6，AD⊥BC 于 D',
      elements: [
        {
          id: 't-abc',
          type: 'polygon',
          points: [
            [0, 0],
            [6, 0],
            [3, 4],
          ],
          fill: 'rgba(63,91,255,0.08)',
          color: '#344054',
        },
        { id: 's-bc', type: 'segment', from: [0, 0], to: [6, 0], label: '6', labelOffset: [0, -0.32] },
        { id: 's-ab', type: 'segment', from: [0, 0], to: [3, 4], label: '5', labelOffset: [-0.3, 0.1] },
        { id: 's-ac', type: 'segment', from: [6, 0], to: [3, 4], label: '5', labelOffset: [0.3, 0.1] },
        { id: 's-ad', type: 'segment', from: [3, 4], to: [3, 0], label: 'AD', labelOffset: [0.34, 0.4] },
        { id: 'a-right', type: 'angle', vertex: [3, 0], from: [3, 4], to: [6, 0], right: true, radius: 0.5 },
        { id: 'p-a', type: 'point', at: [3, 4], label: 'A', labelOffset: [-0.28, 0.28] },
        { id: 'p-b', type: 'point', at: [0, 0], label: 'B', labelOffset: [-0.42, -0.12] },
        { id: 'p-c', type: 'point', at: [6, 0], label: 'C', labelOffset: [0.34, -0.12] },
        { id: 'p-d', type: 'point', at: [3, 0], label: 'D', labelOffset: [0.32, -0.34] },
      ],
      stepHighlights: [
        ['t-abc', 's-bc', 'p-b', 'p-c'],
        ['s-bc', 'p-b', 'p-c', 'p-d'],
        ['s-ad', 'a-right', 'p-a', 'p-d', 't-abc'],
      ],
    },
  },
}

/* ------------------------------------------------------------------ */
/* 4. 函数：二次函数顶点与最值                                          */
/* ------------------------------------------------------------------ */
const quadraticVertex: WorkbenchQuestion = {
  id: 'wb-quadratic-vertex',
  category: '函数',
  title: '二次函数顶点与最值',
  stem: '已知二次函数 $y=x^2-4x+3$，求它的顶点坐标、对称轴，并说明当 $x$ 取何值时有最小值。',
  answer: '顶点 $(2,-1)$，对称轴 $x=2$，最小值 $-1$',
  difficulty: 2,
  capability: '二维模型 · 坐标系 / 抛物线 / 对称轴与顶点联动',
  keywords: ['函数', '二次', '抛物线', '顶点', '对称轴', '最值', '一次', '图象', '象限'],
  steps: [
    {
      title: '第 1 步：配方化为顶点式',
      body:
        '$y=x^2-4x+3=(x^2-4x+4)-1=(x-2)^2-1$，所以顶点式为 $y=(x-2)^2-1$。',
      tex: 'y=(x-2)^2-1',
    },
    {
      title: '第 2 步：读顶点与对称轴',
      body:
        '对照 $y=a(x-h)^2+k$，得 $h=2$、$k=-1$：顶点 $(2,-1)$，对称轴是直线 $x=2$。',
      tex: 'x=2',
    },
    {
      title: '第 3 步：判断最值',
      body: '$a=1>0$，抛物线开口向上，顶点处取最小值，所以最小值是 $-1$（此时 $x=2$）。',
      tex: 'y_{\\min}=-1',
    },
  ],
  model: {
    kind: '2d',
    hint: '坐标系 + 函数曲线 + 对称轴辅助线 + 顶点，随步骤高亮',
    spec: {
      viewBox: { xMin: -2, yMin: -3.4, xMax: 6, yMax: 8 },
      aspect: 'stretch',
      caption: 'y = x² - 4x + 3 的图象：顶点 (2,-1)，对称轴 x = 2',
      legend: [
        { text: '函数图象', color: '#3f5bff' },
        { text: '对称轴（辅助线）', color: '#ff8a3d' },
      ],
      elements: [
        { id: 'axes', type: 'axes', xRange: [-2, 6], yRange: [-3.4, 8], grid: true, ticks: true },
        {
          id: 'f-q',
          type: 'function',
          kind: 'quadratic',
          quadratic: { form: 'general', a: 1, b: -4, c: 3 },
          domain: [-1.4, 5.4],
          label: 'y = x² - 4x + 3',
        },
        {
          id: 's-axis',
          type: 'segment',
          from: [2, -3.4],
          to: [2, 8],
          dashed: true,
          color: '#ff8a3d',
          label: 'x = 2',
          labelOffset: [0.5, -0.6],
        },
        { id: 'p-v', type: 'point', at: [2, -1], label: '(2,-1)', labelOffset: [0.35, 0.45], color: '#ff8a3d' },
        { id: 'p-x1', type: 'point', at: [1, 0], label: '1', labelOffset: [-0.1, 0.34], hollow: true },
        { id: 'p-x2', type: 'point', at: [3, 0], label: '3', labelOffset: [0.16, 0.34], hollow: true },
      ],
      stepHighlights: [
        ['f-q', 'p-v'],
        ['p-v', 's-axis', 'f-q'],
        ['p-v', 's-axis', 'f-q'],
      ],
    },
  },
}

/** 预置题目（题目卡片与关键词匹配都基于这份列表） */
export const workbenchQuestions: WorkbenchQuestion[] = [
  isoThreeLines,
  cubeSection,
  pyramidVolume,
  isoTriangle,
  quadraticVertex,
]

/**
 * 对话里的「步骤号 + 公式」列表：只有分步生长型题图才有，
 * 数据来自 figure.build，与左侧步骤一一对应。
 */
export function stepFormulasOf(question: WorkbenchQuestion) {
  if (question.model.kind !== '2d') return undefined
  const build = question.model.spec.build
  if (!build?.length) return undefined
  return build.map((step, index) => ({
    label: step.label ?? `第 ${index + 1} 步`,
    tex: step.tex ?? question.steps[index]?.tex ?? '',
  }))
}

export function findWorkbenchQuestion(id: string | null | undefined) {
  if (!id) return workbenchQuestions[0]
  return workbenchQuestions.find((item) => item.id === id) ?? workbenchQuestions[0]
}

/**
 * 模拟 Agent 的「题干 → 题型」识别：按关键词命中次数打分。
 * 真实环境这一步由大模型完成，前端只消费它返回的 category / steps / model。
 */
export function matchWorkbenchQuestion(input: string) {
  const text = input.trim()
  if (!text) return { question: workbenchQuestions[0], matched: false }

  let best = workbenchQuestions[0]
  let bestScore = 0
  workbenchQuestions.forEach((question) => {
    const score = question.keywords.reduce((sum, word) => (text.includes(word) ? sum + 1 : sum), 0)
    if (score > bestScore) {
      best = question
      bestScore = score
    }
  })

  if (bestScore === 0) {
    // 没有命中关键词时按题型兜底：立体 → 三棱锥体积，函数 → 二次函数，其余 → 平面几何
    if (/体|棱|面|空间|立方|球|柱|锥/.test(text)) best = pyramidVolume
    else if (/函数|图象|坐标|最值|方程/.test(text)) best = quadraticVertex
    else best = isoTriangle
  }

  return { question: best, matched: bestScore > 0 }
}

/** 构造 Agent 的解题回复（纯文本模板，支持 $...$ 公式） */
export function buildAgentStepsMessage(question: WorkbenchQuestion) {
  // 分步生长题：正文留空，对话里只由 stepFormulas 列出步骤号与公式
  if (stepFormulasOf(question)) return ''
  return [
    `已建模：${question.category} · ${question.title}。`,
    `答案：${question.answer}`,
  ].join('\n\n')
}
