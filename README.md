# classmate

初中数学学习助手 · 前端演示版本（全 mock 数据，未接后端与真实 OCR）

当前仓库包含一个可运行、可点击走通的中文前端 demo，用于先对齐界面与流程，
确认后再开发后端。页面里所有数据均为模拟数据，接口形状已按后续后端需要预留。

## 快速开始

```bash
npm install
npm run dev      # 开发模式：http://localhost:5173/
npm run build    # 构建到 dist/
npm run serve    # 预览构建产物：http://localhost:4173/
```

> 仓库已包含 4 段 Manim 渲染好的视频（`public/media/manim/`），无需安装 Manim 即可演示；
> 需要重新生成时见下文「Manim 数学可视化」。

## 技术栈

| 能力 | 选型 |
| --- | --- |
| 框架 | Vue 3.5（`<script setup>` + TypeScript）+ Vite 6 |
| 路由 | vue-router 4，hash 模式（静态部署无需服务端 fallback） |
| 公式 | KaTeX（课程与题目中的 `$…$` 行内公式） |
| 图表 | 手写 SVG：交互函数图像、几何示意图、题目题图，无图表库 |
| 三维 | Three.js（仅「AI 解题工作台」的立体几何模型，按需加载） |
| 动画 | Manim CE 渲染的 mp4，配合封面图嵌入页面 |
| 数据 | 全部 mock，集中在 `src/mock/`，经 `src/services/api.ts` 统一访问 |

选型目标是「能快速演示、方便迁移」，未引入 UI 组件库、状态管理或图表库等重依赖。

## 页面与路由

| 路由 | 页面 | 说明 |
| --- | --- | --- |
| `/` | 首页 | 学习概览、演示动线、今日复习、教材版本说明 |
| `/course` | 课程目录 | 七 / 八 / 九年级 → 上册 / 下册 → 章 → 小节 → 知识点，支持关键词搜索 |
| `/lesson/:lessonId` | 精讲课程 | 概念、公式、交互函数图像、几何演示、Manim 片段、例题精讲 |
| `/practice` | 刷题中心 | 拍照识题入口、Agent 出题入口、最近识别任务、专项练习 |
| `/practice/ocr` | 拍照识题 | 上传 → OCR → 题目结构化 → 知识点匹配 → 入库 → 复习入口 |
| `/search` | Agent 搜题 | 选知识点 → 检索轨迹回放 → 搜到的题 + 生成的变式题 |
| `/question/:id` | 分步讲解 | 逐步展开解题步骤，最后显示答案与复习入口 |
| `/workbench` | 分步动态演示 | 左侧题目原文 + 分步生长的图形 + 上一步/播放/下一步，右侧「步骤号 + 公式」链 |
| `/review` | 复习 | 错题与间隔重复队列（1 天 → 3 天 → 7 天） |
| `/about` | demo 说明 | 技术栈、路由、mock 位置、接后端替换点、Manim 说明 |

演示小技巧：`/#/practice/ocr?auto=1` 会自动跑完整个识别流程，适合直接演示。

## 教材版本

深圳初中数学使用北师大版（北京师范大学出版社）教材。课程目录按北师大版六册章节整理
（6 册、约 40 章、218 个知识点），界面顶部与课程页均标注了版本，方便后续替换。

目录数据位于 `src/mock/textbook.ts`，切换教材版本只改这一处，页面结构不变。

## 目录结构

```
src/
  main.ts / App.vue          入口与整体布局（顶部导航 + 页脚）
  router/index.ts            路由表
  styles/main.css            设计系统（颜色、卡片、按钮、标签）
  mock/                      全部模拟数据
    textbook.ts              教材目录与知识点（北师大版六册）
    lessons.ts               7 个精讲课程与 Manim 片段清单
    questions.ts             本地题库与分步讲解
    question-figures.ts      每道题的题图描述（QuestionFigure）
    workbench.ts             分步演示题的题干、解题模型与分步生长脚本
    ocr.ts                   拍照识题任务、模拟识别结果与阶段定义
    agent.ts                 Agent 检索轨迹、来源与生成变式题
    review.ts                学生信息、错题与复习队列
  services/
    types.ts                 前后端约定的数据结构
    api.ts                   唯一的数据访问层（mock 开关与接口路径）
  composables/useCatalog.ts  知识点名称缓存
  components/
    MathText.vue             KaTeX 行内公式渲染
    FunctionPlot.vue         交互函数图像（参数滑块 + 坐标追踪）
    GeometryFigure.vue       几何示意图（勾股 / 相似 / 垂径 / 平行线 / 三视图）
    QuestionFigure.vue       题目题图渲染器（读取 figure 字段，纯前端 SVG）
    SolidFigure.vue          三维解题模型渲染器（Three.js，读取 SolidModel 描述）
    ManimPlayer.vue          Manim 视频与生成说明
    QuestionCard.vue         题目卡片
  views/                     10 个页面组件（含 WorkbenchView）
public/
  mock/homework-paper.svg    演示用「作业照片」（矢量图）
  media/manim/*.mp4|jpg      Manim 渲染产物与封面
manim/
  scenes/*.py                Manim 场景源码
  render.sh                  一键渲染并复制到 public/media/manim/
```

