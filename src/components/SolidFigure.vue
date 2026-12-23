<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import type { SolidModel } from '@/services/types'

/**
 * 立体几何解题模型渲染器（Three.js）。
 *
 * 输入是一份声明式的 SolidModel（字段见 services/types.ts）：
 * 顶点、棱/辅助线、面/截面、相机预设、分步高亮；
 * 组件只负责按描述建模，不做任何网络请求，也不理解题目语义。
 * 交互：指针拖拽旋转、滚轮缩放、双击复位。
 */
const props = withDefaults(defineProps<{ spec: SolidModel; activeStep?: number }>(), {
  activeStep: -1,
})

const emit = defineEmits<{ ready: [] }>()

const host = ref<HTMLDivElement | null>(null)
const autoRotate = ref(false)
/** 供模板提示用：是否已经渲染出第一帧 */
const rendered = ref(false)
/** 浏览器不支持 / 未启用 WebGL 时的降级提示 */
const webglError = ref(false)

const COLOR_EDGE = '#475467'
const COLOR_EDGE_ACTIVE = '#3f5bff'
const COLOR_EDGE_DIM = '#7b8496'
const COLOR_FACE = '#3f5bff'
const COLOR_VERTEX = '#2536b8'
const COLOR_LABEL = '#101828'

/** Three.js 对象不放进 Vue 响应式，避免 Proxy 包裹 WebGL 资源 */
let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let group: THREE.Group | null = null
let observer: ResizeObserver | null = null
let frameId = 0

/** 相机球坐标（围绕模型中心） */
let target = new THREE.Vector3()
let radius = 12
let azimuth = Math.PI / 5
let polar = Math.PI / 2.7
let minRadius = 4
let maxRadius = 40
let sceneSize = 6

interface EdgeEntry {
  object: THREE.Object3D
  material: THREE.LineBasicMaterial | THREE.MeshBasicMaterial
  baseColor: string
}

interface Parts {
  edges: Map<string, EdgeEntry>
  faces: Map<string, THREE.Mesh>
  dots: Map<string, THREE.Mesh>
  labels: Map<string, THREE.Sprite>
}

let parts: Parts = { edges: new Map(), faces: new Map(), dots: new Map(), labels: new Map() }

/* ---------------- 文字精灵（顶点字母 / 面标注 / 线段标注） ---------------- */
function makeTextSprite(text: string, color: string, worldHeight: number) {
  const dpr = 2
  const fontPx = 64
  const canvas = document.createElement('canvas')
  const probe = canvas.getContext('2d')
  const font = `700 ${fontPx}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`
  if (probe) probe.font = font
  const textWidth = probe ? probe.measureText(text).width : fontPx * text.length
  const w = Math.ceil(textWidth) + 36
  const h = fontPx + 32
  canvas.width = w * dpr
  canvas.height = h * dpr

  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.scale(dpr, dpr)
    ctx.font = font
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    // 白色描边保证标签压在面/线上也清晰
    ctx.lineWidth = 8
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)'
    ctx.strokeText(text, w / 2, h / 2 + 2)
    ctx.fillStyle = color
    ctx.fillText(text, w / 2, h / 2 + 2)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  const material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  const sprite = new THREE.Sprite(material)
  sprite.scale.set((w / h) * worldHeight, worldHeight, 1)
  sprite.renderOrder = 20
  return sprite
}

/* ---------------- 释放上一份模型 ---------------- */
function clearModel() {
  if (!group) return
  const disposeMaterial = (material: THREE.Material | THREE.Material[]) => {
    const list = Array.isArray(material) ? material : [material]
    list.forEach((item) => {
      const textured = item as THREE.Material & { map?: THREE.Texture | null }
      textured.map?.dispose()
      item.dispose()
    })
  }
  group.traverse((child) => {
    const mesh = child as THREE.Mesh & { geometry?: THREE.BufferGeometry }
    mesh.geometry?.dispose()
    if (mesh.material) disposeMaterial(mesh.material)
  })
  group.clear()
  parts = { edges: new Map(), faces: new Map(), dots: new Map(), labels: new Map() }
}

