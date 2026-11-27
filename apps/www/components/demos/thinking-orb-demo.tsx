"use client"

import { ThinkingLoader, ThinkingOrb, THINKING_STATE_LABELS, type ThinkingState } from "@/registry/mayumi/ui/thinking-orb"

const STATES: ThinkingState[] = [
  "thinking",
  "searching",
  "exploring",
  "deciding",
  "generating",
  "extracting",
  "accelerating",
  "defining",
]

export function ThinkingOrbDemo() {
  return (
    <div className="flex flex-col items-center gap-12">
      {/* 单球轮播的 loading 指示器 */}
      <ThinkingLoader />

      {/* 八态全览 */}
      <div className="grid grid-cols-2 gap-x-10 gap-y-8 sm:grid-cols-4">
        {STATES.map((state) => (
          <div key={state} className="flex flex-col items-center gap-3">
            <ThinkingOrb state={state} />
            <span className="text-ui text-fg-secondary">{THINKING_STATE_LABELS[state]}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
