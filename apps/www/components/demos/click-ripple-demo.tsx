"use client"

import { ClickRipple } from "@/registry/mayumi/ui/click-ripple"

export function ClickRippleDemo() {
  return (
    <ClickRipple className="flex h-[280px] w-[420px] max-w-full cursor-pointer flex-col items-center justify-center gap-3 rounded-[28px] bg-[#1c1c1e] shadow-[0_16px_48px_rgba(0,0,0,0.35)]">
      <p className="text-[15px] font-medium text-white/80">点击卡片任意位置</p>
      <p className="text-[13px] text-white/40">彩虹光波会从点击点荡开</p>
    </ClickRipple>
  )
}