/* ---------------- 按描述建模 ---------------- */
function buildModel() {
  const container = group
  if (!container) return
  clearModel()
  const spec = props.spec
  const positions = new Map<string, THREE.Vector3>()

  // 1. 顶点坐标表
  spec.vertices.forEach((vertex) => {
    positions.set(vertex.id, new THREE.Vector3(vertex.at[0], vertex.at[1], vertex.at[2]))
  })

  // 2. 中心与尺度（用于默认相机、标签外移方向、标签大小）
  const box = new THREE.Box3()
  positions.forEach((point) => box.expandByPoint(point))
  if (box.isEmpty()) box.set(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1))
  const center = box.getCenter(new THREE.Vector3())
  const sizeVec = box.getSize(new THREE.Vector3())
  sceneSize = Math.max(sizeVec.x, sizeVec.y, sizeVec.z) || 3
  target = center

  // 3. 面（先加，保证在棱下面）
  spec.faces?.forEach((face, index) => {
    const points = face.vertices
      .map((id) => positions.get(id))
      .filter((point): point is THREE.Vector3 => Boolean(point))
    if (points.length < 3) return

    const coords: number[] = []
    for (let i = 1; i < points.length - 1; i += 1) {
      coords.push(...points[0].toArray(), ...points[i].toArray(), ...points[i + 1].toArray())
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(coords, 3))
    geometry.computeVertexNormals()

    const baseOpacity = face.opacity ?? 0.16
    const material = new THREE.MeshBasicMaterial({
      color: face.color ?? COLOR_FACE,
      transparent: true,
      opacity: baseOpacity,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const mesh = new THREE.Mesh(geometry, material)
    mesh.userData.baseOpacity = baseOpacity
    mesh.renderOrder = 1 + index * 0.01
    container.add(mesh)
    parts.faces.set(face.id, mesh)

    // 面边框（截面轮廓用虚线）
    const outlinePoints = [...points, points[0]]
    const outlineGeometry = new THREE.BufferGeometry().setFromPoints(outlinePoints)
    const outlineMaterial = new THREE.LineDashedMaterial({
      color: face.color ?? COLOR_FACE,
      dashSize: sceneSize * 0.05,
      gapSize: sceneSize * 0.035,
      transparent: true,
      opacity: face.dashed === false ? 0.9 : 0.65,
    })
    const outline = new THREE.Line(outlineGeometry, outlineMaterial)
    outline.computeLineDistances()
    outline.renderOrder = 2
    container.add(outline)

    if (face.label) {
      const centroid = points
        .reduce((acc, point) => acc.add(point), new THREE.Vector3())
        .divideScalar(points.length)
      const sprite = makeTextSprite(face.label, '#b54708', sceneSize * 0.095)
      sprite.position.copy(centroid)
      if (face.labelOffset) sprite.position.add(new THREE.Vector3(...face.labelOffset))
      container.add(sprite)
      parts.labels.set(`face:${face.id}`, sprite)
    }
  })

  // 4. 棱 / 线段 / 辅助线（实线用细圆柱，避免 1px 线在深色截面上看不清）
  spec.edges?.forEach((edge) => {
    const from = positions.get(edge.from)
    const to = positions.get(edge.to)
    if (!from || !to) return

    const baseColor = edge.color ?? COLOR_EDGE
    let object: THREE.Object3D
    let material: THREE.LineBasicMaterial | THREE.MeshBasicMaterial

    if (edge.dashed) {
      const geometry = new THREE.BufferGeometry().setFromPoints([from, to])
      material = new THREE.LineDashedMaterial({
        color: baseColor,
        dashSize: sceneSize * 0.05,
        gapSize: sceneSize * 0.03,
        transparent: true,
        opacity: 1,
      })
      const line = new THREE.Line(geometry, material)
      line.computeLineDistances()
      object = line
    } else {
      const length = from.distanceTo(to)
      const radius = sceneSize * 0.008
      const geometry = new THREE.CylinderGeometry(radius, radius, 1, 10)
      material = new THREE.MeshBasicMaterial({ color: baseColor, transparent: true, opacity: 1 })
      const rod = new THREE.Mesh(geometry, material)
      rod.scale.y = length
      rod.position.copy(from).add(to).multiplyScalar(0.5)
      rod.quaternion.setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        to.clone().sub(from).normalize(),
      )
      object = rod
    }
    object.renderOrder = 4
    container.add(object)
    parts.edges.set(edge.id, { object, material, baseColor })

    if (edge.label) {
      const at = edge.labelAt ?? 0.5
      const anchor = from.clone().lerp(to, at)
      // 标签沿棱法向略微偏移，避免压住线条
      const outward = anchor.clone().sub(center).normalize().multiplyScalar(sceneSize * 0.07)
      const sprite = makeTextSprite(edge.label, '#475467', sceneSize * 0.09)
      sprite.position.copy(anchor.add(outward))
      container.add(sprite)
      parts.labels.set(`edge:${edge.id}`, sprite)
    }
  })

  // 5. 顶点小球 + 字母标注
  spec.vertices.forEach((vertex) => {
    const point = positions.get(vertex.id)
    if (!point) return
    const dotRadius = vertex.size ?? sceneSize * 0.018
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(dotRadius, 16, 16),
      new THREE.MeshBasicMaterial({ color: vertex.color ?? COLOR_VERTEX }),
    )
    dot.position.copy(point)
    dot.renderOrder = 6
    dot.userData.baseColor = vertex.color ?? COLOR_VERTEX
    container.add(dot)
    parts.dots.set(vertex.id, dot)

    if (vertex.label) {
      const sprite = makeTextSprite(vertex.label, COLOR_LABEL, sceneSize * 0.105)
      const outward = vertex.labelOffset
        ? new THREE.Vector3(...vertex.labelOffset)
        : point.clone().sub(center).normalize().multiplyScalar(sceneSize * 0.14)
      if (outward.lengthSq() < 1e-6) outward.set(0, sceneSize * 0.14, 0)
      sprite.position.copy(point).add(outward)
      container.add(sprite)
      parts.labels.set(vertex.id, sprite)
    }
  })

  // 6. 可选坐标轴 / 网格
  if (spec.axes) {
    const helper = new THREE.AxesHelper(sceneSize * 0.95)
    helper.renderOrder = 3
    container.add(helper)
  }
  if (spec.grid) {
    const grid = new THREE.GridHelper(sceneSize * 3, 12, 0xd0d5dd, 0xe6e8f0)
    const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material]
    gridMaterials.forEach((material) => {
      material.transparent = true
      material.opacity = 0.7
    })
    grid.position.y = 0
    container.add(grid)
  }

  // 相机预设
  const preset = spec.camera
  if (camera && preset) {
    camera.fov = preset.fov ?? 45
    const position = new THREE.Vector3(...preset.position)
    if (preset.target) target = new THREE.Vector3(...preset.target)
    const offset = position.clone().sub(target)
    radius = Math.max(offset.length(), sceneSize * 0.9)
    azimuth = Math.atan2(offset.x, offset.z)
    polar = Math.acos(Math.min(1, Math.max(-1, offset.y / Math.max(offset.length(), 1e-6))))
  } else {
    azimuth = Math.PI / 5
    polar = Math.PI / 2.7
    radius = sceneSize * 2.35
  }
  minRadius = sceneSize * 0.85
  maxRadius = sceneSize * 6
  applyCamera()
  applyHighlight()
}

