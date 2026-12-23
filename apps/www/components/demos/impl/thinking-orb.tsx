'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useReducedMotion } from 'motion/react'

import { cn } from '@/registry/mayumi/lib/utils'

/**
 * ThinkingOrb —— 像素球：复刻 recent.design 的 Inception AI thinking states。
 *
 * 一张经纬棋盘格贴在真实球面上（正交投影），每个格子按球面坐标画成弧边四边形，
 * 越靠边缘越扁。格子大小随受光变化（半色调）：右前方受光侧格子铺满、
 * 背光侧缩成小点，这是原片「左小右大」的来源。
 * 八种状态各有自己的运动：自转、往复摆动、纵向翻滚、缩放脉冲、
 * 亮点游走、光带扫过等。切换状态时新球从 60% 弹出（与原片一致的硬切 + 放大）。
 * Canvas 2D 实现，每帧约 30 个多边形。
 */

export type ThinkingState
  = | 'thinking'
    | 'searching'
    | 'exploring'
    | 'deciding'
    | 'generating'
    | 'extracting'
    | 'accelerating'
    | 'defining'

export const THINKING_STATE_LABELS: Record<ThinkingState, string> = {
  thinking: 'Thinking',
  searching: 'Searching',
  exploring: 'Exploring',
  deciding: 'Deciding',
  generating: 'Generating',
  extracting: 'Extracting',
  accelerating: 'Accelerating',
  defining: 'Defining',
}

// 球面棋盘格：经向 14 格、纬向 7 格，每格约 25.7°，与原片格距一致
const LON_CELLS = 14
const LAT_CELLS = 7
const LON_STEP = (Math.PI * 2) / LON_CELLS
const LAT_STEP = Math.PI / LAT_CELLS
/** 每条边的细分段数：让边缘格子呈弧边梯形 */
const EDGE_SEGMENTS = 4
/** 视空间光源方向（x 右、y 上、z 朝向观者）：几乎从正右侧打来，略偏上 */
const LIGHT = normalize(0.95, 0.25, 0.45)
/** 状态切换时新球的起始缩放与放大时长 */
const ENTER_FROM = 0.6
const ENTER_MS = 320
/** 首次挂载的淡入时长 */
const MOUNT_FADE_MS = 160

/** 球的姿态：绕竖直轴自转 yaw、绕水平轴翻滚 pitch、整体缩放、格子填充率 */
interface Pose {
  yaw: number
  pitch: number
  scale: number
  fill: number
}

/** 着色时可用的格子信息：视空间法线（格心）、受光系数、稳定随机种子 */
interface CellSample {
  x: number
  y: number
  z: number
  lit: number
  seed: number
}

interface StateConfig {
  pose: (t: number) => Pose
  /** 返回格子亮度 0–1 */
  shade: (cell: CellSample, t: number) => number
}

