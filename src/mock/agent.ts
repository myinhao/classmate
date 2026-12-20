import type { AgentSearchTask, Question } from '@/services/types'
import { point } from './textbook'
import { questions } from './questions'

const find = (id: string): Question => {
  const found = questions.find((item) => item.id === id)
  if (!found) throw new Error(`题库中找不到题目 ${id}`)
  return found
}

/**
 * Agent 搜题 / 出题 mock。
 * 真实实现中：后端调用检索服务（题库 + 联网）→ 大模型筛选与生成 → 返回带来源的题目；
 * 前端只需要展示 trace 轨迹与 results，字段与本文件保持一致即可。
 */
export const agentSearches: AgentSearchTask[] = [
  {
    id: 'agent-001',
    query: '一次函数图象平移 与 待定系数法',
    knowledgePointId: point('一次函数的图象与性质').id,
    knowledgePointName: point('一次函数的图象与性质').name,
    createdAt: '2026-12-21 09:30',
    trace: [
      {
        label: '理解需求',
        detail: '识别到目标知识点「一次函数的图象与性质」，拆解为「图象平移」「待定系数法」两个检索意图',
        duration: 500,
      },
      {
        label: '联网检索',
        detail: '在公开题库与深圳各区真题中检索 3 条查询，命中 27 道候选题',
        duration: 1300,
        sources: [
          { title: '深圳市 2024 年中考数学真题（一次函数部分）', url: 'https://example.com/sz-zhongkao-2024' },
          { title: '北师大版八上第四章 单元测试题集', url: 'https://example.com/bs8a-ch4-tests' },
          { title: '深圳南山区 2024-2025 学年期末试卷', url: 'https://example.com/nanshan-final' },
        ],
      },
      {
        label: '筛选与去重',
        detail: '按知识点契合度、难度分布（1 基础 / 1 中档 / 1 压轴）筛出 3 道，剔除与本地题库重复的 4 道',
        duration: 900,
      },
      {
        label: '生成变式',
        detail: '基于筛出题目生成 2 道同知识点变式题，并自动写出分步解析',
        duration: 1100,
      },
    ],
    results: [find('q-linear-1'), find('q-linear-2')],
    generated: [
      {
        id: 'gen-linear-1',
        stem: '将直线 $y=2x-1$ 向上平移 $3$ 个单位长度后，所得直线的解析式为（　　）',
        type: 'choice',
        options: [
          { key: 'A', text: '$y=2x+2$' },
          { key: 'B', text: '$y=2x-4$' },
          { key: 'C', text: '$y=5x-1$' },
          { key: 'D', text: '$y=2x+3$' },
        ],
        answer: 'A',
        knowledgePointIds: [point('顶点式与图象平移').id, point('一次函数的图象与性质').id],
        difficulty: 2,
        source: 'Agent 生成',
        origin: '由 2024 深圳南山区期末第 8 题变式生成',
        steps: [
          { title: '第 1 步：回忆平移规律', body: '上下平移只改变 $b$，不改变 $k$：上加下减。' },
          { title: '第 2 步：代入计算', body: '$b$ 由 $-1$ 变为 $-1+3=2$，故解析式为 $y=2x+2$。', tex: 'y=2x+2' },
        ],
        tags: ['一次函数', '平移'],
      },
      {
        id: 'gen-linear-2',
        stem: '已知一次函数 $y=kx+b$ 的图象经过点 $(2,-1)$，且与 $y$ 轴交于点 $(0,3)$，求 $k$ 与 $b$ 的值。',
        type: 'solve',
        answer: '$k=-2$，$b=3$',
        knowledgePointIds: [point('待定系数法求一次函数').id],
        difficulty: 1,
        source: 'Agent 生成',
        origin: '由 2023 深圳宝安区模拟第 17 题变式生成',
        steps: [
          { title: '第 1 步：用 y 轴交点直接读出 b', body: '图象过 $(0,3)$，所以 $b=3$。', tex: 'b=3' },
          { title: '第 2 步：代入另一点求 k', body: '把 $(2,-1)$ 代入 $y=kx+3$：$-1=2k+3$，得 $k=-2$。', tex: 'k=-2' },
        ],
        tags: ['一次函数', '待定系数法'],
      },
    ],
  },
  {
    id: 'agent-002',
    query: '相似三角形的面积比 深圳中考',
    knowledgePointId: point('相似比与周长、面积').id,
    knowledgePointName: point('相似比与周长、面积').name,
    createdAt: '2026-12-20 20:05',
    trace: [
      {
        label: '理解需求',
        detail: '识别到目标知识点「相似比与周长、面积」，检索意图为「面积比与相似比的关系」',
        duration: 500,
      },
      {
        label: '联网检索',
        detail: '检索 2 条查询，命中 14 道候选题',
        duration: 1200,
        sources: [
          { title: '深圳市 2023 年中考数学真题（相似部分）', url: 'https://example.com/sz-zhongkao-2023' },
          { title: '北师大版九上第四章 相似三角形专题', url: 'https://example.com/bs9a-ch4' },
        ],
      },
      {
        label: '筛选与去重',
        detail: '保留 2 道结构清晰的题目，标注难度与知识点',
        duration: 800,
      },
    ],
    results: [find('q-similar-1'), find('q-similar-2')],
    generated: [],
  },
]
