<script setup lang="ts">
import { ref } from 'vue'
import type { ManimClip } from '@/services/types'

defineProps<{ clip: ManimClip }>()

const videoFailed = ref(false)
const posterFailed = ref(false)
</script>

<template>
  <div class="manim">
    <div class="manim__stage">
      <video
        v-if="!videoFailed"
        class="manim__video"
        controls
        playsinline
        preload="metadata"
        :poster="posterFailed ? undefined : clip.poster"
        @error="videoFailed = true"
      >
        <source :src="clip.video" type="video/mp4" />
      </video>

      <div v-else class="manim__fallback">
        <img v-if="!posterFailed" :src="clip.poster" :alt="clip.title" @error="posterFailed = true" />
        <div v-else class="manim__placeholder">
          <span class="manim__placeholder-icon">▶</span>
          <p>Manim 视频片段待渲染</p>
          <p class="small muted">执行 <code class="mono">{{ clip.renderCommand }}</code> 后即可播放</p>
        </div>
        <p class="manim__fallback-note">当前显示封面图，视频文件位于 <code class="mono">{{ clip.video }}</code></p>
      </div>
    </div>

    <div class="manim__meta">
      <div class="manim__meta-head">
        <strong>{{ clip.title }}</strong>
        <span class="tag tag--gray">{{ clip.duration }}</span>
      </div>
      <p class="small muted">{{ clip.description }}</p>
      <p class="tiny muted">渲染命令：<code class="mono">{{ clip.renderCommand }}</code>，源码在 <code class="mono">{{ clip.source }}</code>。</p>
    </div>
  </div>
</template>

<style scoped>
.manim {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 260px;
  gap: 18px;
  align-items: start;
}

.manim__stage {
  background: #0b1020;
  border-radius: var(--radius);
  overflow: hidden;
  border: 1px solid #1d2438;
  min-height: 220px;
  display: flex;
}

.manim__video {
  width: 100%;
  height: auto;
  display: block;
}

.manim__fallback {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #c7d0ea;
  padding: 18px;
  text-align: center;
}

.manim__fallback img {
  width: 100%;
  border-radius: 10px;
  display: block;
}

.manim__placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
}

.manim__placeholder-icon {
  width: 46px;
  height: 46px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  border: 1px solid #2c3450;
  color: #8ea0d8;
  font-size: 16px;
}

.manim__fallback-note {
  font-size: 11.5px;
  color: #7d89ad;
}

.manim__fallback-note code {
  color: #a9b7e6;
}

.manim__meta {
  display: flex;
  flex-direction: column;
  gap: 8px;
  background: #fbfcff;
  border: 1px solid var(--line);
  border-radius: var(--radius);
  padding: 16px;
}

.manim__meta-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

@media (max-width: 760px) {
  .manim {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
