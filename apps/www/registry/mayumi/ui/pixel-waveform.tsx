'use client'

import { useEffect, useRef } from 'react'
import { useReducedMotion } from 'motion/react'

import { cn } from '@/registry/mayumi/lib/utils'

/**
 * PixelWaveform —— 像素均衡器波形带（Canvas 2D）。
 *
 * 复刻 recent.design 的 Voice UI Library 效果：方形像素点按列堆叠成声纹，
 * 色相沿 x 轴彩虹分布并随状态整体漂移；列顶像素更亮（高光），
 * 高振幅列偶尔向上飘出粒子。listening / thinking / speaking / idle
 * 四态对应不同色相范围、振幅和带宽。
 *
 * 不需要 WebGL：每帧 ~800 个矩形的 2D 绘制足够便宜。
 */

export type VoiceWaveState = 'idle' | 'listening' | 'thinking' | 'speaking'

interface StateStyle {
  /** 色相起点与跨度（沿 x 轴） */
  hueStart: number
  hueRange: number
  /** 振幅倍率 0–1 */
  amplitude: number
  /** 动画速度倍率 */
  speed: number
  /** 带宽占容器宽度的比例（居中收缩） */
  spread: number
  /** 高亮粒子 */
  particles: boolean
}

const STATE_STYLES: Record<VoiceWaveState, StateStyle> = {
  idle: {
    hueStart: 185,
    hueRange: 40,
    amplitude: 0.14,
    speed: 0.35,
    spread: 1,
    particles: false,
  },
  listening: {
    hueStart: 0,
    hueRange: 300,
    amplitude: 1,
    speed: 1,
    spread: 1,
    particles: true,
  },
  thinking: {
    hueStart: 130,
    hueRange: 180,
    amplitude: 0.45,
    speed: 0.55,
    spread: 0.55,
    particles: false,
  },
  speaking: {
    hueStart: 165,
    hueRange: 60,
    amplitude: 0.6,
    speed: 0.8,
    spread: 1,
    particles: false,
  },
}

interface Particle {
  x: number
  y: number
  hue: number
  alpha: number
  vy: number
}

export interface PixelWaveformProps {
  state: VoiceWaveState
  /** 波形带高度（px），默认 64 */
  height?: number
  /**
   * 可选：Web Audio AnalyserNode。传入且 state=listening 时，
   * 列振幅来自实时麦克风频谱；未传入时回退合成波形。
   */
  analyser?: AnalyserNode | null
  className?: string
}

export function PixelWaveform({ state, height = 64, analyser = null, className }: PixelWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef(state)
  useEffect(() => {
    stateRef.current = state
  }, [state])
  const analyserRef = useRef(analyser)
  useEffect(() => {
    analyserRef.current = analyser
  }, [analyser])
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) {
      return
    }
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      return
    }

    const CELL = 5 // 像素边长 4px + 1px 间隙
    const PIXEL = 4
    let width = 0
    let raf = 0
    const particles: Particle[] = []
    // 实时频谱缓冲（仅在传入 analyser 时使用）
    let freq: Uint8Array<ArrayBuffer> | null = null

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(globalThis.devicePixelRatio || 1, 2)
      width = rect.width
      canvas.width = Math.round(rect.width * dpr)
      canvas.height = Math.round(rect.height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    resize()

    const start = performance.now()

    const render = (now: number) => {
      raf = requestAnimationFrame(render)
      const style = STATE_STYLES[stateRef.current]
      const t = reducedMotion
        ? 0
        : ((now - start) / 1000) * style.speed
      const h = canvas.height / (Math.min(globalThis.devicePixelRatio || 1, 2))
      ctx.clearRect(0, 0, width, h)

      const bandWidth = width * style.spread
      const originX = (width - bandWidth) / 2
      const cols = Math.max(1, Math.floor(bandWidth / CELL))
      const maxRows = Math.floor(h / CELL)

      // 实时音频：listening（麦克风输入）或 speaking（VoicePlayer 播放）且已接入 analyser 时读取频谱
      const node = analyserRef.current
      const live
        = node !== null && (stateRef.current === 'listening' || stateRef.current === 'speaking')
      if (live) {
        if (!freq || freq.length !== node.frequencyBinCount) {
          freq = new Uint8Array(new ArrayBuffer(node.frequencyBinCount))
        }
        node.getByteFrequencyData(freq)
      }

      // 状态切换时色相缓慢漂移，波形整体像「活的」
      const hueDrift = Math.sin(t * 0.4) * 12

      for (let col = 0; col < cols; col++) {
        const nx = col / cols // 归一化位置 0–1
        // 多频正弦叠加出平滑的伪随机振幅
        const wave
          = Math.sin(nx * 9.2 + t * 2.3) * 0.45 + Math.sin(nx * 17.7 - t * 1.6) * 0.3 + Math.sin(nx * 4.1 + t * 3.1) * 0.25
        // listening 时中部更活跃（高斯包络）
        const envelope = stateRef.current === 'listening'
          ? Math.exp(-((nx - 0.5) ** 2) / (2 * 0.2 ** 2)) * 0.5 + 0.5
          : 1
        let amp: number
        if (live && freq) {
          // 真实频谱：语音能量集中在低频，取前 1/3 频段映射到列，适度增益
          const bin = Math.min(freq.length - 1, Math.floor((nx * freq.length) / 3))
          amp = Math.max(0.06, (freq[bin] / 255) * 1.4)
        }
        else {
          amp = Math.max(0.06, (0.5 + 0.5 * wave) * style.amplitude * envelope)
        }
        const rows = Math.max(1, Math.round(amp * maxRows))
        const hue = (style.hueStart + nx * style.hueRange + hueDrift + 360) % 360

        for (let row = 0; row < rows; row++) {
          const isTop = row === rows - 1
          // 列顶高光，底部像素压低亮度形成纵深
          const lightness = isTop
            ? 78
            : 48 + (row / Math.max(1, rows)) * 14
          const alpha = isTop
            ? 0.95
            : 0.55 + (row / Math.max(1, rows)) * 0.3
          ctx.fillStyle = `hsl(${hue} 85% ${lightness}% / ${alpha})`
          ctx.fillRect(originX + col * CELL, h - (row + 1) * CELL, PIXEL, PIXEL)
        }

        // 高振幅列顶部偶尔飘出粒子
        if (style.particles && !reducedMotion && amp > 0.62 && Math.random() < 0.02 && particles.length < 24) {
          particles.push({
            x: originX + col * CELL,
            y: h - rows * CELL - 2,
            hue,
            alpha: 0.9,
            vy: 22 + Math.random() * 18,
          })
        }
      }

      // 粒子上浮并淡出
      const dt = 1 / 60
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.y -= p.vy * dt
        p.alpha -= dt * 1.1
        if (p.alpha <= 0) {
          particles.splice(i, 1)
          continue
        }
        ctx.fillStyle = `hsl(${p.hue} 90% 72% / ${p.alpha})`
        ctx.fillRect(p.x, p.y, PIXEL, PIXEL)
      }
    }

    if (reducedMotion) {
      render(start)
      cancelAnimationFrame(raf)
    }
    else {
      raf = requestAnimationFrame(render)
    }

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [height, reducedMotion])

  return (
    <canvas
      ref={canvasRef}
      className={cn('block w-full', className)}
      style={{ height }}
      role="img"
      aria-label={`voice waveform: ${state}`}
    />
  )
}
