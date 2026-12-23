'use client'

import { useState } from 'react'

import { Button } from '@/registry/mayumi/ui/button'
import { VoicePlayer } from '@/registry/mayumi/ui/voice-player'

export function VoicePlayerDemo() {
  const [waveform, setWaveform] = useState<'dot' | 'pixel'>('dot')
  return (
    <div className="mx-auto w-full max-w-lg space-y-5">
      <div>
        <h2 className="text-ui font-medium text-fg">语音摘要</h2>
        <p className="mt-1 text-xs text-fg-tertiary">
          播放一段本地语音，点阵声波会跟随真实音频变化。
        </p>
      </div>
      <div className="flex gap-2">
        <Button
          variant={waveform === 'dot'
            ? 'secondary'
            : 'ghost'}
          onClick={() => setWaveform('dot')}
        >
          点阵波形
        </Button>
        <Button
          variant={waveform === 'pixel'
            ? 'secondary'
            : 'ghost'}
          onClick={() => setWaveform('pixel')}
        >
          彩虹像素波形
        </Button>
      </div>
      <VoicePlayer
        src="/audio/voice-player-demo.wav"
        duration={12.28}
        title="Mayumi 语音播放器"
        description="点击播放，随时暂停，或拖动进度继续收听。"
        waveform={waveform}
      />
    </div>
  )
}
