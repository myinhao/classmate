import { onMounted, onUnmounted } from 'vue'
import { register, unregister } from './registry'
import type { CommandDef } from './types'

/**
 * 页面级命令：挂载时注册、卸载时注销，不引入全局状态库。
 * factory 在 onMounted 内执行，保证能闭包到页面已经初始化的 ref 与函数。
 */
export function usePageCommands(factory: () => CommandDef[]) {
  let ids: string[] = []
  onMounted(() => {
    ids = factory().map(register)
  })
  onUnmounted(() => {
    ids.forEach(unregister)
    ids = []
  })
}
