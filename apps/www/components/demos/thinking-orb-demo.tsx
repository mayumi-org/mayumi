'use client'

import { useState } from 'react'

import {
  ThinkingLoader,
  ThinkingOrb,
  THINKING_LOADER_STATES,
  THINKING_STATE_LABELS,
  type ThinkingState,
} from './impl/thinking-orb'
import { cn } from '@/registry/mayumi/lib/utils'

export function ThinkingOrbDemo() {
  // null = 自动轮播；点选某个状态后大球锁定到该状态，再点一次恢复轮播
  const [selected, setSelected] = useState<ThinkingState | null>(null)

  return (
    <div className="flex flex-col items-center gap-12">
      <ThinkingLoader state={selected ?? undefined} size={120} />

      {/* 八态全览：点选切换上方大球 */}
      <div className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        {THINKING_LOADER_STATES.map((state) => {
          const active = selected === state
          return (
            <button
              key={state}
              type="button"
              aria-pressed={active}
              onClick={() => setSelected(active ? null : state)}
              className={cn(
                'flex cursor-pointer flex-col items-center gap-3 rounded-lg px-3 py-3 transition-opacity duration-200 ease-out',
                selected && !active
                  ? 'opacity-40 hover:opacity-80'
                  : 'opacity-100',
              )}
            >
              <ThinkingOrb state={state} />
              <span className="text-ui text-fg-secondary">{THINKING_STATE_LABELS[state]}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
