import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PixelWaveform } from './pixel-waveform'

const motionPreference = vi.hoisted(() => ({ reduceMotion: false }))
vi.mock('motion/react', async importOriginal => ({
  ...(await importOriginal()),
  useReducedMotion: () => motionPreference.reduceMotion,
}))

const canvasContext = {
  setTransform: vi.fn(),
  clearRect: vi.fn(),
  fillRect: vi.fn(),
  fillStyle: '',
}

beforeEach(() => {
  motionPreference.reduceMotion = false
  vi.clearAllMocks()
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    canvasContext as unknown as CanvasRenderingContext2D,
  )
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1)
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

describe('PixelWaveform', () => {
  it('exposes each voice state through its accessible name', () => {
    for (const state of [
      'idle',
      'listening',
      'thinking',
      'speaking',
    ] as const) {
      render(<PixelWaveform state={state} />)
      expect(screen.getByRole('img', { name: `voice waveform: ${state}` })).toBeInTheDocument()
    }
  })

  it('samples frequency data for live voice states', () => {
    const analyser = {
      frequencyBinCount: 64,
      getByteFrequencyData: vi.fn((samples: Uint8Array) => samples.fill(96)),
    } as unknown as AnalyserNode
    let invoked = false
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      if (!invoked) {
        invoked = true
        callback(performance.now())
      }
      return 1
    })
    render(<PixelWaveform state="speaking" analyser={analyser} />)
    expect(analyser.getByteFrequencyData).toHaveBeenCalled()
  })

  it('cancels the initial frame after rendering with reduced motion', () => {
    motionPreference.reduceMotion = true
    render(<PixelWaveform state="idle" />)
    expect(screen.getByRole('img', { name: 'voice waveform: idle' })).toBeInTheDocument()
    expect(window.cancelAnimationFrame).toHaveBeenCalledWith(1)
  })
})
