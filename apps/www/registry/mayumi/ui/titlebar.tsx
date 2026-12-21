import { cn } from '@/registry/mayumi/lib/utils'

function TitleBar({ className, ...props }: React.ComponentProps<'header'>) {
  return (
    <header
      {...props}
      data-slot="titlebar"
      data-tauri-drag-region="deep"
      className={cn(
        'app-region-drag relative flex h-12 shrink-0 select-none items-center gap-2 px-3',
        className,
      )}
    />
  )
}

export { TitleBar }
