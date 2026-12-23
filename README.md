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
| 图表 | 手写 SVG：交互函数图像、几何示意图，无图表库 |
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
    ManimPlayer.vue          Manim 视频与生成说明
    QuestionCard.vue         题目卡片
  views/                     9 个页面组件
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
| `caption` | `string` | 图下方说明 |
| `legend` | `{text,color}[]` | 图例 |

### 元素类型（均需唯一 `id`）

| type | 主要字段 | 用途 |
| --- | --- | --- |
| `axes` | `xRange` `yRange` `grid` `ticks` | 平面直角坐标系，自动取整刻度、网格与箭头 |
| `function` | `kind:'linear'\|'quadratic'`、`linear:{a,b}`、`quadratic:{form:'general'\|'vertex',a,b,c,h,k}`、`domain` | 一次 / 二次函数图象 |
| `point` | `at`、`label`、`labelOffset`、`hollow` | 点与字母标注 |
| `segment` | `from` `to` `dashed` `arrow` `label` `labelOffset` | 线段；`dashed:true` 即辅助线 |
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
图下方同时显示「正在高亮：第 N 步标题」。未开始讲解时不高亮、不淡化。

### 由 Agent 生成这份描述（后续接入方式）

渲染保持纯前端，Agent 只负责产出 `figure` JSON：

1. **输入**：题干、答案、分步讲解，以及知识点（决定用坐标系还是平面几何）。
2. **判定**：函数/象限/最值类 → `axes` + `function` + `region`；平面几何 → 直接用 `point/segment/angle/polygon/circle`；纯代数题可返回 `null`。
3. **生成**：要求模型按上表逐元素输出，坐标自定但需自洽，每个元素带 `id`，并按讲解步骤给出 `stepHighlights`。
4. **校验（前端或 BFF）**：`JSON.parse` → 逐元素校验 `type`/必填字段/id 唯一 → 坐标是否落在 `viewBox` 内 → 失败则丢弃 `figure`，页面自动退回「本题无需绘图」。
5. **落库**：作为 `question.figure` 与题目一起返回（字段与 `QuestionFigure` 一致），前端无需改动；也可在 BFF 缓存，避免每次调用模型。

建议在系统提示里固定 one-shot 示例（本文件的示例即可），并要求 `viewBox` 包住所有坐标、`stepHighlights` 长度与 `steps` 对齐。

## 已知限制

- OCR 结果为固定 mock：上传任意图片都返回同一份识别结果。
- Agent 检索轨迹、题源链接均为演示数据（链接为占位地址）。
- 「入库」「加入复习」「记住了」等操作只改前端状态，刷新后恢复初始数据。
- 精讲课程覆盖 7 个知识点，其余知识点只在目录中出现。
- 题图覆盖本地题库的 13 道题（1 道纯比例题不绘图），OCR 识别与 Agent 生成题暂未带 `figure`，讲题页显示「本题无需绘图」。
- 题图坐标是示意图，不保证与题干数值严格等比例（如平行线角度按示意绘制）。
- 交互函数图的表达式求值仅用于演示（见上「安全」）。

## 许可

Apache License 2.0，详见 [LICENSE](./LICENSE)。分发时请保留 LICENSE 与变更声明。
