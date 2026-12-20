# 按钮收敛改造说明（106 → 48，两轮）

基线：共享盘 `demo-source.zip`（42 文件 / 9 路由），未改动共享盘原文件。
工作副本：`classmate-demo/`。自查报告：`button-reduction-report.html`。

## 一、结论

| 指标 | 原始 | 第一轮 | 第二轮（当前） |
| --- | --- | --- | --- |
| 页面内可点控件（审计口径：整行/整卡可点不计） | 106 | 60 | 48 |
| 拍照识题完成态 | 22 | 9 | 6 |
| 全局导航 | 7 | 4 | 4 |
| 含导航 | 113 | 64 | 52 |
| 含导航 + 5 个安全键 | 113 | 69 | 57 |

严格 DOM 口径（把整行/整卡可点也算进去）：页面内 66、含导航 70、含安全键 75。两口径差额 18 全部是整行/整卡入口，明细见报告 §01。

## 二、新增文件

| 文件 | 作用 |
| --- | --- |
| `src/core/ui.ts` | 全局界面状态：`paletteOpen` / `orbPhase` / `micOn` / `speakOn` / 反馈条；`notify`、`openPalette`、`toggleMic`、`toggleSpeak`、`stopAllMedia` |
| `src/core/command/types.ts` | `CommandDef`：`id` / `title` / `utterances` / `when` / `confirm` / `run`（可返回撤销函数） |
| `src/core/command/registry.ts` | `register` / `unregister` / `allCommands` / `dispatch` / `undoLast` / `clearUndo`；含 600ms 去重与撤销栈 |
| `src/core/command/usePageCommands.ts` | 页面命令：`onMounted` 注册、`onUnmounted` 注销，不引入状态库 |
| `src/core/command/global.ts` | 常驻命令：6 条导航 + 2 条系统 + 4 条安全 |
| `src/core/reviewQueue.ts` | 本地复习队列，「入库 / 加入复习」真的写入状态（修 D3） |
| `src/components/HomeOrb.vue` | iPhone 式主入口：短按归位、长按说话、上滑面板、说话中再按打断 |
| `src/components/CommandPalette.vue` | 命令面板：读同一注册表，可搜索命令与语音别名 |
| `src/components/SafetyDock.vue` | 安全键：停止 / 麦克风（含录音指示）/ 撤销 / 静音 |
| `src/components/VoiceFeedback.vue` | 反馈条：听到 → 做到 → 可撤销 |

## 三、修改文件与逐项改动