/* ---------------- 相机 ---------------- */
function applyCamera() {
  if (!camera) return
  const sinPolar = Math.sin(polar)
  camera.position.set(
    target.x + radius * sinPolar * Math.sin(azimuth),
    target.y + radius * Math.cos(polar),
    target.z + radius * sinPolar * Math.cos(azimuth),
  )
  camera.lookAt(target)
  camera.updateProjectionMatrix()
  syncViewState()
}

/** 把当前视角写到 DOM 上，便于自动化验证（拖拽/缩放后数值会变） */
function syncViewState() {
  const el = host.value
  if (!el) return
  el.dataset.view = `${azimuth.toFixed(3)},${polar.toFixed(3)},${radius.toFixed(3)}`
}

function resetView() {
  const preset = props.spec.camera
  if (preset) {
    const position = new THREE.Vector3(...preset.position)
    const baseTarget = new THREE.Vector3(...(preset.target ?? [0, 0, 0]))
    const offset = position.clone().sub(baseTarget)
    radius = Math.max(offset.length(), sceneSize * 0.9)
    azimuth = Math.atan2(offset.x, offset.z)
    polar = Math.acos(Math.min(1, Math.max(-1, offset.y / Math.max(offset.length(), 1e-6))))
    target = baseTarget
  } else {
    azimuth = Math.PI / 5
    polar = Math.PI / 2.7
    radius = sceneSize * 2.35
  }
  applyCamera()
}