const STATE_CONFIGS: Record<ThinkingState, StateConfig> = {
  // 慢速自转，个别格子随机暗下去又亮回来
  thinking: {
    pose: t => pose({ yaw: t * 0.12 }),
    shade: (c, t) => 1 - 0.72 * smoothstep(0.45, 1, Math.sin(t * (1.3 + c.seed * 1.4) + c.seed * 50)),
  },
  // 整体压暗，一颗亮点在球面上游走，经过的格子依次点亮
  searching: {
    pose: t => pose({ yaw: t * 0.08 }),
    shade: (c, t) => {
      const lon = Math.sin(t * 1.3) * 1.0
      const lat = Math.sin(t * 2.1 + 1.3) * 0.75
      const hx = Math.cos(lat) * Math.sin(lon)
      const hy = Math.sin(lat)
      const hz = Math.cos(lat) * Math.cos(lon)
      const glow = Math.exp(-(1 - (c.x * hx + c.y * hy + c.z * hz)) / 0.035)
      const base = 0.16 + 0.22 * c.lit
      return base + (1 - base) * glow
    },
  },
  // 全亮，匀速自转
  exploring: {
    pose: t => pose({ yaw: t * 0.4 }),
    shade: () => 1,
  },
  // 全亮，左右往复摆动：快速转过去、停住、再转回来
  deciding: {
    pose: (t) => {
      const { index, progress } = stepper(t, 0.95, 0.42)
      const swing = 0.44
      return pose({ yaw: ((index % 2 === 0
        ? progress
        : 1 - progress) - 0.5) * swing })
    },
    shade: () => 1,
  },
  // 全亮，纵向翻滚：一排排格子快速滚下去再弹回，翻滚时上下边缘压成横条
  generating: {
    pose: (t) => {
      const { index, progress } = stepper(t, 1.25, 0.6)
      const direction = index % 2 === 0
        ? 1
        : -1
      return pose({ yaw: t * 0.06, pitch: direction * 0.55 * Math.sin(Math.PI * progress) })
    },
    shade: () => 1,
  },
  // 缩放脉冲：收缩成密集小球，停顿后弹回
  extracting: {
    pose: (t) => {
      const p = t % 2.2
      const k
        = p < 0.8
          ? 0
          : p < 1.1
            ? easeInOutCubic((p - 0.8) / 0.3)
            : p < 1.9
              ? 1
              : 1 - easeInOutCubic((p - 1.9) / 0.3)
      return pose({ yaw: t * 0.15, scale: 1 - 0.42 * k, fill: 1 - 0.3 * k })
    },
    shade: () => 1,
  },
  // 一道光带从左向右加速扫过，过后留下渐暗的余辉
  accelerating: {
    pose: t => pose({ yaw: t * 0.2 }),
    shade: (c, t) => {
      const p = (t % 1.3) / 1.3
      const center = -1.25 + 2.7 * p * p * p
      const band = Math.exp(-((c.x - center) ** 2) / 0.1)
      const trail = c.x < center
        ? 0.32 * Math.exp(-(center - c.x) / 0.7)
        : 0
      return 0.18 + 0.12 * c.lit + 0.7 * band + trail
    },
  },
  // 全亮，格子缓慢呼吸：收成小方块再铺满
  defining: {
    pose: (t) => {
      const k = smoothstep(-0.6, 0.6, Math.sin(t * 2.4))
      return pose({ yaw: t * 0.05, scale: 0.94 + 0.06 * k, fill: 0.62 + 0.38 * k })
    },
    shade: () => 1,
  },
}

export interface ThinkingOrbProps {
  state: ThinkingState
  /** 球体直径（px），默认 88 */
  size?: number
  className?: string
}