| 文件 | 改动 |
| --- | --- |
| `src/App.vue` | `navs` 6 → 3（课程/刷题/复习）；注册全局命令；挂载 `<HomeOrb/>`、`<SafetyDock/>`、`<CommandPalette/>`、`<VoiceFeedback/>`；`router.afterEach` 清空撤销栈 |
| `src/views/HomeView.vue` | 删副 CTA、5 张动线卡、查看完整目录、进入复习、3 个「看讲解」；动线收进 1 个 `<details>`；课程卡 `slice(0,3)`；复习行改为整行可点（`role="link"`） |
| `src/views/CourseView.vue` | 年级 + 册次 5 个 tab → 1 个 `<select>`；删右侧 7 条精讲列表；搜索结果修 D1（无精讲不给链接）；注册 4 条页面命令 |
| `src/views/LessonView.vue` | 本节目录 6 个按钮 → 1 个 `<details>`；删「查看技术说明」；注册 `teach.block.goto` |
| `src/views/OcrView.vue` | 上传区 `div` → `button`；每题「加入题库」→ 复选 + 1 个批量入库；删 4 个「加入复习计划」；删 4 个「查看分步讲解」改整卡可点；入库写入复习队列并支持撤销；注册 4 条命令 |
| `src/views/SearchView.vue` | 结果卡整卡可点（删 4 个按钮）；按钮文案改「重新检索并出题」；示例 chip 走命令；注册 `search.run` / `search.preset` |
| `src/views/QuestionView.vue` | 三个步骤按钮 → 主按钮 + 展开全部；删「重新隐藏」（交给撤销）与「去复习」；「加入错题」写入队列并支持撤销；注册 4 条命令 |
| `src/views/ReviewView.vue` | 删「先看讲解」改整卡可点；打分按钮走命令并可撤销；合并本地队列；修正题干取数用 `item.questionId` |
| `src/components/QuestionCard.vue` | 删「查看分步讲解」链接，整卡可点 + 键盘可达 |
| `src/components/FunctionPlot.vue` | 删「重置参数」按钮，改双击滑杆复位；注册 `viz.params.reset`（可撤销） |
| `src/components/GeometryFigure.vue` | 注册 `viz.solid.switch` / `viz.pair.switch`（chip 仍是图形入口） |
| `src/components/ManimPlayer.vue` | 删「如何生成 / 替换视频」折叠与内部说明，仅保留原生视频 + 一行渲染命令 |
| `src/mock/agent.ts` | D2：3 条 example.com 换成真实平台首页（smartedu / bnupg / szeb），文案标注「不真的抓取试卷」 |
| `src/styles/main.css` | 页脚底部内边距 68px，给右下角悬浮控件留位 |
| `src/views/AboutView.vue` | 仅更新一句「已知限制」文案（题源链接指向平台首页） |

## 四、第二轮改动（本轮，60 → 48）

### 4.1 删并清单

| 动作 | 数量 | 依据 | 替代路径 |
| --- | --- | --- | --- |
| 刷题：5 个「去出题」按钮 | −5 | 每行只有 1 个目的地，按钮与行重复；与首页/复习/识题的整行模式不一致 | 整行可点（`role="link"` + Enter），实测 `/search?point=…` |
| 刷题：3 个「查看」链接 | −3 | 同上 | 整行可点，实测 `/question/q-chord-1` |
| 搜题：3 个示例 chip | −3 | 只填文本框、不触发检索；进页已自动检索一次 | 静态示例文字 + 命令面板 `search.preset` |
| 识题：4 个单题「OCR 原文」折叠 | −3 | 诊断信息，与「进讲解」主任务无关 | 结果卡 1 个「查看 OCR 原文（4 条）」按题号合并 |
| 首页：「怎么用」折叠 | −1 | 演示叙事，非学生任务 | 命令面板 `nav.about` + README |

### 4.2 文字精简（与按钮精简同批）

删除：段落式介绍（首页/课程/刷题/搜题/复习/说明页）、功能解释（入口卡描述、配套能力、接口说明、阶段说明、复习规则卡、讲解结构、后端替换 5 步）、引导语（「点任意一行看讲解」「建议先动笔」「点击左侧按钮后…」）、装饰性 eyebrow、重复提示（教材版本重复、mock 重复声明）、说明页大段文字与命令块。

保留：按钮与字段名、状态与错误提示（错于/第几轮/到期/已入库/请选择知识点）、`aria-label` 与 `title`、题目与数学内容、来源链接与免责声明、主入口旁一行上手提示（仅 hover 出现）。

因「删了会无法判断状态或无法操作」而保留并说明的 3 处：
1. 整卡/整行可点处的 `查看讲解 →`：触屏没有 hover，没有动作标签就不知道能点。
2. 复习/识题/刷题的状态行：是操作回执，不是解释。
3. 各页 mock 免责声明、来源说明、Apache-2.0：来源与免责声明必须保留。

### 4.3 本轮修改文件