## mock 数据在哪

所有 mock 集中在 `src/mock/`，页面不直接 import，只调用 `src/services/api.ts`：

- 教材目录：`src/mock/textbook.ts`
- 精讲课程：`src/mock/lessons.ts`
- 题库与讲解：`src/mock/questions.ts`
- 拍照识题：`src/mock/ocr.ts`
- Agent 搜题：`src/mock/agent.ts`
- 错题复习：`src/mock/review.ts`
- 解题工作台：`src/mock/workbench.ts`
- 作业照片：`public/mock/homework-paper.svg`

## 接入后端时需要替换的部分

1. **数据源开关**：`src/services/api.ts` 顶部 `USE_MOCK` 改为 `false`，并配置 `VITE_API_BASE`（默认 `/api`）。
2. **接口字段**：后端返回字段需与 `src/services/types.ts` 一致，页面无需改动。当前约定的接口：

```
GET  /textbooks
GET  /knowledge-points?keyword=
GET  /knowledge-points/:id
GET  /lessons / GET /lessons/:id
GET  /questions?pointId=  / GET /questions/:id
POST /ocr/tasks        → 轮询 GET /ocr/tasks/:id
GET  /ocr/tasks/latest
POST /agent/search
GET  /review/items     / POST /review/items/:id/result
GET  /me
GET  /media/manim
```

3. **OCR 流程**：`api.runOcrTask` 现在用定时器推进阶段，真实实现改为「上传拿 taskId → 轮询状态 → 拉取结构化题目」。
4. **Agent 搜题**：`api.runAgentSearch` 现在回放 mock 轨迹，真实实现直接请求后端并同样回放 `trace`。
5. **视频资源**：`mock/lessons.ts` 中的 `video` / `poster` 可替换为 CDN 地址或由后端下发。
6. **安全**：交互函数图目前用 `new Function` 求值，生产环境应改为安全表达式解析器或由后端返回采样点。

## Manim 数学可视化

`manim/scenes/` 下 4 个场景分别对应：一次函数图像、二次函数图像、勾股定理面积拼图、立体几何与三视图。

```bash
# 需要 Python 环境安装 manim（依赖 cairo、pango、ffmpeg）
manim -qm manim/scenes/linear_function.py LinearFunctionScene
# 或一次渲染全部并生成封面
bash manim/render.sh
```

渲染结果会自动复制到 `public/media/manim/`，页面通过 `ManimPlayer` 组件引用；
修改 Python 场景后重新执行脚本，前端无需改代码。页面上每段视频下方也有「如何生成 / 替换」说明。

## 题目题图（图形描述格式）

讲题页 `/#/question/:id` 的「题图」区块完全由题目的 `figure` 字段驱动：

- 数据结构：`src/services/types.ts` 中的 `QuestionFigure`（接口返回同名字段即可复用）
- 渲染器：`src/components/QuestionFigure.vue`（手写 SVG，无第三方绘图库）
- mock 数据：`src/mock/question-figures.ts`，由 `questions.ts` 逐题挂到 `figure` 上
- 无 `figure` 的题显示「本题无需绘图」占位（示例：`q-similar-2`）

