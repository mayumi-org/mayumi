"use client"

import { useReducedMotion } from "motion/react"
import { type PointerEvent, type ReactNode, useRef, useState } from "react"

import { cn } from "@/registry/mayumi/lib/utils"

/**
 * ClickRipple —— 点击波纹容器。
 *
 * 点击（pointerdown）时在点击位置生成一圈彩虹光波：中心亮色环 +
 * 模糊彩虹光晕，从点击点扩散并淡出。与 AIFill 同系的配色，
 * 支持多次点击叠加、任意内容包裹。
 */
const clickRippleStyles = `
.click-ripple {
  position: absolute;
  width: 24px;
  height: 24px;
  border-radius: 9999px;
  pointer-events: none;
  transform: translate(-50%, -50%) scale(0);
  background: radial-gradient(circle, rgba(232, 121, 249, 0.55), rgba(103, 232, 249, 0.35) 45%, rgba(251, 191, 36, 0.18) 70%, transparent 78%);
  filter: blur(6px);
  animation: click-ripple 650ms var(--ease-out) forwards;
}
/* 中心的亮色细环：波纹的「形」 */
.click-ripple::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: 9999px;
  border: 2px solid rgba(255, 255, 255, 0.55);
}
@keyframes click-ripple {
  0% { transform: translate(-50%, -50%) scale(0); opacity: 0.95; }
  100% { transform: translate(-50%, -50%) scale(16); opacity: 0; }
}
`

interface Ripple {
  id: number
  x: number
  y: number
}

export interface ClickRippleProps {
  children: ReactNode
  /** 单次波纹时长（ms），默认 650 */
  duration?: number
  className?: string
}

export function ClickRipple({ children, duration = 650, className }: ClickRippleProps) {
  const [ripples, setRipples] = useState<Ripple[]>([])
  const idRef = useRef(0)
  const reducedMotion = useReducedMotion()

  function spawn(event: PointerEvent<HTMLDivElement>) {
    if (reducedMotion) {
      return
    }
    const rect = event.currentTarget.getBoundingClientRect()
    const id = ++idRef.current
    const ripple = { id, x: event.clientX - rect.left, y: event.clientY - rect.top }
    setRipples((current) => [...current, ripple])
    setTimeout(() => {
      setRipples((current) => current.filter((r) => r.id !== id))
    }, duration)
  }

  return (
    <div className={cn("relative overflow-hidden", className)} onPointerDown={spawn}>
      <style>{clickRippleStyles}</style>
      {children}
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          className="click-ripple"
          style={{ left: ripple.x, top: ripple.y, animationDuration: `${duration}ms` }}
        />
      ))}
    </div>
  )
}