| 文件 | 改动 |
| --- | --- |
| `src/views/HomeView.vue` | 删 eyebrow / hero 介绍段 / 统计卡说明 / 课程卡副标题 / 「怎么用」折叠与其样式 / 教材卡两段说明 / 复习区引导语 |
| `src/views/PracticeView.vue` | 知识点行与复习行改整行可点、删 8 个按钮；删 eyebrow / 流程段 / 入口卡描述 / 「含分步讲解」 |
| `src/views/SearchView.vue` | 示例 chip → 静态文字、删 `usePreset` 与 `.chip` 样式；删 eyebrow / 能力段 / 接口说明 / 空态引导 |
| `src/views/OcrView.vue` | 4 个单题原文折叠合并为结果卡 1 个；删阶段说明句与「说明」块；副标题只留 mock 声明 |
| `src/views/QuestionView.vue` | 删动笔引导、撤销说明、右侧「讲解结构说明」卡；入库提示收成一句 |
| `src/views/ReviewView.vue` | 删 eyebrow / 节奏段 / 统计说明 / 「复习规则」卡 / 自动归档说明 / 行内引导 |
| `src/views/CourseView.vue` | 删 eyebrow 与目录说明段（改计数一行）、删右侧「关于教材目录」整卡、容器由 `split` 改单列 |
| `src/views/LessonView.vue` | 删课程副标题、右侧「配套能力」卡 |
| `src/views/AboutView.vue` | 删引言两段、后端替换 5 步、mock 约定段、Manim 说明与命令、本地运行命令块；保留三张表、播放器、已知限制与许可声明 |

## 五、关键实现约定

1. **按钮 = `dispatch(commandId)`**：页面里的主操作都走命令，`when()` 直接复用原来的 `disabled` 条件，所以界面上「不能点」与命令层「不能执行」永远一致。
2. **撤销栈是页面级的**：路由切换即 `clearUndo()`，避免撤销到已卸载组件的闭包。写状态的动作（复习打分、入库、加入复习、步骤展开、参数重置）才返回撤销函数。
3. **语音未接入**：`HomeOrb` 长按只进入聆听态并提示，随后打开命令面板兜底；麦克风开关只切换状态与录音指示。`dispatch` 已按 `trigger='voice'` 拦截写状态的动作（要求点击确认）。
4. **不改路由、不改设计 token**：新增组件复用 `.btn` / `.card` / `.tag` / `--brand` 等既有变量。

## 六、后续接 ASR 的接线点

1. 新增 `src/core/voice/asr.ts`：实现 `listen()`，产出文本流；浏览器用 Web Speech API，云端用流式 ASR，接口一致。
2. 新增 `src/core/command/match.ts`：用 `allCommands()` 的 `utterances` 做「精确 → 别名 → 拼音 → 模糊」四级匹配，命中后 `dispatch(def.id, args, 'voice')`。
3. 槽位：`course.filter`（年级/册次）、`course.chapter.toggle`（第几章）、`ocr.commit`（第几题）、`search.preset`（第几个示例）已经按参数形式预留。
4. 失败兜底：匹配不到或低置信度时，直接 `openPalette()` 并把识别文本填进搜索框，保证任何一句话都能落到可点项。
5. 语音回复：`ui.speakOn` 已存在（默认静音），接 TTS 时只需在 `dispatch` 成功后按该开关决定是否朗读。

## 七、已知限制

- 本轮未接 ASR，长按主入口不会真的采集声音。
- 精讲页「相关练习」实测为 4 条（执行单按 2 条估算），所以一次函数课是 15 → 7、含 chip 的课是 13 → 8，两条都低于目标值。
- 视频文件仍缺（`public/media/manim` 未随包提供），「停止」只对存在的 `video/audio` 生效。
- 仓库未装 `vue-tsc`，类型检查依赖编辑器；`npm run build` 通过。
- 第二轮把刷题页 8 个行内按钮改成整行可点后，这些入口在严格 DOM 口径里仍算可点元素（只是不再是按钮），报告里两种口径都已列出。
- 说明页删掉了「本地运行」和「后端替换 5 步」，这两块内容以本文件与仓库 README 为准，不再在页面里重复。