function zoomBy(factor: number) {
  radius = Math.min(maxRadius, Math.max(minRadius, radius * factor))
  applyCamera()
}

/* ---------------- 分步高亮 ---------------- */
function applyHighlight() {
  const activeIds = new Set(props.spec.stepHighlights?.[props.activeStep] ?? [])
  const hasActive = activeIds.size > 0
  if (host.value) host.value.dataset.activeStep = String(props.activeStep)

  parts.edges.forEach((entry, id) => {
    const material = entry.material
    if (!hasActive) {
      material.color.set(entry.baseColor)
      material.opacity = 1
    } else if (activeIds.has(id)) {
      material.color.set(COLOR_EDGE_ACTIVE)
      material.opacity = 1
    } else {
      material.color.set(COLOR_EDGE_DIM)
      material.opacity = 0.62
    }
  })

  parts.faces.forEach((mesh, id) => {
    const material = mesh.material as THREE.MeshBasicMaterial
    const base = (mesh.userData.baseOpacity as number) ?? 0.16
    if (!hasActive) {
      material.opacity = base
    } else if (activeIds.has(id)) {
      material.opacity = Math.min(0.62, base * 2.4 + 0.16)
    } else {
      material.opacity = base * 0.35
    }
  })

  parts.dots.forEach((dot, id) => {
    const material = dot.material as THREE.MeshBasicMaterial
    const base = (dot.userData.baseColor as string) || COLOR_VERTEX
    if (!hasActive) {
      material.color.set(base)
      material.opacity = 1
    } else if (activeIds.has(id)) {
      material.color.set(COLOR_EDGE_ACTIVE)
      material.opacity = 1
    } else {
      material.color.set(base)
      material.opacity = 0.5
    }
    material.transparent = material.opacity < 1
  })

  parts.labels.forEach((sprite, key) => {
    // 键形如 `A1`（顶点）或 `edge:e-ab` / `face:f-abc`，统一取实体 id 比对
    const entityId = key.includes(':') ? key.slice(key.indexOf(':') + 1) : key
    const material = sprite.material as THREE.SpriteMaterial
    if (!hasActive || activeIds.has(entityId)) {
      material.opacity = 1
    } else {
      material.opacity = 0.7
    }
  })
}

/* ---------------- 交互 ---------------- */
let dragging = false
let lastX = 0
let lastY = 0

function onPointerDown(event: PointerEvent) {
  if (!renderer) return
  dragging = true
  lastX = event.clientX
  lastY = event.clientY
  renderer.domElement.setPointerCapture(event.pointerId)
  renderer.domElement.style.cursor = 'grabbing'
  // 拖拽即视为用户接管视角，暂停自动旋转
  autoRotate.value = false
}

