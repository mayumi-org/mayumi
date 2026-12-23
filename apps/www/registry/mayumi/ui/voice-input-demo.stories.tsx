import type { Meta, StoryObj } from '@storybook/react-vite'

import { VoiceInputDemo } from '@/components/demos/impl/voice-input'
import { PixelWaveform } from './pixel-waveform'

const meta: Meta = {
  title: 'demo/VoiceInput',
  component: VoiceInputDemo,
}
export default meta

type Story = StoryObj<typeof VoiceInputDemo>

export const Default: Story = {
  render: () => (
    <div className="flex justify-center p-10">
      <VoiceInputDemo />
    </div>
  ),
}

export const WaveStates: Story = {
  render: () => (
    <div className="flex w-[420px] flex-col gap-6 p-6">
      {([
        'idle',
        'listening',
        'thinking',
        'speaking',
      ] as const).map(state => (
        <div key={state} className="overflow-hidden rounded-card bg-[#1c1c1e] p-3">
          <p className="mb-2 text-xs text-white/50">{state}</p>
          <PixelWaveform state={state} height={48} />
        </div>
      ))}
    </div>
  ),
}
