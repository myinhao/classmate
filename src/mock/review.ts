import type { ReviewItem, StudentProfile } from '@/services/types'
import { point } from './textbook'

/** 错题与复习计划 mock（演示间隔重复：1 天 → 3 天 → 7 天） */
export const reviewItems: ReviewItem[] = [
  {
    id: 'rv-001',
    questionId: 'ocr-q3',
    knowledgePointId: point('一次函数的图象与性质').id,
    knowledgePointName: point('一次函数的图象与性质').name,
    wrongAt: '2026-12-20',
    dueAt: '2026-12-21',
    stage: 1,
    mastered: false,
  },
  {
    id: 'rv-002',
    questionId: 'ocr-q4',
    knowledgePointId: point('k、b 的几何意义').id,
    knowledgePointName: point('k、b 的几何意义').name,
    wrongAt: '2026-12-20',
    dueAt: '2026-12-21',
    stage: 1,
    mastered: false,
  },
  {
    id: 'rv-003',
    questionId: 'q-chord-1',
    knowledgePointId: point('垂径定理及其推论').id,
    knowledgePointName: point('垂径定理及其推论').name,
    wrongAt: '2026-12-18',
    dueAt: '2026-12-21',
    stage: 2,
    mastered: false,
  },
  {
    id: 'rv-004',
    questionId: 'q-similar-2',
    knowledgePointId: point('相似比与周长、面积').id,
    knowledgePointName: point('相似比与周长、面积').name,
    wrongAt: '2026-12-19',
    dueAt: '2026-12-22',
    stage: 1,
    mastered: false,
  },
  {
    id: 'rv-005',
    questionId: 'q-parallel-1',
    knowledgePointId: point('平行线的性质').id,
    knowledgePointName: point('平行线的性质').name,
    wrongAt: '2026-12-15',
    dueAt: '2026-12-22',
    stage: 2,
    mastered: false,
  },
  {
    id: 'rv-006',
    questionId: 'q-view-1',
    knowledgePointId: point('三视图的画法与还原').id,
    knowledgePointName: point('三视图的画法与还原').name,
    wrongAt: '2026-12-10',
    dueAt: '2026-12-17',
    stage: 3,
    mastered: true,
  },
]

export const studentProfile: StudentProfile = {
  name: '林同学',
  school: '深圳市南山区 · 初中部',
  grade: '九年级',
  region: '深圳',
  streakDays: 12,
  weeklyGoal: 5,
  weeklyDone: 3,
  stats: [
    { label: '本周精讲课程', value: '3 / 5', hint: '按九年级进度推进' },
    { label: '待复习错题', value: '5', hint: '其中 3 道今日到期' },
    { label: '已收藏知识点', value: '18', hint: '覆盖七、八、九年级' },
    { label: '连续打卡', value: '12 天', hint: '保持即可解锁学习报告' },
  ],
}
