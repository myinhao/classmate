<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { api } from '@/services/api'
import type { ManimClip } from '@/services/types'
import ManimPlayer from '@/components/ManimPlayer.vue'

const clips = ref<ManimClip[]>([])

onMounted(async () => {
  const map = await api.getManimClips()
  clips.value = Object.values(map)
})

const routes = [
  { path: '/', name: '首页', desc: '学习概览、演示动线与今日复习' },
  { path: '/course', name: '课程目录', desc: '七 / 八 / 九年级 → 章 → 小节 → 知识点，支持关键词搜索' },
  { path: '/lesson/:lessonId', name: '精讲课程', desc: '概念、公式、交互图像、几何演示、例题、Manim 片段' },
  { path: '/practice', name: '刷题中心', desc: '拍照识题、Agent 出题、专项练习与复习入口' },
  { path: '/practice/ocr', name: '拍照识题', desc: '上传 → OCR → 结构化 → 知识点匹配 → 入库' },
  { path: '/search', name: 'Agent 搜题', desc: '按知识点联网搜题 + 生成变式题' },
  { path: '/question/:id', name: '分步讲解', desc: '逐步展开的解题步骤、答案与复习入口' },
  { path: '/review', name: '复习', desc: '错题与间隔重复队列' },
  { path: '/about', name: 'demo 说明', desc: '当前页面' },
]

const stackRows = [
  ['框架', 'Vue 3.5（<script setup> + TypeScript）+ Vite 6'],
  ['路由', 'vue-router 4，hash 模式（静态部署无需服务端 fallback）'],
  ['公式渲染', 'KaTeX（课程与题目中的 $…$ 行内公式）'],
  ['图表', '手写 SVG：交互函数图像、几何示意图，无图表库依赖'],
  ['动画', 'Manim CE 渲染的 mp4 片段，存于 public/media/manim/'],
  ['数据', '全部 mock，集中在 src/mock/，通过 src/services/api.ts 统一访问'],
]

const mockFiles = [
  ['src/mock/textbook.ts', '教材目录：北师大版七至九年级六册、章节与知识点，含教材版本信息'],
  ['src/mock/lessons.ts', '7 个精讲课程：概念、公式、交互图配置、例题、Manim 片段'],
  ['src/mock/questions.ts', '本地题库与分步讲解'],
  ['src/mock/ocr.ts', '拍照识题任务与模拟识别结果、OCR 阶段定义'],
  ['src/mock/agent.ts', 'Agent 搜题轨迹、检索来源、生成变式题'],
  ['src/mock/review.ts', '学生信息、错题与复习队列'],
  ['public/mock/homework-paper.svg', '演示用「作业照片」（矢量图，非真实扫描件）'],
]

const backendSteps = [
  {
    title: '1. 切换数据源开关',
    body: '在 src/services/api.ts 顶部把 USE_MOCK 改为 false，并通过 VITE_API_BASE 指定后端地址（默认 /api）。',
    code: 'const USE_MOCK = false\n// .env.local\nVITE_API_BASE=https://api.example.com',
  },
  {
    title: '2. 对齐接口字段',
    body: '后端返回字段需与 src/services/types.ts 一致；页面只依赖这些类型，不改页面即可切换真实数据。',
    code: 'GET  /textbooks\nGET  /knowledge-points?keyword=\nGET  /lessons/:id\nGET  /questions?pointId=\nPOST /ocr/tasks   → 轮询 GET /ocr/tasks/:id\nPOST /agent/search\nGET  /review/items\nPOST /review/items/:id/result',
  },
  {
    title: '3. 替换 OCR 与 Agent 的模拟过程',
    body: 'runOcrTask 现在用定时器推进阶段；真实实现改为「上传 → 拿到 taskId → 轮询状态」。runAgentSearch 改为直接请求并在前端回放 trace。',
    code: '// 真实实现示意\nconst task = await request("/ocr/tasks", { method: "POST", body: formData })\n// 轮询直到 status === "done"',
  },
  {
    title: '4. 视频与静态资源',
    body: 'Manim 片段目前放在 public/media/manim/；接入后可改为 CDN 地址，只需更新 mock/lessons.ts 中的 video、poster 字段或由后端下发。',
    code: 'video: "https://cdn.example.com/manim/linear-function.mp4"',
  },
  {
    title: '5. 安全注意',
    body: '交互函数图使用 new Function 执行表达式，生产环境应改为安全的表达式解析器或由后端直接返回采样点。',
    code: '// src/components/FunctionPlot.vue\nconst fn = new Function("x", ...keys, `return (${spec.evalExpr})`)',
  },
]
</script>

