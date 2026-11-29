export type DocMeta = {
  slug: string
  title: string
  description: string
  group: "窗口层" | "列表层" | "基础控件" | "数据展示" | "重交互"
  notes?: string[]
  wiring?: { label: string; code: string }[]
  /** 演示动画类条目：不在 registry 中，隐藏安装区 */
  demoOnly?: boolean
  /** 自定义源码路径（相对 apps/www），默认 registry/mayumi/ui/<slug>.tsx */
  sourcePath?: string
}

export const docsMeta: DocMeta[] = [
  {
    slug: "window",
    title: "Window",
    description: "窗口容器，vibrancy 模式呈现毛玻璃质感的透明背景。",
    group: "窗口层",
    notes: [
      "vibrancy 模式用于 Tauri/Electron 透明窗口场景；配合 .mayumi-vibrancy 的无障碍降级自动生效。",
    ],
  },
  {
    slug: "titlebar",
    title: "TitleBar",
    description: "可拖拽的窗口标题栏，容纳 Toolbar 与窗口控制。",
    group: "窗口层",
    notes: [
      "TitleBar 是拖拽区（data-tauri-drag-region + -webkit-app-region）；其中的交互元素记得加 app-region-no-drag。",
    ],
  },
  {
    slug: "toolbar",
    title: "Toolbar",
    description: "标题栏内的工具条布局，标题居左、操作按钮居右。",
    group: "窗口层",
  },
  {
    slug: "traffic-lights",
    title: "TrafficLights",
    description: "红绿灯窗口控制按钮，controls 与 inset 两种模式。",
    group: "窗口层",
    notes: ["组件不依赖 Tauri/Electron API，窗口控制走回调。"],
    wiring: [
      {
        label: "Tauri v2",
        code: `import { getCurrentWindow } from "@tauri-apps/api/window"

const win = getCurrentWindow()
<TrafficLights
  onClose={() => win.close()}
  onMinimize={() => win.minimize()}
  onZoom={() => win.toggleMaximize()}
/>`,
      },
      {
        label: "Electron（渲染进程经 preload 暴露 windowControls）",
        code: `<TrafficLights
  onClose={() => window.windowControls.close()}
  onMinimize={() => window.windowControls.minimize()}
  onZoom={() => window.windowControls.toggleMaximize()}
/>`,
      },
    ],
  },
  {
    slug: "sidebar",
    title: "Sidebar",
    description: "可收合侧边栏，弹簧动画驱动宽度变化。",
    group: "窗口层",
    notes: [
      "collapsed 为受控属性；收合时自动 aria-hidden + inert；reduced-motion 下瞬时切换。",
      "variant 三档：default 通栏贴边（Ventura 设置风格）、floating 悬浮岛式（Tahoe 风格）、plain 透明融入窗口（内容区作岛时用，如 Linear）。",
    ],
  },
  {
    slug: "activity-bar",
    title: "ActivityBar",
    description: "窗口最左侧的竖排图标栏，用来切换分区。",
    group: "窗口层",
    notes: [
      "整条只占一个 Tab 站，上下方向键在图标间移动焦点。",
      "label 必填，既是按钮的无障碍名称，也是悬停时右侧 Tooltip 的文字。badge 只是视觉提示，未读数之类的信息请写进 label。",
    ],
  },
  {
    slug: "sidebar-nav",
    title: "SidebarNav",
    description: "侧边栏导航列表，色块图标 + 选中态，右侧可挂计数或状态。",
    group: "列表层",
    notes: [
      "图标底座颜色经 className 传入（内容而非 chrome）；图标自带，推荐 lucide-react。",
      "variant=\"accent\" 是系统设置式的蓝底选中；variant=\"neutral\" 是 Finder 式的灰底选中，适合会话、文件这类列表。",
      "trailing 贴右对齐，放计数、状态图标或快捷键。标题较长时自己包一层 truncate。",
    ],
  },
  {
    slug: "grouped-list",
    title: "GroupedList",
    description: "macOS 设置式分组列表，交互行与静态行混排。",
    group: "列表层",
    notes: [
      "传入 onClick 的行渲染为 button 并获得 hover/disabled 反馈；静态行是 div，button 专有 props 会被忽略。",
    ],
  },
  {
    slug: "search-field",
    title: "SearchField",
    description: "带搜索图标的输入框，用于侧边栏或工具栏。",
    group: "列表层",
    notes: [
      "className 作用于外层容器；其余 props（含 data-*、placeholder）落在内部 input 上。",
    ],
  },
  {
    slug: "card",
    title: "Card",
    description: "内容卡片，flat 中性填充与 raised 抬起两档。",
    group: "列表层",
    notes: [
      "flat 用 --fill 中性 tint，叠在毛玻璃或实色面上合成结果一致；raised 是实色面 + 投影，用作抬离窗口一层的内容岛。",
    ],
  },
  {
    slug: "collapsible-section",
    title: "CollapsibleSection",
    description: "可折叠分组标题，用于边栏的收藏 / 位置分区。",
    group: "列表层",
    notes: [
      "展开高度来自 Base UI 的 --collapsible-panel-height；高度动画走 motion-safe，减少动态效果时瞬时展开。",
    ],
  },
  {
    slug: "list-toolbar",
    title: "ListToolbar",
    description: "源列表底部的 +/− 操作条。",
    group: "列表层",
    notes: [
      "基于 Base UI Toolbar：整条只占一个 Tab 站，组内用方向键漫游焦点。图标按钮务必带 aria-label。",
    ],
  },
  {
    slug: "empty-state",
    title: "EmptyState",
    description: "空列表占位，图标 + 标题 + 说明 + 操作。",
    group: "列表层",
  },
  {
    slug: "button",
    title: "Button",
    description: "语义变体与三档尺寸的按钮。tactile 是带厚度的胶囊，每次按下会在落点留下指纹。",
    group: "基础控件",
    notes: [
      "平面变体按下是轻微缩放；tactile 改为下沉，底边厚度收进去。指纹最多保留 12 枚。",
      "纯图标按钮用 icon-sm / icon-md / icon-lg，记得加 aria-label。圆形按钮传 className=\"rounded-full\"。",
    ],
  },
  {
    slug: "tooltip",
    title: "Tooltip",
    description: "macOS Dock 式药丸提示，自带指向目标的尾巴。",
    group: "基础控件",
    notes: [
      "arrow={false} 可关闭尾巴，side/align 控制弹出方向。",
      "125ms 快速出现，reduced-motion 下保留淡入淡出。",
    ],
  },
  {
    slug: "input",
    title: "Input",
    description: "表单文本输入，与 SearchField 同一视觉体系。",
    group: "基础控件",
  },
  {
    slug: "textarea",
    title: "Textarea",
    description: "多行文本输入，与 Input 同一视觉体系；默认不可拖拽缩放。",
    group: "基础控件",
  },
  {
    slug: "kbd",
    title: "Kbd",
    description: "快捷键标签，Raycast/Linear 界面的常客。",
    group: "基础控件",
  },
  {
    slug: "badge",
    title: "Badge",
    description: "数字角标与小圆点，用于未读、通知和状态。",
    group: "基础控件",
    notes: [
      "count 超过 max（默认 99）显示为 99+，为 0 时不渲染；不传内容时是小圆点。",
      "角标只是视觉提示，读屏用户需要的信息请写进所在控件的 aria-label。",
    ],
  },
  {
    slug: "separator",
    title: "Separator",
    description: "分隔线，横竖两向，可在中间放一段文字。",
    group: "基础控件",
    notes: [
      "带文字时外层不使用 separator 角色，这样读屏能读出文字，两侧的线只做装饰。",
    ],
  },
  {
    slug: "switch",
    title: "Switch",
    description: "macOS 小尺寸开关，checked 态 accent 填充。",
    group: "基础控件",
  },
  {
    slug: "checkbox",
    title: "Checkbox",
    description: "勾选框，指示器随状态挂载/卸载。",
    group: "基础控件",
  },
  {
    slug: "checklist",
    title: "Checklist",
    description: "任务清单，勾选时填充方框、绘制对勾并划去文字，可选完成后堆叠。",
    group: "基础控件",
    notes: [
      "items 提供 id、label 与可选 disabled；value / defaultValue 保存已勾选项目的 id，onValueChange 按 items 顺序回报。",
      "stackOnComplete 默认关闭；开启后，全部勾选时清单收合，取消任意一项会展开。不会自动清空或重置，reduced-motion 下保持展开。",
    ],
  },
  {
    slug: "slider",
    title: "Slider",
    description: "细轨白钮滑杆，键盘方向键可调。",
    group: "基础控件",
  },
  {
    slug: "wake-slider",
    title: "Wake Slider",
    description: "无滑钮条形滑杆，快速拖动时刻度随速度抬升并回落。",
    group: "基础控件",
    notes: [
      "bars 限制为 12–64，wake 限制为 0–100；wake={0} 关闭尾迹，showValue={false} 隐藏数值。",
      "键盘方向键调整时不触发尾迹；reduced-motion 下保留值与颜色反馈，不播放尾迹。",
    ],
  },
  {
    slug: "time-scrubber",
    title: "Time Scrubber",
    description: "可拖动的时间刻度尺，松手后按惯性滑动并吸附到步长。",
    group: "基础控件",
    notes: [
      "value / defaultValue 使用一天中的分钟数；step 限制为 1–60 分钟，momentum 限制为 0–100，format 支持 12h / 24h。",
      "支持横向触控板手势；键盘方向键立即按步长调整，不播放惯性；reduced-motion 下直接吸附到落点。",
    ],
  },
  {
    slug: "number-stepper",
    title: "Number Stepper",
    description: "逐位滚动的数字步进器，支持长按加速和上下拖动。",
    group: "基础控件",
    notes: [
      "支持 value / defaultValue、onValueChange、min / max / step；数值与步长按整数处理，draggable={false} 可关闭拖动。",
      "长按会先加速重复，再扩大步长；键盘调整不播放滚动，reduced-motion 下数字立即落位。",
    ],
  },
  {
    slug: "line-chart",
    title: "Line Chart",
    description: "平滑 SVG 折线图，支持连续读数和时间窗口切换。",
    group: "数据展示",
    notes: [
      "data 接收 { label, value } 数组；smooth 使用 Catmull-Rom 曲线，includeZero 控制数值域，formatValue 自定义格式。",
      "windows 提供时间范围与共享移动 pill；reduced-motion 下切换立即落位。",
      "方向键读数，Home / End 跳转首尾，Escape 清除；隐藏数据表供屏幕阅读器读取。",
    ],
  },
  {
    slug: "voice-player",
    title: "Voice Player",
    description: "真实音频驱动的点阵语音播放器，支持播放、暂停与进度拖动。",
    group: "重交互",
    notes: [
      "VoicePlayer 接收 src、title、可选 description、duration、showProgress 与 waveform（dot 点阵 / pixel 彩虹像素均衡器）；duration 可在浏览器无法读取元数据时提供已知秒数。VoiceWaveform 可独立接收 levels 或 AnalyserNode。",
      "首次播放时通过 Web Audio 采样；实时波形要求音频同源或允许 CORS，不支持采样时保留播放控制与静态波形。",
      "播放时才运行波形，暂停冻结，reduced-motion 下始终显示静态波形。",
    ],
  },
  {
    slug: "thinking-orb",
    title: "Thinking Orb",
    description: "Inception 风格的 AI 思考状态像素球：经纬棋盘格贴在球面上，八种状态各有自己的运动与受光，切换时弹出过渡。",
    group: "重交互",
    demoOnly: true,
    sourcePath: "components/demos/thinking-orb-demo.tsx",
    notes: [
      "ThinkingOrb 接收 state（thinking/searching/exploring/deciding/generating/extracting/accelerating/defining）与 size；切换 state 时新球从 60% 弹出放大。",
      "Canvas 2D 正交投影球面棋盘格，格子大小随受光变化（右亮左暗）；各状态分别是闪烁、亮点游走、自转、往复摆动、纵向翻滚、缩放脉冲、光带扫过与呼吸。",
      "ThinkingLoader 默认自动轮播，传入 state 则受控；标签先从左向右擦除，再随新球带模糊上移擦入。reduced-motion 下为静态球与淡入标签。",
      "Demo 中点选下方任一状态可锁定上方大球，再点一次恢复轮播。",
    ],
  },
  {
    slug: "click-ripple",
    title: "Click Ripple",
    description: "点击波纹容器：彩虹光波从点击位置扩散淡出，支持多次点击叠加，可包裹任意内容。",
    group: "重交互",
    demoOnly: true,
    sourcePath: "components/demos/click-ripple-demo.tsx",
    notes: [
      "在 pointerdown 时按点击坐标生成波纹，中心亮色环 + 模糊彩虹光晕，650ms 扩散淡出。",
      "duration 可调节波纹时长；prefers-reduced-motion 下不生成波纹。",
    ],
  },
  {
    slug: "voice-input",
    title: "Voice Input",
    description: "语音输入卡：像素均衡器波形随聆听/思考/回答状态切换色相与振幅，含上浮粒子。",
    group: "重交互",
    demoOnly: true,
    sourcePath: "components/demos/voice-input-demo.tsx",
    notes: [
      "像素波形为独立组件 PixelWaveform（Canvas 2D），接收 state（idle/listening/thinking/speaking）控制色相、振幅与带宽；可选 analyser（Web Audio AnalyserNode）接入真实麦克风采样。",
      "listening 状态中央活跃（高斯包络）并向上飘出粒子；thinking 收缩带宽并降低振幅。",
      "prefers-reduced-motion 下波形为静态渲染，无粒子。",
    ],
  },
  {
    slug: "ai-sheet-fill",
    title: "AI Sheet Fill",
    description: "AI 填表动画：光晕自底部涌起覆盖表格，数据行自下而上从模糊中显影，提示卡边缘流光滑边。",
    group: "重交互",
    demoOnly: true,
    sourcePath: "components/demos/ai-sheet-fill-demo.tsx",
    notes: [
      "演示级动画，适用于营销页 / 新手引导等稀有场景，不是高频交互组件；数据与文案为示例。",
      "三层结构由相位机同步：表格内的光晕与行显影由 AIFill 容器（纯 CSS keyframes）驱动，卡片辉光为静态 conic 渐变。",
      "骨架与真实数据的偷换发生在光晕完全遮住表格之后；prefers-reduced-motion 下光晕退化为淡入淡出、行显影退化为快速淡入。",
    ],
  },
  {
    slug: "select",
    title: "Select",
    description: "macOS 双箭头下拉，vibrancy 弹层。",
    group: "基础控件",
    notes: [
      "需要 side/align 生效时组件会自动关闭 Base UI 的 alignItemWithTrigger（触发器对齐）；显式传入 alignItemWithTrigger 可覆盖该行为。",
    ],
  },
  {
    slug: "segmented-control",
    title: "Segmented Control",
    description: "分段控件（Tabs 语义），选中段浮起。",
    group: "基础控件",
  },
  {
    slug: "dropdown-menu",
    title: "Dropdown Menu",
    description: "下拉菜单，高亮项 accent 填充。",
    group: "基础控件",
    notes: [
      "side/align/sideOffset 透传给定位器。",
    ],
  },
  {
    slug: "popover",
    title: "Popover",
    description: "锚在触发器上的非模态浮层，页面其余部分仍可操作。",
    group: "基础控件",
    notes: [
      "不渲染遮罩。side/align/sideOffset 透传给定位器。",
    ],
  },
  {
    slug: "context-menu",
    title: "Context Menu",
    description: "右键菜单，外观与 Dropdown Menu 一致。",
    group: "基础控件",
    notes: [
      "在触发区域上右键或长按打开。主键点击不会打开。",
    ],
  },
  {
    slug: "avatar",
    title: "Avatar",
    description: "头像，图片未就绪时回落到首字母。",
    group: "基础控件",
    notes: [
      "图片解码完成前不挂到 DOM，加载中显示 fallback，不会闪出空白方框。",
    ],
  },
  {
    slug: "tabs",
    title: "Tabs",
    description: "下划线式标签页，指示条跟随选中项滑动。",
    group: "基础控件",
    notes: [
      "与 SegmentedControl 同为 Tabs 语义：分区导航用 Tabs，同一内容的视图切换用 SegmentedControl。",
    ],
  },
  {
    slug: "dialog",
    title: "Dialog",
    description: "居中确认弹窗，scrim 遮罩 + vibrancy 面板。",
    group: "基础控件",
  },
  {
    slug: "scroll-area",
    title: "Scroll Area",
    description: "macOS 式悬浮细滚动条，滚动或悬停时出现。",
    group: "基础控件",
  },
  {
    slug: "command",
    title: "Command",
    description: "命令面板，支持输入过滤、分组与快捷键提示。",
    group: "重交互",
    notes: ["CommandDialog 的 title prop 提供屏幕阅读器名称（默认「命令面板」）。"],
  },
  {
    slug: "toast",
    title: "Toast",
    description: "轻量通知，基于 sonner 定制外观。",
    group: "重交互",
    notes: [
      "Toaster 全应用只 mount 一次；toastOptions 传入时整体替换默认皮肤（非深合并）——自定义请从默认 classNames 复制修改。",
    ],
  },
]
