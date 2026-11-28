"use client"

import { useEffect, useRef, useState } from "react"
import { useReducedMotion } from "motion/react"

import { cn } from "@/registry/mayumi/lib/utils"

/**
 * ThinkingOrb —— 像素球：复刻 recent.design 的 Inception AI thinking states。
 *
 * 方形像素按棋盘格排布成球，亮度随噪声闪烁，不同思考状态有不同的
 * 受光方向（左亮/右亮/中央）、闪烁速度、球体大小和运动节奏。
 * Canvas 2D 实现，每帧约 100 个方块，开销极小。
 */

export type ThinkingState =
  | "thinking"
  | "searching"
  | "exploring"
  | "deciding"
  | "generating"
  | "extracting"
  | "accelerating"
  | "defining"

export const THINKING_STATE_LABELS: Record<ThinkingState, string> = {
  thinking: "Thinking",
  searching: "Searching",
  exploring: "Exploring",
  deciding: "Deciding",
  generating: "Generating",
  extracting: "Extracting",
  accelerating: "Accelerating",
  defining: "Defining",
}

interface StateConfig {
  /** 球体缩放（相对基准半径） */
  scale: number
  /** 闪烁速度 */
  speed: number
  /** 整体亮度 0–1 */
  brightness: number
  /** 自转角速度（rad/s，speed=1 时） */
  rotate: number
  /** 受光包络：返回该像素的亮度系数 0–1（x, y 为球心归一化坐标 -1..1，t 为秒） */
  envelope: (x: number, y: number, t: number) => number
}

const STATE_CONFIGS: Record<ThinkingState, StateConfig> = {
  // 右侧受光，缓慢闪烁
  thinking: {
    rotate: 0.3,
    scale: 1,
    speed: 1.1,
    brightness: 1,
    envelope: (x) => 0.25 + 0.75 * ((x + 1) / 2),
  },
  // 整体偏暗，一道扫描亮带来回扫过
  searching: {
    rotate: 0.2,
    scale: 1,
    speed: 1.4,
    brightness: 0.55,
    envelope: (x, _y, t) => {
      const center = Math.sin(t * 1.2) * 0.9
      return 0.2 + 0.8 * Math.exp(-((x - center) ** 2) / 0.08)
    },
  },
  // 全亮，活跃闪烁
  exploring: {
    rotate: 0.35,
    scale: 1,
    speed: 2,
    brightness: 1,
    envelope: () => 1,
  },
  // 右侧受光，节奏更果断（快起慢停）
  deciding: {
    rotate: 0.25,
    scale: 1,
    speed: 1.6,
    brightness: 1,
    envelope: (x) => 0.2 + 0.8 * ((x + 1) / 2) ** 1.6,
  },
  // 左侧受光，像素向左汇拢的感觉
  generating: {
    rotate: 0.3,
    scale: 1,
    speed: 1.5,
    brightness: 1,
    envelope: (x) => 0.25 + 0.75 * (1 - (x + 1) / 2),
  },
  // 小球、密集快闪
  extracting: {
    rotate: 0.45,
    scale: 0.72,
    speed: 2.6,
    brightness: 1,
    envelope: () => 1,
  },
  // 中央受光，高速闪烁
  accelerating: {
    rotate: 0.7,
    scale: 1,
    speed: 3.2,
    brightness: 1,
    envelope: (x, y) => 0.25 + 0.75 * Math.exp(-(x * x + y * y) / 0.35),
  },
  // 均匀棋盘，几乎稳定
  defining: {
    rotate: 0.2,
    scale: 1,
    speed: 0.5,
    brightness: 0.9,
    envelope: () => 1,
  },
}