<template>
  <main class="page page--narrow stack">
    <header class="stack" style="gap: 10px">
      <p class="eyebrow">交付说明</p>
      <h1 class="page-title">这个前端 demo 是怎么搭的</h1>
      <p class="page-subtitle">
        仅前端、全部模拟数据，用于先对齐界面与流程；确认后再接后端、OCR 与题库服务。
        技术选型以「能快速演示、方便迁移」为原则，未引入图表库、UI 框架等重依赖。
      </p>
      <div class="row">
        <span class="tag tag--accent">Vue 3 + Vite + TS</span>
        <span class="tag tag--gray">Apache-2.0</span>
        <span class="tag tag--outline">北师大版 · 深圳</span>
      </div>
    </header>

    <section class="card stack">
      <h2 class="section-title">技术栈</h2>
      <div class="table">
        <div v-for="row in stackRows" :key="row[0]" class="table__row">
          <span class="table__key">{{ row[0] }}</span>
          <span class="table__value">{{ row[1] }}</span>
        </div>
      </div>
    </section>

    <section class="card stack">
      <h2 class="section-title">页面与路由</h2>
      <div class="table">
        <div v-for="row in routes" :key="row.path" class="table__row table__row--route">
          <code class="mono route__path">{{ row.path }}</code>
          <span class="route__name">{{ row.name }}</span>
          <span class="table__value muted">{{ row.desc }}</span>
        </div>
      </div>
    </section>

    <section class="card stack">
      <h2 class="section-title">mock 数据在哪里</h2>
      <div class="table">
        <div v-for="row in mockFiles" :key="row[0]" class="table__row table__row--two">
          <code class="mono route__path">{{ row[0] }}</code>
          <span class="table__value">{{ row[1] }}</span>
        </div>
      </div>
      <p class="tiny muted">
        约定：页面不直接 import mock 文件，只调用 <code class="mono">src/services/api.ts</code>；
        mock 与真实后端的差异全部收敛在该文件。
      </p>
    </section>

    <section class="card stack">
      <h2 class="section-title">后续接后端要替换的部分</h2>
      <div class="steps">
        <div v-for="step in backendSteps" :key="step.title" class="step">
          <p class="step__title">{{ step.title }}</p>
          <p class="small muted">{{ step.body }}</p>
          <pre class="step__code">{{ step.code }}</pre>
        </div>
      </div>
    </section>

    <section class="card stack">
      <h2 class="section-title">Manim 数学可视化</h2>
      <p class="small muted">
        函数图像与立体几何片段由 Manim CE 渲染，源码在 <code class="mono">manim/scenes/</code>，
        一键渲染脚本 <code class="mono">manim/render.sh</code>，产物输出到
        <code class="mono">public/media/manim/</code>。
      </p>
      <pre class="step__code"># 安装 manim 后（需 cairo / pango 与 ffmpeg）
manim -qm manim/scenes/linear_function.py LinearFunctionScene
# 或者一次渲染全部并生成封面
bash manim/render.sh</pre>
      <div class="stack" style="gap: 18px">
        <ManimPlayer v-for="clip in clips" :key="clip.id" :clip="clip" />
      </div>
    </section>

    <section class="card stack">
      <h2 class="section-title">已知限制</h2>
      <ul class="limits">
        <li>OCR 结果为固定 mock，上传任意图片都返回同一份识别结果；没有接入真实识别服务。</li>
        <li>Agent 检索轨迹与题源为演示数据；来源链接指向平台首页，不会真正联网抓取试卷。</li>
        <li>所有「入库」「加入复习」「记住了」等操作只改前端状态，刷新后恢复初始 mock。</li>
        <li>课程精讲覆盖 7 个知识点，其余知识点只在目录中出现，尚未制作课程页。</li>
        <li>交互函数图用 <code class="mono">new Function</code> 求值，仅用于演示。</li>
      </ul>
    </section>

    <section class="card card--soft stack">
      <h2 class="section-title">本地运行</h2>
      <pre class="step__code">npm install
npm run dev              # 开发模式 http://localhost:5173/
npm run build            # 构建到 dist/
npm run serve            # 预览构建产物 http://localhost:4173/

# Manim 片段（可选，仓库已包含渲染结果）
bash manim/render.sh</pre>
      <p class="tiny muted">仓库遵循 Apache-2.0，分发时请保留 LICENSE 与变更声明。</p>
    </section>
  </main>
</template>

<style scoped>
.table {
  display: flex;
  flex-direction: column;
}

.table__row {
  display: grid;
  grid-template-columns: 170px minmax(0, 1fr);
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px dashed var(--line);
  font-size: 13.5px;
  align-items: baseline;
}

.table__row:last-child {
  border-bottom: none;
}

.table__row--route {
  grid-template-columns: 210px 120px minmax(0, 1fr);
}

.table__row--two {
  grid-template-columns: 240px minmax(0, 1fr);
}

.table__key {
  font-weight: 700;
  color: var(--ink-2);
}

.route__path {
  color: var(--brand-deep);
}

.route__name {
  font-weight: 600;
  font-size: 13px;
}

.table__value {
  color: var(--ink-2);
}

.steps {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.step {
  border-left: 3px solid var(--brand-soft);
  padding-left: 14px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.step__title {
  font-size: 14px;
  font-weight: 700;
}

.step__code {
  background: #101828;
  color: #d7e0ff;
  border-radius: 10px;
  padding: 12px 14px;
  font-size: 12px;
  line-height: 1.65;
  overflow-x: auto;
  margin: 0;
  font-family: var(--mono);
}

.limits {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  font-size: 13.5px;
  color: var(--ink-2);
}

@media (max-width: 720px) {
  .table__row,
  .table__row--route,
  .table__row--two {
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
  }
}
</style>
