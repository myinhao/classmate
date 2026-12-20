# 按钮收敛改造说明（106 → 60）

基线：共享盘 `demo-source.zip`（42 文件 / 9 路由），未改动共享盘原文件。
工作副本：`classmate-demo/`。自查报告：`button-reduction-report.html`。

## 一、结论

| 指标 | 前 | 后 |
| --- | --- | --- |
| 页面内可点控件（审计口径：整行/整卡可点不计） | 106 | 60 |
| 拍照识题完成态 | 22 | 9 |
| 全局导航 | 7 | 4 |
| 含导航 | 113 | 64 |
| 含导航 + 5 个新增安全键 | 113 | 69 |

严格 DOM 口径（把整行/整卡可点也算进去）：页面内 70、含导航 74、含安全键 79。两列差额全部来自 14 个整卡/整行入口。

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

## 四、关键实现约定

1. **按钮 = `dispatch(commandId)`**：页面里的主操作都走命令，`when()` 直接复用原来的 `disabled` 条件，所以界面上「不能点」与命令层「不能执行」永远一致。
2. **撤销栈是页面级的**：路由切换即 `clearUndo()`，避免撤销到已卸载组件的闭包。写状态的动作（复习打分、入库、加入复习、步骤展开、参数重置）才返回撤销函数。
3. **语音未接入**：`HomeOrb` 长按只进入聆听态并提示，随后打开命令面板兜底；麦克风开关只切换状态与录音指示。`dispatch` 已按 `trigger='voice'` 拦截写状态的动作（要求点击确认）。
4. **不改路由、不改设计 token**：新增组件复用 `.btn` / `.card` / `.tag` / `--brand` 等既有变量。

## 五、后续接 ASR 的接线点

1. 新增 `src/core/voice/asr.ts`：实现 `listen()`，产出文本流；浏览器用 Web Speech API，云端用流式 ASR，接口一致。
2. 新增 `src/core/command/match.ts`：用 `allCommands()` 的 `utterances` 做「精确 → 别名 → 拼音 → 模糊」四级匹配，命中后 `dispatch(def.id, args, 'voice')`。
3. 槽位：`course.filter`（年级/册次）、`course.chapter.toggle`（第几章）、`ocr.commit`（第几题）、`search.preset`（第几个示例）已经按参数形式预留。
4. 失败兜底：匹配不到或低置信度时，直接 `openPalette()` 并把识别文本填进搜索框，保证任何一句话都能落到可点项。
5. 语音回复：`ui.speakOn` 已存在（默认静音），接 TTS 时只需在 `dispatch` 成功后按该开关决定是否朗读。

## 六、已知限制

- 本轮未接 ASR，长按主入口不会真的采集声音。
- 精讲页「相关练习」实测为 4 条（执行单按 2 条估算），所以一次函数课是 15 → 7、含 chip 的课是 13 → 8，两条都低于目标值。
- 视频文件仍缺（`public/media/manim` 未随包提供），「停止」只对存在的 `video/audio` 生效。
- 仓库未装 `vue-tsc`，类型检查依赖编辑器；`npm run build` 通过。
