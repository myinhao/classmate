<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { textbookMeta } from '@/mock/textbook'
import { studentProfile } from '@/mock/review'

const route = useRoute()

const navs = [
  { to: '/', label: '首页', match: (path: string) => path === '/' },
  {
    to: '/workbench',
    label: 'AI 解题工作台',
    cta: true,
    match: (path: string) => path.startsWith('/workbench'),
  },
  { to: '/course', label: '课程', match: (path: string) => path.startsWith('/course') || path.startsWith('/lesson') },
  { to: '/practice', label: '刷题', match: (path: string) => path.startsWith('/practice') || path.startsWith('/question') },
  { to: '/search', label: 'Agent 搜题', match: (path: string) => path.startsWith('/search') },
  { to: '/review', label: '复习', match: (path: string) => path.startsWith('/review') },
  { to: '/about', label: 'demo 说明', match: (path: string) => path.startsWith('/about') },
]

const activeLabel = computed(() => navs.find((nav) => nav.match(route.path))?.label ?? '首页')
</script>

<template>
  <div class="app-shell">
    <header class="site-header">
      <div class="site-header__inner">
        <RouterLink to="/" class="brand">
          <span class="brand__mark">C</span>
          <span class="brand__text">
            <span class="brand__name">classmate</span>
            <span class="brand__desc">初中数学学习助手</span>
          </span>
        </RouterLink>

        <nav class="nav">
          <RouterLink
            v-for="nav in navs"
            :key="nav.to"
            :to="nav.to"
            class="nav__link"
            :class="{ 'nav__link--active': activeLabel === nav.label, 'nav__link--cta': nav.cta }"
          >
            {{ nav.label }}
          </RouterLink>
        </nav>

        <div class="header-side">
          <span class="version-chip" :title="textbookMeta.note">
            {{ textbookMeta.publisher }}
          </span>
          <span class="avatar">{{ studentProfile.name.slice(0, 1) }}</span>
        </div>
      </div>
    </header>

    <RouterView v-slot="{ Component }">
      <Transition name="fade" mode="out-in">
        <component :is="Component" />
      </Transition>
    </RouterView>

    <footer class="app-footer">
      <div class="app-footer__inner">
        <span>classmate · 前端演示版本（全 mock 数据，未接后端与真实 OCR）</span>
        <span>教材：{{ textbookMeta.publisher }} ｜ 地区：{{ textbookMeta.region }} ｜ Apache-2.0</span>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.site-header {
  position: sticky;
  top: 0;
  z-index: 20;
  background: rgba(255, 255, 255, 0.86);
  backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--line);
}

.site-header__inner {
  max-width: 1200px;
  margin: 0 auto;
  padding: 12px 24px;
  display: flex;
  align-items: center;
  gap: 22px;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--ink);
  text-decoration: none;
  flex-shrink: 0;
}

.brand:hover {
  text-decoration: none;
}

.brand__mark {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  background: linear-gradient(140deg, var(--brand), #7b8cff);
  color: #fff;
  font-weight: 800;
  font-size: 17px;
  box-shadow: 0 6px 16px -8px var(--brand);
}

.brand__text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}

.brand__name {
  font-weight: 800;
  font-size: 16px;
  letter-spacing: -0.01em;
}

.brand__desc {
  font-size: 11px;
  color: var(--muted);
  letter-spacing: 0.02em;
}

.nav {
  display: flex;
  gap: 4px;
  overflow-x: auto;
  flex: 1;
  scrollbar-width: none;
}

.nav::-webkit-scrollbar {
  display: none;
}

.nav__link {
  padding: 7px 13px;
  border-radius: 999px;
  color: var(--muted);
  font-size: 14px;
  font-weight: 600;
  white-space: nowrap;
  text-decoration: none;
  transition: background 0.15s ease, color 0.15s ease;
}

.nav__link:hover {
  background: #f4f5fa;
  color: var(--ink);
  text-decoration: none;
}

.nav__link--active {
  background: var(--brand-soft);
  color: var(--brand-deep);
}

/* 工作台为演示主入口，用渐变胶囊突出显示 */
.nav__link--cta {
  background: linear-gradient(135deg, var(--accent), #ff6f3d);
  color: #fff;
  box-shadow: 0 8px 18px -12px rgba(255, 111, 61, 0.9);
}

.nav__link--cta:hover {
  background: linear-gradient(135deg, #ff7a2f, #ff5a26);
  color: #fff;
}

.nav__link--cta.nav__link--active {
  background: linear-gradient(135deg, #ff6f3d, #e8501a);
  color: #fff;
}

.header-side {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.version-chip {
  font-size: 11.5px;
  color: var(--muted);
  background: #f6f7fb;
  border: 1px solid var(--line);
  border-radius: 999px;
  padding: 5px 11px;
  white-space: nowrap;
}

.avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: var(--accent-soft);
  color: #b54708;
  font-size: 12.5px;
  font-weight: 700;
}

@media (max-width: 900px) {
  .site-header__inner {
    flex-wrap: wrap;
    gap: 10px;
    padding: 10px 16px;
  }
  .nav {
    order: 3;
    flex-basis: 100%;
  }
  .version-chip {
    display: none;
  }
}
</style>