function onPointerMove(event: PointerEvent) {
  if (!dragging) return
  const dx = event.clientX - lastX
  const dy = event.clientY - lastY
  lastX = event.clientX
  lastY = event.clientY
  azimuth -= dx * 0.008
  polar = Math.min(Math.PI - 0.12, Math.max(0.12, polar - dy * 0.008))
  applyCamera()
}

function onPointerUp(event: PointerEvent) {
  if (!dragging) return
  dragging = false
  if (renderer) {
    renderer.domElement.style.cursor = 'grab'
    if (renderer.domElement.hasPointerCapture(event.pointerId)) {
      renderer.domElement.releasePointerCapture(event.pointerId)
    }
  }
}

function onWheel(event: WheelEvent) {
  event.preventDefault()
  const factor = event.deltaY > 0 ? 1.12 : 1 / 1.12
  zoomBy(factor)
}

function onDoubleClick() {
  resetView()
}

/* ---------------- 生命周期 ---------------- */
function resize() {
  const el = host.value
  if (!renderer || !camera || !el) return
  const width = el.clientWidth
  const height = el.clientHeight
  if (!width || !height) return
  renderer.setSize(width, height, false)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
}

function tick() {
  if (!renderer || !scene || !camera) return
  if (autoRotate.value) {
    azimuth += 0.0045
    applyCamera()
  }
  renderer.render(scene, camera)
  if (!rendered.value) {
    rendered.value = true
    host.value?.setAttribute('data-solid-ready', 'true')
    emit('ready')
  }
  frameId = requestAnimationFrame(tick)
}

onMounted(() => {
  const el = host.value
  if (!el) return

  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
  } catch (error) {
    // 无 WebGL（部分远程桌面 / 关闭硬件加速的浏览器）时降级为文字说明，不影响题解与步骤联动
    webglError.value = true
    host.value?.setAttribute('data-solid-error', 'webgl')
    console.warn('[SolidFigure] WebGL 初始化失败，已降级为提示：', error)
    return
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.domElement.className = 'sf__canvas'
  renderer.domElement.style.touchAction = 'none'
  renderer.domElement.style.cursor = 'grab'
  el.appendChild(renderer.domElement)

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(45, 1, 0.1, 500)
  scene.add(new THREE.HemisphereLight(0xffffff, 0xf0f2f8, 1.1))
  const dirLight = new THREE.DirectionalLight(0xffffff, 0.9)
  dirLight.position.set(4, 8, 6)
  scene.add(dirLight)

  group = new THREE.Group()
  scene.add(group)

  buildModel()
  resize()

  renderer.domElement.addEventListener('pointerdown', onPointerDown)
  renderer.domElement.addEventListener('pointermove', onPointerMove)
  renderer.domElement.addEventListener('pointerup', onPointerUp)
  renderer.domElement.addEventListener('pointercancel', onPointerUp)
  renderer.domElement.addEventListener('wheel', onWheel, { passive: false })
  renderer.domElement.addEventListener('dblclick', onDoubleClick)

  observer = new ResizeObserver(resize)
  observer.observe(el)

  frameId = requestAnimationFrame(tick)
})

watch(
  () => props.spec,
  () => buildModel(),
)
watch(
  () => props.activeStep,
  () => applyHighlight(),
)
onBeforeUnmount(() => {
  cancelAnimationFrame(frameId)
  observer?.disconnect()
  observer = null
  const canvas = renderer?.domElement
  if (canvas) {
    canvas.removeEventListener('pointerdown', onPointerDown)
    canvas.removeEventListener('pointermove', onPointerMove)
    canvas.removeEventListener('pointerup', onPointerUp)
    canvas.removeEventListener('pointercancel', onPointerUp)
    canvas.removeEventListener('wheel', onWheel)
    canvas.removeEventListener('dblclick', onDoubleClick)
  }
  clearModel()
  group?.clear()
  scene?.clear()
  renderer?.dispose()
  canvas?.remove()
  renderer = null
  scene = null
  camera = null
  group = null
  observer = null
})

