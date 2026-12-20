import type { Lesson, ManimClip } from '@/services/types'
import { point } from './textbook'

/**
 * Manim 示例片段清单。
 * 视频与封面位于 public/media/manim/，由 manim/scenes/*.py 渲染生成；
 * 渲染脚本见 manim/render.sh，页面「通用数学能力」说明中会展示生成方式。
 */
export const manimClips: Record<string, ManimClip> = {
  'clip-linear': {
    id: 'clip-linear',
    title: '一次函数图象随 k、b 变化',
    video: '/media/manim/linear-function.mp4',
    poster: '/media/manim/linear-function.jpg',
    duration: '约 12 秒',
    description: 'Manim 动态演示：固定 b 改变 k 时直线的倾斜变化，以及固定 k 改变 b 时直线的上下平移。',
    source: 'manim/scenes/linear_function.py',
    scene: 'LinearFunctionScene',
    renderCommand: 'manim -qm manim/scenes/linear_function.py LinearFunctionScene',
  },
  'clip-quadratic': {
    id: 'clip-quadratic',
    title: '抛物线的开口、对称轴与顶点',
    video: '/media/manim/quadratic-function.mp4',
    poster: '/media/manim/quadratic-function.jpg',
    duration: '约 14 秒',
    description: 'Manim 动态演示：a 的符号决定开口方向，参数变化时顶点沿对称轴移动，最小值随之改变。',
    source: 'manim/scenes/quadratic_function.py',
    scene: 'QuadraticFunctionScene',
    renderCommand: 'manim -qm manim/scenes/quadratic_function.py QuadraticFunctionScene',
  },
  'clip-pythagoras': {
    id: 'clip-pythagoras',
    title: '勾股定理的面积拼图证明',
    video: '/media/manim/pythagoras.mp4',
    poster: '/media/manim/pythagoras.jpg',
    duration: '约 16 秒',
    description: 'Manim 动态演示：以直角三角形三边为边长的三个正方形，两个小正方形面积之和等于大正方形面积。',
    source: 'manim/scenes/pythagoras.py',
    scene: 'PythagorasScene',
    renderCommand: 'manim -qm manim/scenes/pythagoras.py PythagorasScene',
  },
  'clip-solid': {
    id: 'clip-solid',
    title: '立体几何：旋转体与三视图',
    video: '/media/manim/solid-geometry.mp4',
    poster: '/media/manim/solid-geometry.jpg',
    duration: '约 18 秒',
    description: 'Manim 三维场景演示：正方体、圆柱绕轴旋转，配合三视图方向说明，用于空间几何可视化。',
    source: 'manim/scenes/solid_geometry.py',
    scene: 'SolidGeometryScene',
    renderCommand: 'manim -qm manim/scenes/solid_geometry.py SolidGeometryScene',
  },
}

