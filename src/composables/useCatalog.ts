import { shallowRef } from 'vue'
import { api } from '@/services/api'
import type { KnowledgePoint } from '@/services/types'

/**
 * 教材知识点目录的轻量缓存：多个页面共用同一份数据，
 * 只会在首次使用时请求一次（接入后端后同样是缓存一次 GET /knowledge-points）。
 */
const points = shallowRef<KnowledgePoint[]>([])
let loading: Promise<void> | null = null

function ensureLoaded() {
  if (!loading) {
    loading = api.getKnowledgePoints().then((list) => {
      points.value = list
    })
  }
}

export function useCatalog() {
  ensureLoaded()

  const findPoint = (id: string): KnowledgePoint | undefined => points.value.find((item) => item.id === id)

  const nameOf = (id: string): string => findPoint(id)?.name ?? '未匹配知识点'

  return { points, findPoint, nameOf }
}
