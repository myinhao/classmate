import { createRouter, createWebHashHistory } from 'vue-router'

/**
 * 路由结构（hash 模式，静态部署无需额外的服务端 fallback 配置）：
 *   /                     首页：学习概览 + 演示入口
 *   /course               课程目录：七/八/九年级 → 章 → 小节 → 知识点
 *   /lesson/:lessonId     精讲课程页：概念、公式、交互函数图、例题、Manim
 *   /practice             刷题中心：拍照识题入口 + 最近任务 + 知识点出题入口
 *   /practice/ocr         拍照上传 → OCR 识别 → 知识点匹配 → 入库
 *   /search               Agent 联网搜题 / 按知识点出题
 *   /question/:id         题目分步讲解
 *   /workbench            AI 解题工作台：左侧题解 + 解题模型（2D/3D），右侧 Agent 对话
 *   /review               错题与复习（间隔重复）
 *   /about                demo 说明：技术栈、mock 位置、Manim 生成、后端替换点
 */
const router = createRouter({
  history: createWebHashHistory(),
  scrollBehavior: () => ({ top: 0 }),
  routes: [
    { path: '/', name: 'home', component: () => import('@/views/HomeView.vue') },
    { path: '/course', name: 'course', component: () => import('@/views/CourseView.vue') },
    { path: '/lesson/:lessonId', name: 'lesson', component: () => import('@/views/LessonView.vue') },
    { path: '/practice', name: 'practice', component: () => import('@/views/PracticeView.vue') },
    { path: '/practice/ocr', name: 'ocr', component: () => import('@/views/OcrView.vue') },
    { path: '/search', name: 'search', component: () => import('@/views/SearchView.vue') },
    { path: '/question/:id', name: 'question', component: () => import('@/views/QuestionView.vue') },
    { path: '/workbench', name: 'workbench', component: () => import('@/views/WorkbenchView.vue') },
    { path: '/review', name: 'review', component: () => import('@/views/ReviewView.vue') },
    { path: '/about', name: 'about', component: () => import('@/views/AboutView.vue') },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

export default router
