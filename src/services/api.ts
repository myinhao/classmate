import type {
  AgentSearchTask,
  KnowledgePoint,
  Lesson,
  ManimClip,
  OcrStatus,
  OcrTask,
  Question,
  ReviewItem,
  StudentProfile,
  Textbook,
} from './types'
import { allPoints, pointById, searchPoints, textbooks } from '@/mock/textbook'
import { lessons, manimClips } from '@/mock/lessons'
import { questions } from '@/mock/questions'
import { ocrMockTask } from '@/mock/ocr'
import { agentSearches } from '@/mock/agent'
import { reviewItems, studentProfile } from '@/mock/review'

/**
 * ============================================================
 *  数据访问层（唯一需要改动的后端接入点）
 * ============================================================
 * 现在 USE_MOCK = true，所有方法直接返回 src/mock 下的模拟数据；
 * 接入后端时：
 *   1. 把 USE_MOCK 改为 false；
 *   2. 配置 VITE_API_BASE（默认 /api），接口路径见方法内的 request 调用；
 *   3. 保证后端返回字段与 src/services/types.ts 一致。
 * 页面层只依赖本文件导出的 api 对象，不直接 import mock 数据。
 */
const USE_MOCK = true
const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '/api'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  })
  if (!response.ok) {
    throw new Error(`接口请求失败：${response.status} ${demoEndpointHint(path)}`)
  }
  return (await response.json()) as T
}

function demoEndpointHint(path: string): string {
  return `（接口文档占位，路径 ${path}）`
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

/** 统一的题目查询：本地题库 + OCR 识别题 */
function allQuestions(): Question[] {
  return [...questions, ...ocrMockTask.questions]
}

export const api = {
  /** 教材册次列表（GET /textbooks） */
  async getTextbooks(): Promise<Textbook[]> {
    if (!USE_MOCK) return request<Textbook[]>('/textbooks')
    return clone(textbooks)
  },

  /** 全部知识点（GET /knowledge-points） */
  async getKnowledgePoints(): Promise<KnowledgePoint[]> {
    if (!USE_MOCK) return request<KnowledgePoint[]>('/knowledge-points')
    return clone(allPoints)
  },

  /** 知识点搜索（GET /knowledge-points?keyword=） */
  async searchKnowledgePoints(keyword: string): Promise<KnowledgePoint[]> {
    if (!USE_MOCK) return request<KnowledgePoint[]>(`/knowledge-points?keyword=${encodeURIComponent(keyword)}`)
    return clone(searchPoints(keyword))
  },

  /** 知识点详情（GET /knowledge-points/:id） */
  async getKnowledgePoint(id: string): Promise<KnowledgePoint | undefined> {
    if (!USE_MOCK) return request<KnowledgePoint>(`/knowledge-points/${id}`)
    return clone(pointById(id))
  },

  /** 精讲课程列表（GET /lessons） */
  async getLessons(): Promise<Lesson[]> {
    if (!USE_MOCK) return request<Lesson[]>('/lessons')
    return clone(lessons)
  },

  /** 某个知识点的精讲课程（GET /knowledge-points/:id/lesson） */
  async getLessonByPoint(pointId: string): Promise<Lesson | undefined> {
    if (!USE_MOCK) return request<Lesson>(`/knowledge-points/${pointId}/lesson`)
    return clone(lessons.find((lesson) => lesson.knowledgePointId === pointId))
  },

  /** 课程详情（GET /lessons/:id） */
  async getLesson(id: string): Promise<Lesson | undefined> {
    if (!USE_MOCK) return request<Lesson>(`/lessons/${id}`)
    return clone(lessons.find((lesson) => lesson.id === id))
  },

  /** 题库列表（GET /questions?pointId=） */
  async getQuestions(pointId?: string): Promise<Question[]> {
    if (!USE_MOCK) {
      const query = pointId ? `?pointId=${encodeURIComponent(pointId)}` : ''
      return request<Question[]>(`/questions${query}`)
    }
    const list = allQuestions()
    return clone(pointId ? list.filter((item) => item.knowledgePointIds.includes(pointId)) : list)
  },

  /** 题目详情与分步讲解（GET /questions/:id） */
  async getQuestion(id: string): Promise<Question | undefined> {
    if (!USE_MOCK) return request<Question>(`/questions/${id}`)
    return clone(allQuestions().find((item) => item.id === id))
  },

  /** Manim 片段清单（GET /media/manim） */
  async getManimClips(): Promise<Record<string, ManimClip>> {
    if (!USE_MOCK) return request<Record<string, ManimClip>>('/media/manim')
    return clone(manimClips)
  },

  /** 错题与复习计划（GET /review/items） */
  async getReviewItems(): Promise<ReviewItem[]> {
    if (!USE_MOCK) return request<ReviewItem[]>('/review/items')
    return clone(reviewItems)
  },

  /** 学生信息（GET /me） */
  async getStudentProfile(): Promise<StudentProfile> {
    if (!USE_MOCK) return request<StudentProfile>('/me')
    return clone(studentProfile)
  },

  /** 提交复习结果（POST /review/items/:id/result） */
  async submitReviewResult(id: string, remembered: boolean): Promise<{ ok: boolean }> {
    if (!USE_MOCK) {
      return request<{ ok: boolean }>(`/review/items/${id}/result`, {
        method: 'POST',
        body: JSON.stringify({ remembered }),
      })
    }
    void id
    void remembered
    await wait(300)
    return { ok: true }
  },

  /**
   * 拍照识题（POST /ocr/tasks → 轮询 GET /ocr/tasks/:id）
   * demo 用定时器依次推进各阶段，并把阶段回调给页面用于展示进度。
   */
  async runOcrTask(onStage: (stage: OcrStatus, progress: number) => void): Promise<OcrTask> {
    const task = clone(ocrMockTask)
    if (!USE_MOCK) {
      return request<OcrTask>('/ocr/tasks', { method: 'POST' })
    }
    const total = task.stages.reduce((sum, stage) => sum + stage.duration, 0)
    let elapsed = 0
    for (const stage of task.stages) {
      onStage(stage.key, Math.round((elapsed / total) * 100))
      await wait(stage.duration)
      elapsed += stage.duration
      onStage(stage.key, Math.round((elapsed / total) * 100))
    }
    return task
  },

  /** 最近的识别任务（GET /ocr/tasks/latest） */
  async getLatestOcrTask(): Promise<OcrTask> {
    if (!USE_MOCK) return request<OcrTask>('/ocr/tasks/latest')
    return clone(ocrMockTask)
  },

  /**
   * Agent 联网搜题 / 出题（POST /agent/search）
   * demo 按 trace 轨迹逐条回放，模拟 Agent 思考与检索过程。
   */
  async runAgentSearch(
    query: string,
    pointId: string,
    onStep: (index: number, total: number) => void,
  ): Promise<AgentSearchTask> {
    if (!USE_MOCK) {
      return request<AgentSearchTask>('/agent/search', {
        method: 'POST',
        body: JSON.stringify({ query, pointId }),
      })
    }
    await wait(400)
    const matched =
      agentSearches.find((task) => task.knowledgePointId === pointId) ??
      agentSearches.find((task) => task.query.includes(query) || query.includes(task.query)) ??
      agentSearches[0]
    const task = clone(matched)
    for (let index = 0; index < task.trace.length; index += 1) {
      onStep(index, task.trace.length)
      await wait(task.trace[index].duration)
    }
    onStep(task.trace.length, task.trace.length)
    return task
  },
}

export type Api = typeof api