### 顶层字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `viewBox` | `{xMin,yMin,xMax,yMax}` | 取景范围（数学坐标），缺省 `[-5,5]×[-4,6]` |
| `aspect` | `'equal' \| 'stretch'` | `equal`（默认）横纵等比例，保证圆、直角不变形；函数图象用 `stretch` 横向铺满 |
| `elements` | `FigureElement[]` | 图形元素列表，顺序不影响层级（渲染器按类型分层绘制） |
| `stepHighlights` | `string[][]` | 与 `steps` 下标对齐，列出该步要高亮的元素 id |
| `build` | `FigureBuildStep[]` | 分步生长脚本（可选）。提供后按步揭示/高亮元素，见下文「分步生长」 |
| `caption` | `string` | 图下方说明 |
| `legend` | `{text,color}[]` | 图例 |

### 元素类型（均需唯一 `id`）

| type | 主要字段 | 用途 |
| --- | --- | --- |
| `axes` | `xRange` `yRange` `grid` `ticks` | 平面直角坐标系，自动取整刻度、网格与箭头 |
| `function` | `kind:'linear'\|'quadratic'`、`linear:{a,b}`、`quadratic:{form:'general'\|'vertex',a,b,c,h,k}`、`domain` | 一次 / 二次函数图象 |
| `point` | `at`、`label`、`labelOffset`、`hollow` | 点与字母标注 |
| `midpoint` | `from` `to` `label` `labelOffset` | 中点：取两点中点画点，并在两半各画等分刻线（表示 BD = DC） |
| `segment` | `from` `to` `dashed` `arrow` `width` `label` `labelOffset` | 线段；`dashed:true` 即辅助线，`width` 可加粗做高亮覆盖线 |
| `angle` | `vertex` `from` `to` `radius` `right` `label` | 角的弧线标记，`right:true` 画直角符号 |
| `polygon` | `points[]` `fill` `label` | 三角形、多边形、格子 |
| `circle` | `center` `r` `fill` | 圆 |
| `label` | `at` `text` `anchor` `size` `bold` `color` | 文字标注 |
| `region` | `quadrant:1~4` 或 `points[]` `fill` `label` `labelAt` | 区域高亮（象限 / 任意多边形） |

示例（`q-linear-1` 的精简版）：

```json
{
  "viewBox": { "xMin": -5, "yMin": -4, "xMax": 5, "yMax": 6 },
  "aspect": "stretch",
  "elements": [
    { "id": "axes", "type": "axes", "xRange": [-5, 5], "yRange": [-4, 6], "grid": true },
    { "id": "r1", "type": "region", "quadrant": 1, "label": "第一象限", "labelAt": [3, 5] },
    { "id": "r4", "type": "region", "quadrant": 4, "label": "第四象限", "labelAt": [3, -3.4] },
    { "id": "f", "type": "function", "kind": "linear", "linear": { "a": -1, "b": 3 }, "label": "y=(m-2)x+3" },
    { "id": "p-b", "type": "point", "at": [0, 3], "label": "(0, 3)", "labelOffset": [0.25, 0.25] }
  ],
  "stepHighlights": [["f", "p-b"], ["p-b"], ["r1", "r4", "f"]]
}
```

### 分步联动

`QuestionView.vue` 把 `visibleSteps - 1` 作为 `activeStep` 传给渲染器：命中的 id 高亮，其余元素降到 22% 透明度；
图下方同时显示当前步。

### 分步生长（`build`，几何证明演示）

`stepHighlights` 只能「高亮已有元素」，几何证明还需要「图形一步步长出来」。给 `figure` 加 `build` 后，
渲染器进入分步生长模式（实现见 `QuestionFigure.vue`）：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `build[i].reveal` | `string[]` | 第 i 步新生长出来的元素 id，数组顺序即出现顺序（逐个错峰约 130ms） |
| `build[i].highlight` | `string[]` | 第 i 步脉冲高亮的元素 id；存在 `build` 时覆盖 `stepHighlights` |
| `build[i].tex` | `string` | 第 i 步唯一一条公式/结论（KaTeX 源码，不带 `$`），解题区只显示它 |
| `build[i].label` | `string` | 步骤短标签（2~8 字），作为公式行的悬浮提示 |

规则与动画：

- 未在任何 `reveal` 里出现的元素视为题目原图，从第 1 步起就显示；出现在 `reveal` 里的元素在所属步骤之前**不渲染**，切到该步才生长。
- 线段生长：为每条线段生成一个 `<mask>`，遮罩内白色描边用 `stroke-dashoffset` 从「整段长度 → 0」推进，
  于是实线与虚线都能从起点「画」到终点，且虚线自身的 dash 样式不变。