export const lessons: Lesson[] = [
  {
    id: 'lesson-linear-function',
    knowledgePointId: point('一次函数的图象与性质').id,
    title: '一次函数的图象与性质',
    subtitle: '从关系式到一条直线：k 与 b 各管什么',
    grade: '八年级',
    bookTitle: '八年级上册',
    chapterTitle: point('一次函数的图象与性质').chapterTitle,
    objectives: [
      '会画一次函数 y = kx + b 的图象，并说明 k、b 对图象的影响',
      '能由两点坐标求出一次函数解析式',
      '能用一次函数的图象解释实际问题的变化趋势',
    ],
    blocks: [
      {
        type: 'concept',
        title: '概念梳理',
        items: [
          {
            title: '什么是一次函数',
            body: '形如 $y=kx+b$（$k\\ne 0$，$k$、$b$ 为常数）的函数叫做一次函数。当 $b=0$ 时，$y=kx$ 也叫做正比例函数，它的图象必过原点。',
          },
          {
            title: '图象的形状',
            body: '一次函数的图象是一条直线，所以只要确定两个点就能画出整条直线。最省事的两个点是它与两条坐标轴的交点：$(0,\\,b)$ 和 $\\left(-\\dfrac{b}{k},\\,0\\right)$。',
          },
          {
            title: 'k 与 b 的分工',
            body: '$k$ 决定直线的倾斜方向与陡缓：$k>0$ 时 $y$ 随 $x$ 的增大而增大，$k<0$ 时 $y$ 随 $x$ 的增大而减小；$|k|$ 越大直线越陡。$b$ 决定直线与 $y$ 轴交点的位置，$b>0$ 交于正半轴。',
          },
        ],
      },
      {
        type: 'graph',
        title: '拖动滑块，观察 k、b 的作用',
        spec: {
          kind: 'function',
          expression: 'y = kx + b',
          evalExpr: 'k*x + b',
          params: [
            { key: 'k', label: 'k（斜率）', min: -3, max: 3, step: 0.1, value: 1 },
            { key: 'b', label: 'b（截距）', min: -5, max: 5, step: 0.5, value: 2 },
          ],
          domain: [-6, 6],
          yRange: [-8, 8],
        },
      },
      {
        type: 'formula',
        title: '核心公式',
        items: [
          { tex: 'y=kx+b\\quad(k\\ne 0)', caption: '一次函数一般式，图象是一条直线' },
          { tex: '\\left(-\\frac{b}{k},\\,0\\right),\\quad (0,\\,b)', caption: '与 x 轴、y 轴的交点坐标' },
          {
            tex: 'k>0\\Rightarrow y\\text{ 随 }x\\text{ 增大而增大}',
            caption: 'k < 0 时结论相反，这就是判断增减性的依据',
          },
        ],
      },
      {
        type: 'manim',
        title: 'Manim 动态演示',
        clip: manimClips['clip-linear'],
      },
      {
        type: 'example',
        title: '例题精讲',
        example: {
          id: 'ex-linear-1',
          title: '待定系数法求解析式',
          question:
            '已知一次函数的图象经过点 $A(-1,\\,1)$ 和点 $B(2,\\,7)$。（1）求这个一次函数的解析式；（2）判断 $y$ 随 $x$ 的变化情况；（3）求图象与坐标轴围成的三角形面积。',
          steps: [
            {
              title: '第 1 步：设解析式',
              body: '因为是一次函数，设 $y=kx+b$（$k\\ne 0$），其中 k、b 是待定系数。',
              tex: 'y=kx+b',
            },
            {
              title: '第 2 步：代入两点坐标',
              body: '把 A、B 的坐标分别代入，得到关于 k、b 的二元一次方程组。',
              tex: '\\begin{cases}-k+b=1\\\\ 2k+b=7\\end{cases}',
            },
            {
              title: '第 3 步：解方程组',
              body: '两式相减消去 b：$3k=6$，得 $k=2$；代回得 $b=3$。',
              tex: 'k=2,\\quad b=3',
            },
            {
              title: '第 4 步：写出解析式并回答',
              body: '解析式为 $y=2x+3$。因为 $k=2>0$，所以 $y$ 随 $x$ 的增大而增大。令 $x=0$ 得 $y=3$，令 $y=0$ 得 $x=-\\dfrac{3}{2}$，故与坐标轴交于 $(0,3)$、$\\left(-\\dfrac{3}{2},0\\right)$，围成三角形面积 $S=\\dfrac{1}{2}\\times\\dfrac{3}{2}\\times 3=\\dfrac{9}{4}$。',
              tex: 'S=\\frac{1}{2}\\cdot\\frac{3}{2}\\cdot 3=\\frac{9}{4}',
            },
          ],
          answer: '（1）$y=2x+3$；（2）$y$ 随 $x$ 增大而增大；（3）面积为 $\\dfrac{9}{4}$。',
          tip: '看到「图象经过两点」就应想到待定系数法：设解析式 → 代点 → 解方程组 → 回写。',
        },
      },
      {
        type: 'note',
        title: '易错提醒',
        body: '① $k\\ne 0$ 是一次函数的前提，$k=0$ 时是常数函数，图象是平行于 x 轴的直线；② 求与 x 轴交点时令 $y=0$，容易与 $y$ 轴交点混淆；③ 平移规律是「上加下减」，只改变 $b$，不改变 $k$。',
      },
    ],
    relatedQuestionIds: ['q-linear-1', 'q-linear-2'],
    updatedAt: '2026-12-10',
  },
  {
    id: 'lesson-quadratic-function',
    knowledgePointId: point('抛物线的图象与性质').id,
    title: '二次函数的图象与性质',
    subtitle: '开口、对称轴、顶点：一条抛物线的三件事',
    grade: '九年级',
    bookTitle: '九年级下册',
    chapterTitle: point('抛物线的图象与性质').chapterTitle,
    objectives: [
      '能说出 a、b、c 对抛物线开口方向、对称轴、顶点的影响',
      '会把一般式化为顶点式，并写出顶点与最值',
      '能结合图象判断函数值的取值范围',
    ],
    blocks: [
      {
        type: 'concept',
        title: '概念梳理',
        items: [
          {
            title: '二次函数的定义',
            body: '形如 $y=ax^2+bx+c$（$a\\ne 0$）的函数叫二次函数，它的图象是一条抛物线。',
          },
          {
            title: '开口由 a 决定',
            body: '$a>0$ 时开口向上，函数有最小值；$a<0$ 时开口向下，函数有最大值。$|a|$ 越大，开口越小（越「瘦」）。',
          },
          {
            title: '对称轴与顶点',
            body: '对称轴是直线 $x=-\\dfrac{b}{2a}$，顶点坐标是 $\\left(-\\dfrac{b}{2a},\\,\\dfrac{4ac-b^2}{4a}\\right)$。把一般式配方成顶点式 $y=a(x-h)^2+k$ 后，顶点 $(h,k)$ 一眼可见。',
          },
        ],
      },
      {
        type: 'graph',
        title: '拖动滑块，观察抛物线的变化',
        spec: {
          kind: 'function',
          expression: 'y = ax² + bx + c',
          evalExpr: 'a*x*x + b*x + c',
          params: [
            { key: 'a', label: 'a（开口）', min: -2, max: 2, step: 0.1, value: 1 },
            { key: 'b', label: 'b', min: -6, max: 6, step: 0.5, value: -2 },
            { key: 'c', label: 'c', min: -6, max: 6, step: 0.5, value: -3 },
          ],
          domain: [-8, 8],
          yRange: [-10, 10],
        },
      },
      {
        type: 'formula',
        title: '核心公式',
        items: [
          { tex: 'y=a(x-h)^2+k', caption: '顶点式，顶点为 (h, k)' },
          { tex: 'x=-\\frac{b}{2a}', caption: '对称轴（也是取得最值时的 x）' },
          { tex: 'y_{\\max/\\min}=\\frac{4ac-b^2}{4a}', caption: 'a > 0 取最小值，a < 0 取最大值' },
        ],
      },
      { type: 'manim', title: 'Manim 动态演示', clip: manimClips['clip-quadratic'] },
      {
        type: 'example',
        title: '例题精讲',
        example: {
          id: 'ex-quad-1',
          title: '配方求顶点与最值',
          question:
            '已知二次函数 $y=x^2-4x+3$。（1）把它化成顶点式，写出对称轴和顶点坐标；（2）求它与 x 轴的交点；（3）当 $0\\le x\\le 3$ 时，求 $y$ 的取值范围。',
          steps: [
            {
              title: '第 1 步：配方',
              body: '提取二次项系数后配上一次项系数一半的平方：$y=x^2-4x+4-4+3=(x-2)^2-1$。',
              tex: 'y=(x-2)^2-1',
            },
            {
              title: '第 2 步：读图信息',
              body: '由顶点式可知对称轴为直线 $x=2$，顶点为 $(2,\\,-1)$；$a=1>0$，开口向上，所以有最小值 $-1$。',
              tex: 'x=2,\\quad (2,-1)',
            },
            {
              title: '第 3 步：求与 x 轴交点',
              body: '令 $y=0$：$(x-2)^2=1$，得 $x=1$ 或 $x=3$，交点为 $(1,0)$、$(3,0)$。',
              tex: '(1,0),\\ (3,0)',
            },
            {
              title: '第 4 步：限定区间求值域',
              body: '在 $0\\le x\\le 3$ 上，抛物线先减后增，顶点 $x=2$ 在区间内，故最小值 $-1$；端点处 $x=0$ 时 $y=3$，$x=3$ 时 $y=0$，最大值取 $3$。',
              tex: '-1\\le y\\le 3',
            },
          ],
          answer: '（1）$y=(x-2)^2-1$，对称轴 $x=2$，顶点 $(2,-1)$；（2）$(1,0)$、$(3,0)$；（3）$-1\\le y\\le 3$。',
          tip: '求区间最值记得比较顶点与两个端点，不要只代端点。',
        },
      },
      {
        type: 'note',
        title: '易错提醒',
        body: '① 用公式写对称轴时别漏负号；② 已知 $a>0$ 说「有最小值」而不是「有最大值」；③ 图象平移遵循「左加右减、上加下减」，只改 $h$、$k$，不改变 $a$。',
      },
    ],
    relatedQuestionIds: ['q-quad-1', 'q-quad-2'],
    updatedAt: '2026-12-11',
  },
  {
    id: 'lesson-pythagoras',
    knowledgePointId: point('勾股定理').id,
    title: '勾股定理',
    subtitle: '用面积看直角三角形三边的关系',
    grade: '八年级',
    bookTitle: '八年级上册',
    chapterTitle: point('勾股定理').chapterTitle,
    objectives: [
      '理解勾股定理的内容，能用面积法说明其成立',
      '会用勾股定理求直角三角形的未知边',
      '能在折叠、梯子等实际情境中建立直角三角形模型',
    ],
    blocks: [
      {
        type: 'concept',
        title: '概念梳理',
        items: [
          {
            title: '定理内容',
            body: '直角三角形两条直角边的平方和等于斜边的平方。若两直角边为 $a$、$b$，斜边为 $c$，则 $a^2+b^2=c^2$。',
          },
          {
            title: '为什么成立',
            body: '以三边为边长向外作正方形，两个小正方形的面积之和恰好等于大正方形的面积。这正是「面积法」证明的核心思路。',
          },
          {
            title: '常见勾股数',
            body: '能组成直角三角形三边的正整数叫勾股数，常见的有 $(3,4,5)$、$(5,12,13)$、$(8,15,17)$、$(7,24,25)$ 及其整数倍。',
          },
        ],
      },
      {
        type: 'figure',
        title: '拖动直角边，观察三个正方形面积的关系',
        spec: {
          kind: 'pythagoras',
          params: [
            { key: 'a', label: '直角边 a', min: 2, max: 6, step: 0.5, value: 3 },
            { key: 'b', label: '直角边 b', min: 2, max: 6, step: 0.5, value: 4 },
          ],
        },
      },
      {
        type: 'formula',
        title: '核心公式',
        items: [
          { tex: 'a^2+b^2=c^2', caption: '勾股定理（∠C = 90°）' },
          { tex: 'c=\\sqrt{a^2+b^2},\\quad a=\\sqrt{c^2-b^2}', caption: '已知两边求第三边' },
          { tex: 'a^2+b^2>c^2 \\Leftrightarrow \\text{锐角三角形}', caption: '与逆定理配合可判断三角形形状' },
        ],
      },
      { type: 'manim', title: 'Manim 动态演示', clip: manimClips['clip-pythagoras'] },
      {
        type: 'example',
        title: '例题精讲',
        example: {
          id: 'ex-pyth-1',
          title: '折叠中的勾股定理',
          question:
            '矩形 $ABCD$ 中，$AB=8$，$BC=10$，把矩形沿 $AE$ 折叠，使点 $D$ 落在 $BC$ 边上的点 $F$ 处。求 $CE$ 的长。',
          steps: [
            {
              title: '第 1 步：把折叠条件翻译成等式',
              body: '折叠前后图形全等，所以 $AF=AD=10$。',
              tex: 'AF=AD=10',
            },
            {
              title: '第 2 步：在直角三角形 ABF 中用勾股定理',
              body: '在 Rt△ABF 中，$AB=8$，$AF=10$，所以 $BF=\\sqrt{10^2-8^2}=6$，于是 $FC=BC-BF=4$。',
              tex: 'BF=\\sqrt{10^2-8^2}=6',
            },
            {
              title: '第 3 步：设未知数表示 CE',
              body: '设 $CE=x$，则 $DE=8-x$。由折叠 $EF=DE=8-x$。',
              tex: 'CE=x,\\ EF=8-x',
            },
            {
              title: '第 4 步：在直角三角形 EFC 中列方程',
              body: 'Rt△EFC 中 $FC^2+CE^2=EF^2$，即 $4^2+x^2=(8-x)^2$，解得 $x=3$。',
              tex: '4^2+x^2=(8-x)^2\\Rightarrow x=3',
            },
          ],
          answer: '$CE=3$。',
          tip: '折叠问题三步：找全等得等长 → 在已知三角形里用勾股 → 设未知数在另一个直角三角形里列方程。',
        },
      },
      {
        type: 'note',
        title: '易错提醒',
        body: '① 勾股定理只适用于直角三角形，使用前必须先确认直角；② 求斜边用加法，求直角边用减法；③ 计算时先写公式再代数，避免把 $c^2$ 与 $c$ 混淆。',
      },
    ],
    relatedQuestionIds: ['q-pyth-1', 'q-pyth-2'],
    updatedAt: '2026-12-12',
  },
  {
    id: 'lesson-parallel-lines',
    knowledgePointId: point('平行线的性质').id,
    title: '平行线的性质',
    subtitle: '由「线平行」得到「角相等」',
    grade: '七年级',
    bookTitle: '七年级下册',
    chapterTitle: point('平行线的性质').chapterTitle,
    objectives: [
      '掌握平行线的三条性质，并能区分性质与判定',
      '能在简单图形中由平行关系推导角度',
      '会通过添加辅助平行线解决「拐点」问题',
    ],
    blocks: [
      {
        type: 'concept',
        title: '概念梳理',
        items: [
          {
            title: '三条性质',
            body: '两直线平行，同位角相等；两直线平行，内错角相等；两直线平行，同旁内角互补。',
          },
          {
            title: '性质与判定的方向',
            body: '判定是「由角的关系推出线平行」，性质是「由线平行推出角的关系」，两者的条件和结论正好互换。',
          },
          {
            title: '常见辅助线',
            body: '遇到两条平行线之间的「拐点」，常过拐点作一条平行线，把大角拆成两个可计算的小角。',
          },
        ],
      },
      {
        type: 'figure',
        title: '拖动截线，观察各类角的关系',
        spec: {
          kind: 'parallel-lines',
          params: [{ key: 'tilt', label: '截线倾斜角（°）', min: 40, max: 140, step: 1, value: 65 }],
        },
      },
      {
        type: 'formula',
        title: '性质速记',
        items: [
          { tex: 'a\\parallel b\\Rightarrow \\angle 1=\\angle 2', caption: '两直线平行，同位角相等' },
          { tex: 'a\\parallel b\\Rightarrow \\angle 3=\\angle 4', caption: '两直线平行，内错角相等' },
          { tex: 'a\\parallel b\\Rightarrow \\angle 5+\\angle 6=180^\\circ', caption: '两直线平行，同旁内角互补' },
        ],
      },
      {
        type: 'example',
        title: '例题精讲',
        example: {
          id: 'ex-parallel-1',
          title: '拐点问题',
          question:
            '如图，$AB\\parallel CD$，点 $E$ 在两条平行线之间，$\\angle B=40^\\circ$，$\\angle D=30^\\circ$，求 $\\angle BED$ 的度数。',
          steps: [
            {
              title: '第 1 步：作辅助线',
              body: '过点 E 作 $EF\\parallel AB$，因为 $AB\\parallel CD$，所以 $EF\\parallel CD$。',
              tex: 'EF\\parallel AB\\parallel CD',
            },
            {
              title: '第 2 步：利用平行线性质拆角',
              body: '由 $EF\\parallel AB$ 得内错角相等：$\\angle BEF=\\angle B=40^\\circ$；由 $EF\\parallel CD$ 得 $\\angle DEF=\\angle D=30^\\circ$。',
              tex: '\\angle BEF=40^\\circ,\\ \\angle DEF=30^\\circ',
            },
            {
              title: '第 3 步：合并',
              body: '$\\angle BED=\\angle BEF+\\angle DEF=70^\\circ$。',
              tex: '\\angle BED=70^\\circ',
            },
          ],
          answer: '$\\angle BED=70^\\circ$。',
          tip: '「拐点作平行」是这类题的通用思路，作完后左右两个角分别对应两条平行线。',
        },
      },
      {
        type: 'note',
        title: '易错提醒',
        body: '① 性质与判定不能混着写，答题时要注明依据；② 同旁内角互补不是相等；③ 三条性质都要求「两直线平行」这个大前提。',
      },
    ],
    relatedQuestionIds: ['q-parallel-1', 'q-parallel-2'],
    updatedAt: '2026-12-09',
  },
  {
    id: 'lesson-similar-triangle',
    knowledgePointId: point('相似比与周长、面积').id,
    title: '相似三角形的性质',
    subtitle: '相似比如何「放大」到周长和面积',
    grade: '九年级',
    bookTitle: '九年级上册',
    chapterTitle: point('相似比与周长、面积').chapterTitle,
    objectives: [
      '掌握相似三角形对应线段之比等于相似比',
      '掌握周长比等于相似比、面积比等于相似比的平方',
      '会用面积比解决分割与拼图类问题',
    ],
    blocks: [
      {
        type: 'concept',
        title: '概念梳理',
        items: [
          {
            title: '相似比',
            body: '相似三角形对应边的比叫做相似比。若 $\\triangle ABC\\sim\\triangle DEF$，相似比为 $k$，则 $AB:DE=BC:EF=CA:FD=k$。',
          },
          {
            title: '对应线段',
            body: '对应高、对应中线、对应角平分线的比都等于相似比，注意是「对应」线段，不能随便拿两条线段相比。',
          },
          {
            title: '周长与面积',
            body: '周长比等于相似比 $k$；面积比等于相似比的平方 $k^2$。面积问题里最常见的错误就是把面积比当成 $k$。',
          },
        ],
      },
      {
        type: 'figure',
        title: '拖动相似比，观察周长与面积的变化',
        spec: {
          kind: 'similar',
          params: [{ key: 'k', label: '相似比 k', min: 0.5, max: 2, step: 0.1, value: 1.5 }],
        },
      },
      {
        type: 'formula',
        title: '核心公式',
        items: [
          { tex: '\\frac{C_1}{C_2}=k', caption: '周长比等于相似比' },
          { tex: '\\frac{S_1}{S_2}=k^2', caption: '面积比等于相似比的平方' },
          { tex: '\\frac{h_1}{h_2}=\\frac{m_1}{m_2}=k', caption: '对应高、中线、角平分线之比等于相似比' },
        ],
      },
      {
        type: 'example',
        title: '例题精讲',
        example: {
          id: 'ex-similar-1',
          title: '用面积比列方程',
          question:
            '两个相似三角形的相似比是 $2:3$，它们的面积之和是 $78\\ \\text{cm}^2$，求这两个三角形的面积。',
          steps: [
            {
              title: '第 1 步：写出面积比',
              body: '相似比为 $2:3$，所以面积比为 $2^2:3^2=4:9$。',
              tex: 'S_1:S_2=4:9',
            },
            {
              title: '第 2 步：设份数',
              body: '设两个三角形的面积分别为 $4x$、$9x$（$x>0$）。',
              tex: 'S_1=4x,\\ S_2=9x',
            },
            {
              title: '第 3 步：列方程求解',
              body: '由面积之和为 $78$ 得 $4x+9x=78$，解得 $x=6$。',
              tex: '13x=78\\Rightarrow x=6',
            },
            {
              title: '第 4 步：回到原问题',
              body: '两个三角形的面积分别是 $24\\ \\text{cm}^2$ 和 $54\\ \\text{cm}^2$。',
              tex: 'S_1=24,\\ S_2=54',
            },
          ],
          answer: '$24\\ \\text{cm}^2$ 和 $54\\ \\text{cm}^2$。',
          tip: '涉及相似三角形面积，第一步永远先把相似比平方，再设份数列方程。',
        },
      },
      {
        type: 'note',
        title: '易错提醒',
        body: '① 面积比是相似比的平方，不要漏平方；② 相似比有方向，写 $\\triangle ABC$ 与 $\\triangle DEF$ 的相似比时要对应字母顺序；③ 周长比与面积比不能混用。',
      },
    ],
    relatedQuestionIds: ['q-similar-1', 'q-similar-2'],
    updatedAt: '2026-12-08',
  },
  {
    id: 'lesson-perpendicular-chord',
    knowledgePointId: point('垂径定理及其推论').id,
    title: '垂径定理',
    subtitle: '半径、弦心距、半弦构成的直角三角形',
    grade: '九年级',
    bookTitle: '九年级下册',
    chapterTitle: point('垂径定理及其推论').chapterTitle,
    objectives: [
      '掌握垂径定理及其推论的条件与结论',
      '会用「半径—弦心距—半弦」直角三角形计算',
      '会在拱桥、圆形零件等实际情境中建模',
    ],
    blocks: [
      {
        type: 'concept',
        title: '概念梳理',
        items: [
          {
            title: '定理内容',
            body: '垂直于弦的直径平分这条弦，并且平分弦所对的两条弧。',
          },
          {
            title: '五个条件知二推三',
            body: '过圆心、垂直于弦、平分弦、平分优弧、平分劣弧，这五个条件中已知任意两个（「过圆心且平分弦」需弦非直径），就可以推出其余三个。',
          },
          {
            title: '计算模型',
            body: '连半径、作弦心距，得到直角三角形：$r^2=d^2+\\left(\\dfrac{a}{2}\\right)^2$，其中 $r$ 是半径，$d$ 是圆心到弦的距离，$a$ 是弦长。',
          },
        ],
      },
      {
        type: 'figure',
        title: '拖动半径与弦心距，观察弦长变化',
        spec: {
          kind: 'circle-chord',
          params: [
            { key: 'r', label: '半径 r', min: 2, max: 5, step: 0.2, value: 4 },
            { key: 'd', label: '弦心距 d', min: 0.5, max: 3.5, step: 0.2, value: 1.5 },
          ],
        },
      },
      {
        type: 'formula',
        title: '核心公式',
        items: [
          { tex: 'r^2=d^2+\\left(\\frac{a}{2}\\right)^2', caption: '半径、弦心距、半弦的勾股关系' },
          { tex: 'a=2\\sqrt{r^2-d^2}', caption: '由半径与弦心距求弦长' },
          { tex: 'AB\\perp CD,\\ CD\\text{ 过圆心}\\Rightarrow AE=EB', caption: '垂径定理的符号表述' },
        ],
      },
      {
        type: 'example',
        title: '例题精讲',
        example: {
          id: 'ex-chord-1',
          title: '拱桥问题',
          question:
            '一座圆弧形拱桥，桥拱的跨度 $AB=16\\ \\text{m}$，拱高（弧的中点到弦的距离）为 $4\\ \\text{m}$。求桥拱所在圆的半径。',
          steps: [
            {
              title: '第 1 步：建立模型',
              body: '设圆心为 O，作 $OC\\perp AB$ 于 D，交弧于 C，则 $AD=DB=8\\ \\text{m}$，$CD=4\\ \\text{m}$。',
              tex: 'AD=8,\\ CD=4',
            },
            {
              title: '第 2 步：设半径并表示弦心距',
              body: '设半径为 $r$，则 $OA=r$，$OD=OC-CD=r-4$。',
              tex: 'OD=r-4',
            },
            {
              title: '第 3 步：在 Rt△OAD 中用勾股定理',
              body: '$r^2=(r-4)^2+8^2$，展开得 $r^2=r^2-8r+16+64$，即 $8r=80$。',
              tex: 'r^2=(r-4)^2+64',
            },
            {
              title: '第 4 步：求解并检验',
              body: '解得 $r=10$，且 $10>4$ 符合题意，所以半径为 $10\\ \\text{m}$。',
              tex: 'r=10',
            },
          ],
          answer: '桥拱所在圆的半径为 $10\\ \\text{m}$。',
          tip: '圆中计算题的通用辅助线：连半径、作弦心距，把问题转化为直角三角形。',
        },
      },
      {
        type: 'note',
        title: '易错提醒',
        body: '① 弦心距是圆心到弦的垂线段长度，不是半径；② 由勾股关系列方程时注意 $(r-d)$ 的符号；③ 定理中「直径」换成「过圆心的直线」同样成立。',
      },
    ],
    relatedQuestionIds: ['q-chord-1', 'q-chord-2'],
    updatedAt: '2026-12-07',
  },
  {
    id: 'lesson-three-view',
    knowledgePointId: point('三视图的画法与还原').id,
    title: '三视图与立体几何直观',
    subtitle: '长对正、高平齐、宽相等',
    grade: '九年级',
    bookTitle: '九年级上册',
    chapterTitle: point('三视图的画法与还原').chapterTitle,
    objectives: [
      '能画出常见几何体的三视图',
      '掌握三视图之间的位置与尺寸关系',
      '能由三视图还原几何体并计算表面积',
    ],
    blocks: [
      {
        type: 'concept',
        title: '概念梳理',
        items: [
          {
            title: '三个方向',
            body: '从正面看得到主视图，从左面看得到左视图，从上面看得到俯视图。三个视图合起来才能确定一个几何体。',
          },
          {
            title: '三等关系',
            body: '主视图与俯视图「长对正」，主视图与左视图「高平齐」，左视图与俯视图「宽相等」。',
          },
          {
            title: '常见几何体的视图',
            body: '正方体三视图都是正方形；圆柱主视图、左视图是矩形，俯视图是圆；圆锥主视图、左视图是三角形，俯视图是带圆心的圆。',
          },
        ],
      },
      { type: 'manim', title: 'Manim 三维演示', clip: manimClips['clip-solid'] },
      {
        type: 'figure',
        title: '切换几何体，对照三视图',
        spec: { kind: 'three-view' },
      },
      {
        type: 'example',
        title: '例题精讲',
        example: {
          id: 'ex-view-1',
          title: '由三视图求表面积',
          question:
            '一个几何体的三视图为：主视图是长为 $6$、宽为 $4$ 的矩形，左视图是长为 $4$、宽为 $4$ 的矩形，俯视图是直径为 $4$ 的圆。求这个几何体的表面积。',
          steps: [
            {
              title: '第 1 步：由俯视图判断底面',
              body: '俯视图是圆，说明底面是圆，几何体是圆柱。',
              tex: '\\text{圆柱}',
            },
            {
              title: '第 2 步：读出尺寸',
              body: '俯视图圆的直径为 $4$，故半径 $r=2$；主视图的高为 $6$，故圆柱的高 $h=6$。',
              tex: 'r=2,\\ h=6',
            },
            {
              title: '第 3 步：套表面积公式',
              body: '圆柱表面积 $S=2\\pi r^2+2\\pi r h$。',
              tex: 'S=2\\pi r^2+2\\pi rh',
            },
            {
              title: '第 4 步：代入计算',
              body: '$S=2\\pi\\times 4+2\\pi\\times 2\\times 6=8\\pi+24\\pi=32\\pi$。',
              tex: 'S=32\\pi',
            },
          ],
          answer: '表面积为 $32\\pi$。',
          tip: '先由俯视图定形状，再由主视图、左视图读高和宽，最后套公式。',
        },
      },
      {
        type: 'note',
        title: '易错提醒',
        body: '① 三视图的位置固定：主视图在左上、左视图在右上、俯视图在左下；② 不要漏画虚线表示被遮挡的轮廓；③ 「长对正、高平齐、宽相等」是检查三视图是否画对的标准。',
      },
    ],
    relatedQuestionIds: ['q-view-1', 'q-view-2'],
    updatedAt: '2026-12-06',
  },
]