defineExpose({ resetView, zoomBy, autoRotate })
</script>

<template>
  <figure class="sf">
    <div class="sf__stage">
      <div ref="host" class="sf__host" role="img" :aria-label="spec.caption || '三维解题模型'">
        <div v-if="webglError" class="sf__error">
          <p class="sf__error-title">三维模型暂不可用</p>
          <p class="sf__error-text">
            当前浏览器未能创建 WebGL 上下文，无法绘制可旋转的三维模型。请在支持 WebGL 的浏览器中打开，
            或参考左侧分步题解；二维模型与步骤联动不受影响。
          </p>
        </div>
      </div>
      <div v-if="!webglError" class="sf__tools">
        <button type="button" class="sf__tool" @click="resetView">重置视角</button>
        <button
          type="button"
          class="sf__tool"
          :class="{ 'sf__tool--on': autoRotate }"
          @click="autoRotate = !autoRotate"
        >
          {{ autoRotate ? '停止旋转' : '自动旋转' }}
        </button>
        <button type="button" class="sf__tool" @click="zoomBy(1 / 1.2)">放大</button>
        <button type="button" class="sf__tool" @click="zoomBy(1.2)">缩小</button>
      </div>
    </div>

    <figcaption class="sf__cap">
      <span v-if="spec.caption">{{ spec.caption }}</span>
      <span v-else class="sf__hint-text">按 JSON 描述渲染</span>
      <span class="sf__hint-text">拖拽旋转 · 滚轮缩放 · 双击复位</span>
    </figcaption>

    <ul v-if="spec.legend?.length" class="sf__legend">
      <li v-for="item in spec.legend" :key="item.text">
        <span class="sf__swatch" :style="{ background: item.color }"></span>{{ item.text }}
      </li>
    </ul>
  </figure>
</template>

<style scoped>
.sf {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-height: 0;
}

.sf__stage {
  position: relative;
  flex: 1;
  min-height: 260px;
  border: 1px solid var(--line);
  border-radius: 12px;
  background:
    radial-gradient(420px 260px at 78% 8%, rgba(63, 91, 255, 0.1), transparent 70%),
    linear-gradient(180deg, #fbfcff, #ffffff);
  overflow: hidden;
}

.sf__host {
  position: absolute;
  inset: 0;
}

.sf__host :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
}

.sf__error {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 20px 24px;
  text-align: center;
  background: repeating-linear-gradient(135deg, #fbfcff, #fbfcff 10px, #f6f7fc 10px, #f6f7fc 20px);
}

.sf__error-title {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink-2);
}

.sf__error-text {
  font-size: 12px;
  color: var(--muted);
  max-width: 340px;
  line-height: 1.7;
}

.sf__tools {
  position: absolute;
  right: 8px;
  bottom: 8px;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
  max-width: 70%;
}

.sf__tool {
  border: 1px solid var(--line);
  background: rgba(255, 255, 255, 0.9);
  color: var(--ink-2);
  border-radius: 999px;
  font-size: 11.5px;
  padding: 3px 10px;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}

.sf__tool:hover {
  border-color: #c9d1ff;
  color: var(--brand-deep);
}

.sf__tool--on {
  background: var(--brand-soft);
  border-color: transparent;
  color: var(--brand-deep);
  font-weight: 600;
}

.sf__cap {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 11.5px;
  color: var(--muted);
}

.sf__hint-text {
  color: #98a2b3;
}

.sf__legend {
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 6px 14px;
  margin: 0;
  padding: 0;
  font-size: 11.5px;
  color: var(--muted);
}

.sf__legend li {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.sf__swatch {
  width: 10px;
  height: 10px;
  border-radius: 3px;
  opacity: 0.75;
}
</style>
