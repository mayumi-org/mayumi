'use client'

import { Check, Mic, Plus, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { cn } from '@/registry/mayumi/lib/utils'
import { PixelWaveform, type VoiceWaveState } from '@/registry/mayumi/ui/pixel-waveform'

/**
 * Voice Input —— 复刻 recent.design 的 Voice UI Library 语音输入卡。
 * 流程：idle（Ask me anything）→ 点 mic → listening → thinking → 回答卡片。
 * 底部是 PixelWaveform 像素均衡器，色相随状态切换。
 */
type Phase = 'idle' | 'listening' | 'thinking' | 'answer'

const LISTENING_MS = 2600
const THINKING_MS = 2000

const STATE_TEXT: Record<Phase, string> = {
  idle: 'Ask me anything…',
  listening: 'Listening…',
  thinking: 'Thinking…',
  answer: '',
}

export function VoiceInputDemo() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const micRef = useRef<{ stream: MediaStream, ctx: AudioContext } | null>(null)

  function stopMic() {
    setAnalyser(null)
    micRef.current?.stream.getTracks().forEach(t => t.stop())
    micRef.current?.ctx.close().catch(() => {})
    micRef.current = null
  }

  useEffect(() => {
    return () => {
      for (const t of timers.current) {
        clearTimeout(t)
      }
      stopMic()
    }
  }, [])

  async function listen() {
    setPhase('listening')
    timers.current.push(
      setTimeout(() => {
        stopMic()
        setPhase('thinking')
      }, LISTENING_MS),
    )
    timers.current.push(setTimeout(() => setPhase('answer'), LISTENING_MS + THINKING_MS))

    // 真实麦克风：listening 期间波形跟随真实声音；无权限/无设备时回退合成波形
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const ctx = new AudioContext()
      const source = ctx.createMediaStreamSource(stream)
      const node = ctx.createAnalyser()
      node.fftSize = 256
      node.smoothingTimeConstant = 0.75
      source.connect(node)
      micRef.current = { stream, ctx }
      setAnalyser(node)
    }
    catch {
      // 用户拒绝或没有麦克风：什么都不用做，合成波形继续
    }
  }

  function reset() {
    for (const t of timers.current) {
      clearTimeout(t)
    }
    timers.current = []
    stopMic()
    setPhase('idle')
  }

  const waveState: VoiceWaveState = phase === 'answer'
    ? 'speaking'
    : phase

  return (
    <div className="w-[420px] max-w-full">
      <div className="relative overflow-hidden rounded-[28px] bg-[#1c1c1e] shadow-[0_16px_48px_rgba(0,0,0,0.4)]">
        <div className="px-5 pt-5 pb-2">
          <p
            className={cn(
              'min-h-10 text-[17px] leading-snug transition-colors duration-300',
              phase === 'answer'
                ? 'font-medium text-white/90'
                : 'text-white/40',
            )}
          >
            {phase === 'answer'
              ? 'Set a timer for ten minutes and remind'
              : STATE_TEXT[phase]}
          </p>
        </div>

        <div className="flex items-center justify-between px-4 py-3">
          {phase === 'answer'
            ? (
                <span className="flex items-center gap-1 rounded-full bg-white/8 px-3 py-1.5 text-[13px] text-white/70">
                  Agent
                  <Check aria-hidden="true" className="size-3.5 text-emerald-400" />
                </span>
              )
            : (
                <button
                  type="button"
                  aria-label="Add context"
                  className="flex size-10 items-center justify-center rounded-full bg-white/6 text-white/70 transition-colors hover:bg-white/12 hover:text-white"
                >
                  <Plus aria-hidden="true" className="size-4" />
                </button>
              )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              aria-label={phase === 'idle'
                ? 'Start listening'
                : 'Listening'}
              onClick={phase === 'idle'
                ? listen
                : undefined}
              className={cn(
                'flex size-10 items-center justify-center rounded-full text-white/70 transition-all duration-200',
                phase === 'listening'
                  ? 'bg-white text-[#1c1c1e] shadow-[0_0_0_4px_rgba(255,255,255,0.12)]'
                  : 'bg-white/6 hover:bg-white/12 hover:text-white',
              )}
            >
              <Mic aria-hidden="true" className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Close"
              onClick={reset}
              className="flex size-10 items-center justify-center rounded-full bg-white/6 text-white/70 transition-colors hover:bg-white/12 hover:text-white"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
        </div>

        {/* 底部像素波形带：随卡片圆角裁切；listening 时接入真实麦克风采样 */}
        <div className="-mb-1">
          <PixelWaveform state={waveState} height={56} analyser={analyser} />
        </div>
      </div>
    </div>
  )
}