- 点 / 中点：半径由 0.4 倍放大到 1 倍并淡入；角、标注、区域、多边形、函数曲线按透明度淡入。
- 高亮：命中 `highlight` 的元素加 `.is-active` 做橙色描边脉冲；其余元素退到 50% 透明度（`stepHighlights` 模式下仍为 22%）。
- 尊重系统「减少动态效果」：`prefers-reduced-motion: reduce` 时直接显示最终形态；也可用 `:animate="false"` 关闭动画。

示例（`wb-iso-bisect` 的骨架，辅助线在第 3 步出现）：

```json
{
  "viewBox": { "xMin": -1.8, "yMin": -0.9, "xMax": 7.8, "yMax": 4.7 },
  "aspect": "equal",
  "elements": [
    { "id": "s-ab", "type": "segment", "from": [0, 0], "to": [3, 4], "label": "5" },
    { "id": "s-bc", "type": "segment", "from": [0, 0], "to": [6, 0], "label": "6" },
    { "id": "m-d", "type": "midpoint", "from": [0, 0], "to": [6, 0], "label": "D" },
    { "id": "s-ad", "type": "segment", "from": [3, 4], "to": [3, 0], "dashed": true, "color": "#ff8a3d" },
    { "id": "a-right", "type": "angle", "vertex": [3, 0], "from": [3, 4], "to": [6, 0], "right": true }
  ],
  "build": [
    { "label": "原图", "reveal": [], "highlight": ["s-ab", "s-bc"], "tex": "AB=AC=5,\\ BC=6" },
    { "label": "作中线", "reveal": ["m-d", "s-ad"], "highlight": ["m-d", "s-ad"], "tex": "BD=DC=\\dfrac{1}{2}BC=3" },
    { "label": "出现直角", "reveal": ["a-right"], "highlight": ["a-right", "s-ad"], "tex": "\\angle ADB=90^\\circ" }
  ]
}
```

`build` 长度应与 `steps` 一致；`build[i].tex` 与 `steps[i].tex` 是同一结论的两处落点（图形区与步骤列表），
真实环境可由同一份题解下发，避免手写两遍。

### 由 Agent 生成这份描述（后续接入方式）

渲染保持纯前端，Agent 只负责产出 `figure` JSON：

1. **输入**：题干、答案、分步讲解，以及知识点（决定用坐标系还是平面几何）。
2. **判定**：函数/象限/最值类 → `axes` + `function` + `region`；平面几何 → 直接用 `point/segment/angle/polygon/circle`；纯代数题可返回 `null`。
3. **生成**：要求模型按上表逐元素输出，坐标自定但需自洽，每个元素带 `id`，并按讲解步骤给出 `stepHighlights`。
4. **校验（前端或 BFF）**：`JSON.parse` → 逐元素校验 `type`/必填字段/id 唯一 → 坐标是否落在 `viewBox` 内 → 失败则丢弃 `figure`，页面自动退回「本题无需绘图」。
5. **落库**：作为 `question.figure` 与题目一起返回（字段与 `QuestionFigure` 一致），前端无需改动；也可在 BFF 缓存，避免每次调用模型。

建议在系统提示里固定 one-shot 示例（本文件的示例即可），并要求 `viewBox` 包住所有坐标、`stepHighlights` 长度与 `steps` 对齐。

## 分步动态演示工作台（`/#/workbench`）

入口：顶部导航的「AI 解题工作台」、首页主按钮，或直接访问 `/#/workbench`。

版面按练习册组织，只有两块内容，没有页面标题、标签、对话气泡或控制台式面板：

- **左**：题目原文（课本式排版，18px / 行高 2）→ 居中的图形（无卡片边框）→ 图注「第 3 步 / 共 6 步」→ `上一步 / 播放 / 下一步`。
- **右**：解题公式链，每行只有「步骤号 + 公式」；已走过的步骤为深灰，当前步放大加粗并用唯一强调色标号，
  未走到的步骤为浅灰。点任一行即可跳到该步（鼠标悬停显示步骤名）。

全页只用一种强调色（品牌蓝 `#3f5bff`），其余为中性灰；正文不小于 14px；界面上不出现 `mock`/`demo`/`推理` 等工程词。
演示题固定为「等腰三角形三线合一」，`WorkbenchView` 的 `current` 指向 `src/mock/workbench.ts` 的第一道题，
数据仍是 `WorkbenchQuestion`（`stem + steps + model`），换成 3D 题时自动走 `SolidFigure`。

