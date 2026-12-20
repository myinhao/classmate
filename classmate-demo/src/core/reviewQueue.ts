import { ref } from 'vue'
import type { ReviewItem } from '@/services/types'

/**
 * 本地复习队列：补上 demo 里「入库 / 加入复习」只弹提示、不写状态的问题。
 * 演示期数据只存在内存；接后端时这里换成 POST /review/items 并把返回项并入队列。
 */
const TODAY = '2026-12-21'

const queue = ref<ReviewItem[]>([])

export interface EnqueueInput {
  questionId: string
  knowledgePointId: string
  knowledgePointName: string
}

export function useReviewQueue() {
  function has(questionId: string) {
    return queue.value.some((item) => item.questionId === questionId)
  }

  function enqueue(inputs: EnqueueInput[]): string[] {
    const added: string[] = []
    inputs.forEach((input) => {
      if (has(input.questionId)) return
      queue.value.push({
        id: `local-${input.questionId}`,
        questionId: input.questionId,
        knowledgePointId: input.knowledgePointId,
        knowledgePointName: input.knowledgePointName,
        wrongAt: TODAY,
        dueAt: TODAY,
        stage: 1,
        mastered: false,
      })
      added.push(input.questionId)
    })
    return added
  }

  function remove(questionIds: string[]) {
    queue.value = queue.value.filter((item) => !questionIds.includes(item.questionId))
  }

  return { queue, has, enqueue, remove }
}