export function ThinkingOrb({ state, size = 88, className }: ThinkingOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef(state)
  /** 当前状态的起始时间：状态内动画从 0 开始，同时驱动弹出放大 */
  const enterRef = useRef(0)
  const drawRef = useRef<((now: number) => void) | null>(null)
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    stateRef.current = state
    enterRef.current = performance.now()
    // reduced-motion 下不跑 rAF，状态变化时手动重绘一帧
    if (reducedMotion) {
      drawRef.current?.(enterRef.current)
    }
  }, [state, reducedMotion])

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) {
      return
    }
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 2)
    canvas.width = Math.round(size * dpr)
    canvas.height = Math.round(size * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const center = size / 2
    // 只显示球面正对观者的部分（见下方轮廓淡出），球半径放大让可见部分撑满画布
    const baseRadius = size * 0.5
    const mountAt = performance.now()
    let raf = 0

    const render = (now: number) => {
      const config = STATE_CONFIGS[stateRef.current]
      const elapsed = Math.max(0, now - enterRef.current)
      const t = reducedMotion
        ? 0
        : elapsed / 1000
      const enter = reducedMotion
        ? 1
        : ENTER_FROM + (1 - ENTER_FROM) * easeInOutCubic(elapsed / ENTER_MS)
      const mountAlpha = reducedMotion
        ? 1
        : smoothstep(0, MOUNT_FADE_MS, now - mountAt)
      const { yaw, pitch, scale, fill } = config.pose(t)
      const radius = baseRadius * scale * enter
      const cosP = Math.cos(pitch)
      const sinP = Math.sin(pitch)

      // 球面坐标 → 视空间：先绕 Y 轴（经度偏移），再绕 X 轴翻滚
      const toView = (lon: number, lat: number, out: number[]) => {
        const cl = Math.cos(lat)
        const x = cl * Math.sin(lon)
        const y0 = Math.sin(lat)
        const z0 = cl * Math.cos(lon)
        out[0] = x
        out[1] = y0 * cosP - z0 * sinP
        out[2] = y0 * sinP + z0 * cosP
      }
      const v = [0, 0, 0]
      const moveOrLine = (lon: number, lat: number, first: boolean) => {
        toView(lon, lat, v)
        let [x, y] = v
        // 跨过轮廓线的顶点贴到球的边缘上，避免背面顶点翻折回来
        if (v[2] < 0) {
          const r = Math.hypot(x, y) || 1
          x /= r
          y /= r
        }
        const sx = center + x * radius
        const sy = center - y * radius
        if (first) {
          ctx.moveTo(sx, sy)
        }
        else {
          ctx.lineTo(sx, sy)
        }
      }

      ctx.clearRect(0, 0, size, size)
      // 跳过两极的一圈：极点处格子会汇成「迪斯科球」式的扇形，原片没有
      for (let j = 1; j < LAT_CELLS - 1; j++) {
        for (let i = 0; i < LON_CELLS; i++) {
          // 棋盘格：只画一半的格子
          if ((i + j) % 2 === 1) {
            continue
          }
          const lonC = (i + 0.5) * LON_STEP + yaw
          const latC = -Math.PI / 2 + (j + 0.5) * LAT_STEP
          toView(lonC, latC, v)
          const [cx, cy, cz] = v
          if (cz < 0.25) {
            continue
          }
          const light = cx * LIGHT[0] + cy * LIGHT[1] + cz * LIGHT[2]
          const lit = smoothstep(-0.6, 0.95, light)
          const seedRaw = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453
          const seed = seedRaw - Math.floor(seedRaw)
          const shade = config.shade({ x: cx, y: cy, z: cz, lit, seed }, t)
          // 原片最外圈格子只到半径的 ~85%：靠近轮廓的格子提前收缩并淡出，
          // 转动时在这里缩成小点渐隐渐现，而不是留下细长的月牙
          const rim = smoothstep(0.25, 0.55, cz)
          const alpha = Math.min(1, Math.max(0, shade)) * Math.sqrt(rim) * mountAlpha
          if (alpha < 0.02) {
            continue
          }
          // 半色调：受光侧格子铺满，背光侧收成小点
          const cellFill = (0.22 + 0.68 * lit) * fill * (0.3 + 0.7 * rim)
          const hLon = (LON_STEP / 2) * cellFill
          const hLat = (LAT_STEP / 2) * cellFill
          const lon0 = lonC - hLon
          const lon1 = lonC + hLon
          const lat0 = latC - hLat
          const lat1 = latC + hLat

          ctx.beginPath()
          for (let s = 0; s <= EDGE_SEGMENTS; s++) {
            moveOrLine(lon0 + ((lon1 - lon0) * s) / EDGE_SEGMENTS, lat0, s === 0)
          }
          for (let s = 1; s <= EDGE_SEGMENTS; s++) {
            moveOrLine(lon1, lat0 + ((lat1 - lat0) * s) / EDGE_SEGMENTS, false)
          }
          for (let s = 1; s <= EDGE_SEGMENTS; s++) {
            moveOrLine(lon1 - ((lon1 - lon0) * s) / EDGE_SEGMENTS, lat1, false)
          }
          for (let s = 1; s < EDGE_SEGMENTS; s++) {
            moveOrLine(lon0, lat1 - ((lat1 - lat0) * s) / EDGE_SEGMENTS, false)
          }
          ctx.closePath()
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`
          ctx.fill()
        }
      }
    }
    drawRef.current = render

    if (reducedMotion) {
      render(performance.now())
    }
    else {
      const loop = (now: number) => {
        // 后台标签页不绘制，保持轻量 rAF 即可
        if (!document.hidden) {
          render(now)
        }
        raf = requestAnimationFrame(loop)
      }
      raf = requestAnimationFrame(loop)
    }
    return () => {
      cancelAnimationFrame(raf)
      drawRef.current = null
    }
  }, [size, reducedMotion])

  return (
    <canvas
      ref={canvasRef}
      className={cn('block', className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={THINKING_STATE_LABELS[state]}
    />
  )
}

function pose(partial: Partial<Pose>): Pose {
  return {
    yaw: 0,
    pitch: 0,
    scale: 1,
    fill: 1,
    ...partial,
  }
}

function normalize(x: number, y: number, z: number): [number, number, number] {
  const length = Math.hypot(x, y, z)
  return [x / length, y / length, z / length]
}

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value))
}

function smoothstep(edge0: number, edge1: number, value: number) {
  const k = clamp01((value - edge0) / (edge1 - edge0))
  return k * k * (3 - 2 * k)
}

function easeInOutCubic(value: number) {
  const k = clamp01(value)
  return k < 0.5
    ? 4 * k * k * k
    : 1 - (-2 * k + 2) ** 3 / 2
}

/** 步进运动：每 period 秒用 duration 秒缓动完成一步，其余时间停住 */
function stepper(t: number, period: number, duration: number) {
  const index = Math.floor(t / period)
  return {
    index,
    progress: easeInOutCubic((t - index * period) / duration),
  }
}

export const THINKING_LOADER_STATES: ThinkingState[] = [
  'thinking',
  'searching',
  'exploring',
  'deciding',
  'generating',
  'extracting',
  'accelerating',
  'defining',
]

/** 标签擦除退场的时长：退场结束后球才硬切到新状态（与原片节奏一致） */
const LABEL_OUT_MS = 200
const LABEL_IN_MS = 420

const LABEL_KEYFRAMES = `
@keyframes thinking-label-in {
  from { opacity: 0; transform: translateY(6px); filter: blur(4px); -webkit-mask-position: 100% 0; mask-position: 100% 0; }
  to { opacity: 1; transform: none; filter: blur(0); -webkit-mask-position: 0 0; mask-position: 0 0; }
}
@keyframes thinking-label-out {
  from { -webkit-mask-position: 100% 0; mask-position: 100% 0; }
  to { -webkit-mask-position: 0 0; mask-position: 0 0; }
}
@keyframes thinking-label-fade { from { opacity: 0; } to { opacity: 1; } }
`

/** 从左向右擦除的遮罩：300% 宽的渐变在标签上平移，过渡带落在中间三分之一 */
function wipeMask(gradient: string): CSSProperties {
  return {
    WebkitMaskImage: gradient,
    maskImage: gradient,
    WebkitMaskSize: '300% 100%',
    maskSize: '300% 100%',
    WebkitMaskRepeat: 'no-repeat',
    maskRepeat: 'no-repeat',
  }
}
const LABEL_IN_STYLE: CSSProperties = {
  ...wipeMask('linear-gradient(90deg, #000 33.4%, transparent 66.6%)'),
  animation: `thinking-label-in ${LABEL_IN_MS}ms cubic-bezier(0.2, 0.8, 0.2, 1) both`,
}
const LABEL_OUT_STYLE: CSSProperties = {
  ...wipeMask('linear-gradient(90deg, transparent 33.4%, #000 66.6%)'),
  animation: `thinking-label-out ${LABEL_OUT_MS}ms cubic-bezier(0.4, 0, 1, 1) forwards`,
}

export interface ThinkingLoaderProps {
  /** 受控状态；传入后停止自动轮播，切换时同样播放过渡 */
  state?: ThinkingState
  /** 自动轮播时每个状态的停留时长（ms），默认 1400 */
  interval?: number
  /** 球体直径（px），默认 88 */
  size?: number
  className?: string
}

/**
 * ThinkingLoader —— 单球 + 标签的 AI 思考 loading 指示器。
 * 默认按 thinking → searching → … → defining 循环；传入 state 则受控。
 * 切换节奏照搬原片：旧标签先从左向右擦除，随后球硬切到新状态并从 60% 弹出，
 * 新标签带模糊和上移从左向右擦入。
 */
export function ThinkingLoader({ state, interval = 1400, size = 88, className }: ThinkingLoaderProps) {
  const reducedMotion = useReducedMotion()
  const [autoIndex, setAutoIndex] = useState(0)
  const target = state ?? THINKING_LOADER_STATES[autoIndex]
  const [shown, setShown] = useState(target)
  const leaving = target !== shown

  useEffect(() => {
    if (state) {
      return
    }
    const timer = setInterval(() => {
      setAutoIndex(i => (i + 1) % THINKING_LOADER_STATES.length)
    }, interval)
    return () => clearInterval(timer)
  }, [state, interval])

  // 标签退场结束后再切换球和标签；退场中途目标再变，计时重来
  useEffect(() => {
    if (!leaving) {
      return
    }
    const timer = setTimeout(() => setShown(target), reducedMotion ? 0 : LABEL_OUT_MS)
    return () => clearTimeout(timer)
  }, [leaving, target, reducedMotion])

  const labelStyle = reducedMotion
    ? { animation: 'thinking-label-fade 200ms ease-out both' }
    : leaving
      ? LABEL_OUT_STYLE
      : LABEL_IN_STYLE

  return (
    <div className={cn('flex flex-col items-center gap-3', className)}>
      <style>{LABEL_KEYFRAMES}</style>
      <ThinkingOrb state={shown} size={size} />
      <span key={shown} className="text-ui text-fg-secondary" style={labelStyle}>
        {THINKING_STATE_LABELS[shown]}
        …
      </span>
    </div>
  )
}