### 这道题的 6 步

| 步 | 图形变化（`build.reveal`） | 公式（`build.tex`） |
| --- | --- | --- |
| 1 | 题目原图 $\triangle ABC$ | $AB=AC=5,\ BC=6$ |
| 2 | 两个底角弧线生长 | $\because AB=AC\ \therefore\angle B=\angle C$ |
| 3 | 中点点 D（含等分刻线）+ 虚线辅助线 AD 生长 | $BD=DC=\dfrac{1}{2}BC=3$ |
| 4 | 底边 BD、DC 两段覆盖线逐段生长 | $\triangle ABD\cong\triangle ACD$ |
| 5 | 直角符号出现 | $\angle ADB=\angle ADC=90^\circ$ |
| 6 | 顶角被平分的两条等半径弧线 | $\therefore AD\perp BC$ |

`播放` 每步停留 2.8s，播到末步自动停；在末步再点播放会从第 1 步重播。图形的高亮脉冲色由 CSS 变量
`--qf-accent` 控制，工作台把它改成品牌蓝，其他页面保持默认橙色。

### 考生自己作图

图形右上角的「作图」开关（铅笔图标 + 2 字）打开后，工具条出现：`线段 / 中点 / 标点 / 高亮 ｜ 撤销 / 清空`。

- **线段**：依次点两个点；第一点落下后有虚线预览，再点第二点成线。
- **中点**：点一条边，在该边中点处落点并画等分刻线。
- **标点**：点图上任意位置。
- **高亮**：点一条线，加一条灰色宽带（不占用自动演示的蓝色高亮）。
- **撤销**：先撤掉画线中途的第一个点，再依次撤最后一条；**清空**：全删。
- 落点自动吸附到附近的顶点、中点、已画的点、线段（吸附半径按屏幕像素算：点 16px、线 9px），
  鼠标悬停时会显示可落点圈，取中点 / 高亮时优先命中线段，避免被已有顶点抢走。
- 以上内容存在 `WorkbenchView` 的 `sketch` 里：灰色细虚线 / 灰点，不写回题目、不参与分步播放，
  切步骤、自动播放都不会清掉；关掉「作图」只是停止接收操作，已画内容仍保留。
- 数据格式：`services/types.ts` 的 `SketchItem`（`kind: 'line' | 'point' | 'highlight'`）与
  `FigureHit`（`at` / `snapped` / `from` / `to`）。渲染与命中测试都在 `QuestionFigure` 内，
  页面只负责「工具语义 + 列表增删」，换成真实答题卡时把 `sketch` 提交给后端即可。

### 三维模型描述格式

定义在 `src/services/types.ts` 的 `SolidModel`，由 `SolidFigure.vue` 解析渲染；
坐标系为右手系、**y 轴向上**，单位自定（同一份描述内一致即可），每个元素必须带唯一 `id`。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `vertices` | `{id, at:[x,y,z], label?, labelOffset?, color?, size?}[]` | 顶点；`label` 为字母标注（如 `A₁`），`labelOffset` 为世界坐标偏移，缺省沿远离模型中心方向外移 |
| `edges` | `{id, from, to, dashed?, color?, label?, labelAt?}[]` | 棱 / 线段 / 辅助线，`from`~`to` 填顶点 id；`dashed:true` 画虚线（被遮挡的棱、辅助线）；`labelAt` 为 0~1 的线上位置 |
| `faces` | `{id, vertices:[...ids], color?, opacity?, label?, labelOffset?, dashed?}[]` | 面 / 截面，顶点按顺序围成多边形（内部自动三角化）；`opacity` 缺省 0.16 |
| `camera` | `{position:[x,y,z], target?, fov?}` | 相机预设，缺省自动取 42°~45° 斜视角 |
| `axes` / `grid` | `boolean` | 是否显示坐标轴 / y=0 平面网格 |
| `stepHighlights` | `string[][]` | 与 `steps` 下标对齐，列出该步要高亮的元素 id（顶点、棱、面均可） |
| `caption` / `legend` | `string` / `{text,color}[]` | 图注与图例 |

最小示例（一个立方体 + 截面）：

