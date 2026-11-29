"use client"

import { Toaster as SonnerToaster, toast } from "sonner"

function Toaster({
  toastOptions,
  ...props
}: React.ComponentProps<typeof SonnerToaster>) {
  return (
    <SonnerToaster
      position="top-right"
      offset={16}
      gap={8}
      closeButton
      {...props}
      toastOptions={{
        unstyled: true,
        ...toastOptions,
        classNames: {
          toast:
            "group mayumi-vibrancy-thick relative flex w-full flex-wrap items-start gap-x-2 gap-y-3 rounded-card border border-border p-4 font-sans shadow-[var(--shadow-overlay)] [&_[data-action]]:ml-auto [&_[data-cancel]+[data-action]]:ml-0 data-[expanded=false]:data-[front=false]:overflow-hidden data-[expanded=false]:data-[front=false]:*:pointer-events-none data-[expanded=false]:data-[front=false]:*:opacity-0",
          icon: "mt-0.5 flex size-4 shrink-0 items-center justify-center text-fg-secondary",
          content:
            "flex min-w-0 flex-1 basis-[calc(100%-2rem)] flex-col gap-1",
          title: "text-ui leading-snug font-semibold text-fg",
          description: "text-ui leading-normal text-fg-secondary",
          actionButton:
            "inline-flex h-7 shrink-0 select-none items-center justify-center rounded-control bg-accent px-3 text-ui font-medium text-accent-fg shadow-[inset_0_1px_0_0_var(--highlight)] outline-none transition-[background-color,border-color,color,transform] duration-150 ease-out hover:bg-accent/90 focus-visible:ring-2 focus-visible:ring-accent/60 motion-safe:active:scale-97 motion-reduce:active:brightness-90",
          cancelButton:
            "ml-auto inline-flex h-7 shrink-0 select-none items-center justify-center rounded-control border border-border bg-surface-2 px-3 text-ui font-medium text-fg shadow-[inset_0_1px_0_0_var(--highlight)] outline-none transition-[background-color,border-color,color,transform] duration-150 ease-out hover:bg-surface-2-hover focus-visible:ring-2 focus-visible:ring-accent/60 motion-safe:active:scale-97 motion-reduce:active:brightness-90",
          closeButton:
            "absolute top-0 left-0 z-10 flex size-5 -translate-x-1/3 -translate-y-1/3 items-center justify-center rounded-full border border-border bg-surface-2 text-fg-secondary opacity-0 shadow-xs outline-none transition-[opacity,background-color,color,transform] duration-150 ease-out group-focus-within:opacity-100 group-hover:opacity-100 hover:bg-surface-2-hover hover:text-fg focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-accent/60 motion-safe:active:scale-95 [&_svg]:size-3",
          ...toastOptions?.classNames,
        },
      }}
    />
  )
}

export { toast, Toaster }
