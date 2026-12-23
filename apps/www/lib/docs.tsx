import type { ComponentType } from "react"

import { ButtonDemo } from "@/components/demos/button-demo"
import { TooltipDemo } from "@/components/demos/tooltip-demo"
import { InputDemo } from "@/components/demos/input-demo"
import { TextareaDemo } from "@/components/demos/textarea-demo"
import { KbdDemo } from "@/components/demos/kbd-demo"
import { SwitchDemo } from "@/components/demos/switch-demo"
import { CheckboxDemo } from "@/components/demos/checkbox-demo"
import { ChecklistDemo } from "@/components/demos/checklist-demo"
import { SliderDemo } from "@/components/demos/slider-demo"
import { WakeSliderDemo } from "@/components/demos/wake-slider-demo"
import { TimeScrubberDemo } from "@/components/demos/time-scrubber-demo"
import { NumberStepperDemo } from "@/components/demos/number-stepper-demo"
import { LineChartDemo } from "@/components/demos/line-chart-demo"
import { VoicePlayerDemo } from "@/components/demos/voice-player-demo"
import { AISheetFillDemo } from "@/components/demos/ai-sheet-fill-demo"
import { VoiceInputDemo } from "@/components/demos/impl/voice-input"
import { ClickRippleDemo } from "@/components/demos/click-ripple-demo"
import { ThinkingOrbDemo } from "@/components/demos/thinking-orb-demo"
import { SelectDemo } from "@/components/demos/select-demo"
import { SegmentedControlDemo } from "@/components/demos/segmented-control-demo"
import { DropdownMenuDemo } from "@/components/demos/dropdown-menu-demo"
import { PopoverDemo } from "@/components/demos/popover-demo"
import { ContextMenuDemo } from "@/components/demos/context-menu-demo"
import { DialogDemo } from "@/components/demos/dialog-demo"
import { ScrollAreaDemo } from "@/components/demos/scroll-area-demo"
import { WindowDemo } from "@/components/demos/window-demo"
import { TitlebarDemo } from "@/components/demos/titlebar-demo"
import { ToolbarDemo } from "@/components/demos/toolbar-demo"
import { TrafficLightsDemo } from "@/components/demos/traffic-lights-demo"
import { SidebarDemo } from "@/components/demos/sidebar-demo"
import { SidebarNavDemo } from "@/components/demos/sidebar-nav-demo"
import { GroupedListDemo } from "@/components/demos/grouped-list-demo"
import { SearchFieldDemo } from "@/components/demos/search-field-demo"
import { CommandDemo } from "@/components/demos/command-demo"
import { ToastDemo } from "@/components/demos/toast-demo"
import { AvatarDemo } from "@/components/demos/avatar-demo"
import { CardDemo } from "@/components/demos/card-demo"
import { TabsDemo } from "@/components/demos/tabs-demo"
import { CollapsibleSectionDemo } from "@/components/demos/collapsible-section-demo"
import { EmptyStateDemo } from "@/components/demos/empty-state-demo"
import { ListToolbarDemo } from "@/components/demos/list-toolbar-demo"
import { ActivityBarDemo } from "@/components/demos/activity-bar-demo"
import { BadgeDemo } from "@/components/demos/badge-demo"
import { SeparatorDemo } from "@/components/demos/separator-demo"
import { docsMeta, type DocMeta, type DocSlug } from "@/lib/docs-meta"

export type { DocMeta }

export type DocEntry = DocMeta & { Demo: ComponentType }

// 按 slug 索引的 demo 组件表。这个文件只应被 Server Component（[slug]/page.tsx）
// 静态导入 —— 每个 Demo 自身及其依赖都会被打进导入方的模块图。客户端组件（如
// command-menu.tsx）和跨路由共享的 layout 应改用 @/lib/docs-meta 里纯数据的
// docsMeta，避免把全部 demo 一起塞进每个页面的 client bundle。
const demos: Record<DocSlug, ComponentType> = {
  window: WindowDemo,
  titlebar: TitlebarDemo,
  toolbar: ToolbarDemo,
  "traffic-lights": TrafficLightsDemo,
  sidebar: SidebarDemo,
  "activity-bar": ActivityBarDemo,
  "sidebar-nav": SidebarNavDemo,
  "grouped-list": GroupedListDemo,
  card: CardDemo,
  "collapsible-section": CollapsibleSectionDemo,
  "list-toolbar": ListToolbarDemo,
  "empty-state": EmptyStateDemo,
  "search-field": SearchFieldDemo,
  button: ButtonDemo,
  tooltip: TooltipDemo,
  input: InputDemo,
  textarea: TextareaDemo,
  kbd: KbdDemo,
  badge: BadgeDemo,
  separator: SeparatorDemo,
  switch: SwitchDemo,
  checkbox: CheckboxDemo,
  checklist: ChecklistDemo,
  slider: SliderDemo,
  "wake-slider": WakeSliderDemo,
  "time-scrubber": TimeScrubberDemo,
  "number-stepper": NumberStepperDemo,
  "line-chart": LineChartDemo,
  "voice-player": VoicePlayerDemo,
  "ai-sheet-fill": AISheetFillDemo,
  "voice-input": VoiceInputDemo,
  "click-ripple": ClickRippleDemo,
  "thinking-orb": ThinkingOrbDemo,
  select: SelectDemo,
  "segmented-control": SegmentedControlDemo,
  avatar: AvatarDemo,
  tabs: TabsDemo,
  "dropdown-menu": DropdownMenuDemo,
  popover: PopoverDemo,
  "context-menu": ContextMenuDemo,
  dialog: DialogDemo,
  "scroll-area": ScrollAreaDemo,
  command: CommandDemo,
  toast: ToastDemo,
}

export const docs: DocEntry[] = docsMeta.map((meta) => ({
  ...meta,
  Demo: demos[meta.slug],
}))

export function getDoc(slug: string) {
  return docs.find((d) => d.slug === slug)
}