```json
{
  "camera": { "position": [4.2, 3.5, 5.0], "target": [1, 1, 1], "fov": 42 },
  "vertices": [
    { "id": "A", "at": [0, 0, 0], "label": "A" },
    { "id": "B", "at": [2, 0, 0], "label": "B" },
    { "id": "D", "at": [0, 0, 2], "label": "D" },
    { "id": "A1", "at": [0, 2, 0], "label": "A₁" }
  ],
  "edges": [
    { "id": "e-ab", "from": "A", "to": "B", "dashed": true },
    { "id": "e-a1b", "from": "A1", "to": "B", "color": "#ff8a3d" }
  ],
  "faces": [{ "id": "f-section", "vertices": ["A1", "B", "D"], "color": "#ff8a3d", "opacity": 0.3 }],
  "stepHighlights": [["A1", "B", "D", "e-a1b", "f-section"]]
}
```

### 由 Agent 生成（后续接入方式）

工作台消费的是一份 `WorkbenchQuestion`：`stem + steps + model`。渲染保持纯前端，Agent 只产出数据：

1. **识别题型**：函数 → `model.kind='2d'` + 坐标系/抛物线元素；平面几何 → `kind='2d'` 的 `QuestionFigure`；立体几何 → `kind='3d'` 的 `SolidModel`。
2. **出题解**：与已有 `steps` 结构一致（`title` / `body` / `tex`），每一步尽量对应一个可高亮的模型元素；
   几何证明类再给 `figure.build`，让每一步只长出一两个新元素。
3. **建模型（3D）**：
   - 先定坐标系与棱长（例如把顶点放在整数格点上，y 轴朝上）；
   - 输出 `vertices`（带字母）、`edges`（被遮挡的棱 `dashed:true`，辅助线同样用虚线并换颜色）；
   - 截面/面用 `faces` 描述，讲解到该步时通过 `stepHighlights` 高亮；
   - 相机 `camera.position` 保证模型居中、不穿模，缺省也可省略。
4. **校验**：`JSON.parse` → 校验每个元素的 `id` 唯一、`edges`/`faces` 引用的顶点存在 → 否则丢弃模型并退回 2D 题图或占位。
5. **落库**：作为题目字段与题解一起下发，前端 `WorkbenchView` / `SolidFigure` 无需改动；也可在 BFF 缓存模型 JSON。

与题图一致，建议在系统提示里固定 one-shot 示例，并约束「顶点 id ≤ 8 个字符、坐标在 ±10 以内、
`stepHighlights` 长度与 `steps` 对齐」。

## 已知限制

- OCR 结果为固定 mock：上传任意图片都返回同一份识别结果。
- Agent 检索轨迹、题源链接均为演示数据（链接为占位地址）。
- 「入库」「加入复习」「记住了」等操作只改前端状态，刷新后恢复初始数据。
- 精讲课程覆盖 7 个知识点，其余知识点只在目录中出现。
- 题图覆盖本地题库的 13 道题（1 道纯比例题不绘图），OCR 识别与 Agent 生成题暂未带 `figure`，讲题页显示「本题无需绘图」。
- 题图坐标是示意图，不保证与题干数值严格等比例（如平行线角度按示意绘制）。
- 分步演示工作台固定展示 mock 里的第一道题；题目卡片、自由输入题干与关键词匹配入口已移除，
  换题目前只能改 `workbenchQuestions[0]` 或后续接真实后端下发。
- 考生作图只在前端暂存（刷新即丢），不写回题目、不参与判分；「高亮」只能整条线段，不能只选半条边；
  作图依赖点击，不支持拖拽画线或移动已画内容。
- 分步生长只覆盖线段生长与点/中点/角/标注的淡入放大：`polygon`、`circle`、函数曲线、`region` 目前按整块淡入，
  没有逐点描绘或圆周生长的动画；元素也不能在步骤之间被「擦除」。
- 生长动画依赖 `QuestionFigure` 的 `activeStep` 变化触发：直接刷新到某一步会从该步开始生长，不回放之前各步。
- `build` 与 `steps` 需要人工保持等长，demo 里没有校验，也不支持从题干自动推导生长脚本。
- 立体几何模型由手写 JSON 描述，不含自动几何求解；`SolidFigure` 支持顶点/棱/面/相机预设与分步高亮，
  暂不支持曲面、光影材质与剖切面动画。
- 三维模型只用于工作台；其他页面的题图仍是 SVG，未替换。
- 交互函数图的表达式求值仅用于演示（见上「安全」）。

## 许可

Apache License 2.0，详见 [LICENSE](./LICENSE)。分发时请保留 LICENSE 与变更声明。
