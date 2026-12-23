import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from './command'

const getAnimations = Element.prototype.getAnimations
beforeEach(() => {
  Element.prototype.getAnimations = () => []
})
afterEach(() => {
  if (getAnimations)
    Element.prototype.getAnimations = getAnimations
  else delete (Element.prototype as { getAnimations?: typeof Element.prototype.getAnimations }).getAnimations
})

function Demo({ onSelect }: { onSelect?: (v: string) => void }) {
  return (
    <Command>
      <CommandInput placeholder="搜索命令…" />
      <CommandList>
        <CommandEmpty>无结果</CommandEmpty>
        <CommandItem value="打开设置" onSelect={onSelect}>
          打开设置
        </CommandItem>
        <CommandItem value="锁定屏幕" onSelect={onSelect}>
          锁定屏幕
        </CommandItem>
      </CommandList>
    </Command>
  )
}

describe('Command', () => {
  it('filters items by typing', async () => {
    render(<Demo />)
    await userEvent.type(screen.getByPlaceholderText('搜索命令…'), '设置')
    expect(screen.getByText('打开设置')).toBeInTheDocument()
    expect(screen.queryByText('锁定屏幕')).toBeNull()
  })

  it('shows the empty state when nothing matches', async () => {
    render(<Demo />)
    await userEvent.type(screen.getByPlaceholderText('搜索命令…'), 'zzz')
    expect(screen.getByText('无结果')).toBeInTheDocument()
  })

  it('fires onSelect when an item is clicked', async () => {
    const onSelect = vi.fn()
    render(<Demo onSelect={onSelect} />)
    await userEvent.click(screen.getByText('打开设置'))
    expect(onSelect).toHaveBeenCalledWith('打开设置')
  })

  it('draws the separator full-bleed, aligned with the input\'s border', () => {
    render(
      <Command>
        <CommandInput placeholder="搜索命令…" />
        <CommandList>
          <CommandSeparator data-testid="sep" />
        </CommandList>
      </Command>,
    )
    // 列表有 p-1，分隔线要用 -mx-1 抵消掉才能和输入框的 border-b 对齐
    expect(screen.getByTestId('sep')).toHaveClass('-mx-1')
  })

  it('renders as a centered palette dialog', () => {
    render(
      <CommandDialog open>
        <CommandInput placeholder="搜索命令…" />
        <CommandList>
          <CommandItem value="a">动作 A</CommandItem>
        </CommandList>
      </CommandDialog>,
    )
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('动作 A')).toBeInTheDocument()
  })

  // 快捷键高频唤起的界面立即出现，不做开合动效
  it('opens without a transition', () => {
    render(
      <CommandDialog open>
        <CommandInput placeholder="搜索命令…" />
      </CommandDialog>,
    )
    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('data-transition', 'instant')
    expect(dialog.className).not.toMatch(/transition-\[scale,opacity\]/)
    expect(dialog.className).not.toMatch(/data-starting-style:/)
  })

  it('delegates scrolling to ScrollArea and keeps cmdk list padding', () => {
    render(<Demo />)
    const root = document.querySelector('[data-slot="scroll-area"]')
    const viewport = document.querySelector('[data-slot="scroll-area-viewport"]')
    const list = document.querySelector('[data-slot="command-list"]')

    expect(root).toHaveClass('max-h-80')
    expect(viewport).toHaveClass('max-h-[inherit]')
    expect(viewport).toHaveClass('[scrollbar-width:none]')
    expect(list).toHaveClass('p-1')
    expect(list).not.toHaveClass('overflow-y-auto')
    expect(viewport).toContainElement(list as HTMLElement)
  })

  it('lets cmdk scroll selected items into the ScrollArea viewport', async () => {
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView')
    try {
      render(
        <Command>
          <CommandInput placeholder="搜索命令…" />
          <CommandList>
            {Array.from({ length: 30 }, (_, index) => (
              <CommandItem key={index} value={`命令 ${index + 1}`}>
                命令
                {' '}
                {index + 1}
              </CommandItem>
            ))}
          </CommandList>
        </Command>,
      )
      screen.getByPlaceholderText('搜索命令…').focus()
      await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}')

      expect(scrollIntoView).toHaveBeenCalled()
      expect(document.querySelector('[data-slot="scroll-area-viewport"]')).toContainElement(
        screen.getByText('命令 30'),
      )
    }
    finally {
      scrollIntoView.mockRestore()
    }
  })
})
