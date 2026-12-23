import { act, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { toast, Toaster } from './toast'

describe('Toast', () => {
  it('renders a toast when fired', async () => {
    render(<Toaster />)
    act(() => {
      toast('已保存')
    })
    expect(await screen.findByText('已保存')).toBeInTheDocument()
  })

  it('renders title with description', async () => {
    render(<Toaster />)
    act(() => {
      toast('同步完成', { description: '3 个项目已更新' })
    })
    expect(await screen.findByText('同步完成')).toBeInTheDocument()
    expect(await screen.findByText('3 个项目已更新')).toBeInTheDocument()
  })

  it('renders top-left close button and stacked action/cancel buttons', async () => {
    render(<Toaster />)
    act(() => {
      toast('新日报已就绪', {
        description: '今日已收集 19 篇文章',
        action: {
          label: '立即生成',
          onClick: () => {},
        },
        cancel: {
          label: '稍后',
          onClick: () => {},
        },
      })
    })
    expect(await screen.findByRole('button', { name: '立即生成' })).toHaveClass(
      'bg-accent',
    )
    expect(await screen.findByRole('button', { name: '稍后' })).toHaveClass(
      'bg-surface-2',
      'ml-auto',
    )
    const closeButtons = await screen.findAllByRole('button', {
      name: 'Close toast',
    })
    expect(closeButtons[0]).toHaveClass('top-0', 'left-0')
  })

  it('hides inner content of collapsed non-front stacked toasts to prevent overflow', async () => {
    render(<Toaster />)
    act(() => {
      toast('单行短通知')
    })
    const item = (await screen.findByText('单行短通知')).closest(
      '[data-sonner-toast]',
    )
    expect(item).toHaveClass(
      'data-[expanded=false]:data-[front=false]:overflow-hidden',
      'data-[expanded=false]:data-[front=false]:*:opacity-0',
    )
  })
})