export interface ThinkingOrbProps {
  state: ThinkingState
  /** 球体直径（px），默认 88 */
  size?: number
  className?: string
}export function ThinkingOrb({ state, size = 88, className }: ThinkingOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  }, [state])
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext("2d")
    if (!canvas || !ctx) {
      return
    }
    const dpr = Math.min(globalThis.devicePixelRatio || 1, 2)
    canvas.width = Math.round(size * dpr)
    canvas.height = Math.round(size * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    // 原片的格子很稀疏：直径方向只有 ~5 格，且约四成格子留空
    const cell = size / 7 // 格距（含间隙）
    const block = cell - 3 // 实际方块边长
    const center = size / 2
    const baseRadius = size * 0.46
    const start = performance.now()
    let raf = 0

    const render = (now: number) => {
      const config = STATE_CONFIGS[stateRef.current]
      const t = reducedMotion ? 0 : ((now - start) / 1000) * config.speed
      const radius = baseRadius * config.scale
      ctx.clearRect(0, 0, size, size)

      // 球体自转：格点绕球心旋转，亮度纹理随球面一起转动
      const angle = t * config.rotate
      const cosA = Math.cos(angle)
      const sinA = Math.sin(angle)

      const gridRadius = Math.ceil(radius / cell)
      for (let gy = -gridRadius; gy <= gridRadius; gy++) {
        for (let gx = -gridRadius; gx <= gridRadius; gx++) {
          const px = gx * cell
          const py = gy * cell
          // 只保留球心距离在半径内的格子
          if (Math.hypot(px, py) > radius) {
            continue
          }
          const nx = px / radius
          const ny = py / radius
          // 球面深度：中央 z=1，边缘 z→0（正交投影的球面）
          const z = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny))
          const seedRaw = Math.sin(gx * 12.9898 + gy * 78.233) * 43758.5453
          const seed = seedRaw - Math.floor(seedRaw)
          // 稀疏占位：约四分之三格子有像素
          if (seed > 0.78) {
            continue
          }
          // 绕竖直轴（Y 轴）做 3D 旋转：右侧像素向前绕到中央再转入背面，
          // 而不是平面打转。亮度纹理随球面一起转（受光区随纹理移动）
          const rx0 = nx * cosA + z * sinA
          const rz = z * cosA - nx * sinA
          // 背面像素不剔除，只大幅压暗：透过稀疏格子的缝隙隐约可见，球体不会「空帧」
          const backface = rz < 0.05
          // 去相关的亮度闪烁：位置哈希 + 时间正弦
          const twinkle = 0.72 + 0.28 * Math.sin(seed * 6.28318 + t * 2.4)
          const alpha = Math.min(
            1,
            config.envelope(nx, ny, t) * twinkle * config.brightness * (0.55 + 0.45 * Math.abs(rz)) * 1.6 * (backface ? 0.22 : 1),
          )
          if (alpha < 0.02) {
            continue
          }
          // 边缘方块更小、轻微倾斜——读作球面而不是平面网格
          const size2 = (block + 1.5) * (0.5 + 0.5 * Math.abs(rz))
          ctx.save()
          ctx.translate(center + rx0 * radius, center + ny * radius)
          ctx.rotate(rx0 * 0.35)
          ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`
          ctx.fillRect(-size2 / 2, -size2 / 2, size2, size2)
          ctx.restore()
        }
      }
    }

    if (reducedMotion) {
      render(start)
    } else {
      const loop = (now: number) => {
        // 后台标签页不绘制，保持轻量 rAF 即可
        if (!document.hidden) {
          render(now)
        }
        raf = requestAnimationFrame(loop)
      }
      raf = requestAnimationFrame(loop)
    }
    return () => cancelAnimationFrame(raf)
  }, [size, reducedMotion])

  return (
    <canvas
      ref={canvasRef}
      className={cn("block", className)}
      style={{ width: size, height: size }}
      role="img"
      aria-label={THINKING_STATE_LABELS[state]}
    />
  )
}


const LOADER_STATES: ThinkingState[] = [
  "thinking",
  "searching",
  "exploring",
  "deciding",
  "generating",
  "extracting",
  "accelerating",
  "defining",
]

export interface ThinkingLoaderProps {
  /** 每个状态的停留时长（ms），默认 1400 */
  interval?: number
  /** 球体直径（px），默认 88 */
  size?: number
  className?: string
}

/**
 * ThinkingLoader —— 单球轮播的 AI 思考 loading 指示器。
 * 按 thinking → searching → … → defining 的顺序循环切换状态，
 * 状态间 300ms 交叉淡化（旧球淡出、新球淡入），循环回第一态也平滑。
 * 标签随状态淡出淡入。
 */
export function ThinkingLoader({ interval = 1400, size = 88, className }: ThinkingLoaderProps) {
  const [index, setIndex] = useState(0)
  const [prevIndex, setPrevIndex] = useState<number | null>(null)
  const state = LOADER_STATES[index]

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % LOADER_STATES.length)
    }, interval)
    return () => clearInterval(timer)
  }, [interval])

  // 记录上一次的状态索引（渲染期调整，state updater 保持纯净）
  const [lastSeen, setLastSeen] = useState(index)
  if (index !== lastSeen) {
    setPrevIndex(lastSeen)
    setLastSeen(index)
  }

  // 淡出完成后移除旧球
  useEffect(() => {
    if (prevIndex === null) {
      return
    }
    const timer = setTimeout(() => setPrevIndex(null), 360)
    return () => clearTimeout(timer)
  }, [prevIndex])

  return (
    <div className={cn("flex flex-col items-center gap-3", className)}>
      <style>{`
        @keyframes thinking-loader-in { from { opacity: 0; } to { opacity: 1; } }
        @keyframes thinking-loader-out { from { opacity: 1; } to { opacity: 0; } }
      `}</style>
      <div className="relative" style={{ width: size, height: size }}>
        <div key={index} style={{ animation: "thinking-loader-in 300ms ease-out both" }}>
          <ThinkingOrb state={state} size={size} />
        </div>
        {prevIndex !== null && (
          <div
            key={`prev-${prevIndex}`}
            className="absolute inset-0"
            style={{ animation: "thinking-loader-out 300ms ease-out forwards" }}
          >
            <ThinkingOrb state={LOADER_STATES[prevIndex]} size={size} />
          </div>
        )}
      </div>
      <span key={state} className="animate-[mayumi-print-in_240ms_ease-out] text-ui text-fg-secondary">
        {THINKING_STATE_LABELS[state]}…
      </span>
    </div>
  )
}
