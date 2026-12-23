# 动画组件实现与审查材料

整理日期：2026-11-29。用途：交给他人审查「参考视频 → 实现组件」的还原度与工程质量。

## 总览

| # | 参考材料 | 实现组件 | 状态 | 技术方案 |
|-|-|-|-|-|
| 1 | claudeui `feat/settings-page` 分支的菜单栏视图选择器 | **ViewGallery** | ✅ 已发布（registry） | CSS scroll-snap + 自写弹簧 tilt hook |
| 2 | [AI Spreadsheet Fill](https://recent.design/i/1pd6afn-ai-spreadsheet-fill-interaction) | **AIFill**（容器）+ **AI Sheet Fill**（演示） | 演示级，未发布 | 纯 CSS keyframes 光晕 + 相位状态机 |
| 3 | [Voice UI Library](https://recent.design/i/a4hb69f-voice-ui-library) | **PixelWaveform** + **VoiceInput** + VoicePlayer `waveform="pixel"` 变体 | 演示级，未发布 | Canvas 2D 像素均衡器 + Web Audio 实时采样 |
| 4 | [Spin to Reveal Reward](https://recent.design/i/p4h1xki-spin-to-reveal-reward) | **ClickRipple**（按最终确认的方向） | 演示级，未发布 | 点击坐标波纹（CSS transform/opacity） |
| 5 | [Inception AI Thinking States](https://recent.design/i/zx1w0u6-inception-ai-thinking-states) | **ThinkingOrb** + **ThinkingLoader** | 演示级，未发布 | 经纬网格球面正交投影（Canvas 2D） |
| — | AI 激活态边缘辉光 | **EdgeGlow** | 仅备份分支，未发布 | WebGL fragment shader（SDF + fbm 域扭曲） |

## 1. ViewGallery（已发布）

- **来源**：claudeui 设置页的菜单栏布局选择器（Apple widget 选择器风格）
- **文件**：`apps/www/registry/mayumi/ui/view-gallery.tsx`（组件 + tilt hook + 内联样式）、`.stories.tsx`、`.test.tsx`
- **API**：`items: {id, name, description, preview}[]`、`appliedId`、`onApply(id)`、`slideWidth`
- **行为**：scroll-snap 卡片流、前后箭头/圆点/方向键、弹簧驱动 3D 倾斜 + 指针高光跟随、应用按钮 saving/error 态
- **验证**：11/11 测试通过，已上线 `https://mayumi.netlify.app/r/view-gallery.json`
- **审查要点**：claudeui 的数据源（设置 store）已解耦为 props，行为完整保留

## 2. AIFill + AI Sheet Fill

- **来源**：AI Spreadsheet Fill 视频（光晕涌起 → 表格填充）
- **文件**：`components/demos/impl/ai-sheet-fill.tsx`（通用容器）、`components/demos/ai-sheet-fill-demo.tsx`
- **API**：`trigger`（边沿触发）、`onCovered`（光晕遮住内容的隐形换数据时机，~300ms）、`onComplete`（~1.9s）、`stagger`
- **流程**：Generate → 1.2s loading（spinner/Stop）→ 光晕自底部涌起覆盖 → 掩护下换数据 → 行自下而上 blur 显影 → Clear 复位
- **审查要点**：
  - 骨架→真实数据的偷换发生在光晕完全遮住之后，无白帧
  - 熄灭用定时线性退场（380ms），避免指数渐近的拖尾
  - 中途取消（Stop）立即撤光晕清定时器
  - reduced-motion 下光晕退化为淡入淡出、行显影退化为快速淡入

## 3. PixelWaveform + VoiceInput + VoicePlayer 变体

- **来源**：Voice UI Library 视频（聆听/思考/回答的彩色像素均衡器）
- **文件**：`registry/mayumi/ui/pixel-waveform.tsx`、`components/demos/impl/voice-input.tsx`、VoicePlayer 的 `waveform` prop
- **API**：`state`（idle/listening/thinking/speaking）、`analyser?`（Web Audio AnalyserNode，可选）、`height`
- **结构**：4px 像素 + 1px 间隙按列堆叠；色相沿 x 轴彩虹分布并随状态漂移；列顶高光；高振幅列飘出粒子；listening 中央高斯活跃
- **真实输入**：点 mic 请求麦克风权限，listening 期间列振幅来自实时频谱（前 1/3 频段），离开/卸载时停止音轨关闭 AudioContext；无权限回退合成波形
- **与 VoicePlayer 关系**：互补——VoicePlayer 负责真实音频回放（`waveform="dot"` 原有点阵不变），`"pixel"` 变体复用同一 PixelWaveform
- **审查要点**：无 WebGL 依赖（每帧 ~800 个 2D 矩形）；权限/资源清理完整

## 4. ClickRipple

- **来源**：Spin to Reveal Reward 视频。注意：最终确认的方向是「点击波纹」，不是旋转揭示（SpinReveal 曾误建后已删除）
- **文件**：`components/demos/impl/click-ripple.tsx`
- **API**：`duration`（默认 650ms）、`children`（任意内容）
- **行为**：pointerdown 时按点击坐标生成波纹——中心亮色细环 + 模糊彩虹光晕，扩散淡出；多次点击叠加
- **审查要点**：仅 transform/opacity；reduced-motion 不生成

## 5. ThinkingOrb + ThinkingLoader（当前为 Claude 重写版）

- **来源**：Inception AI Thinking States 视频（8 种思考状态像素球）
- **文件**：`components/demos/impl/thinking-orb.tsx`
- **API**：`state`（八态）、`size`；Loader 增加 `interval`（默认 1400ms 每态）
- **模型**：经向 14 格、纬向 7 格贴在真实球面上（正交投影）；格子为弧边四边形，越靠边缘越扁；受光侧大亮块、背光侧小灰点（半色调）
- **各态运动**：thinking 慢速自转 + 随机明灭、searching 亮点游走、deciding 往复摆动、generating 纵向翻滚、extracting 缩放脉冲、accelerating 高速等；切换时从 60% 弹出
- **Loader**：八态轮播，状态间 300ms 交叉淡化（循环回第一态也平滑）
- **审查要点**：每帧约 30 个多边形，比网格版更省；后台标签页不绘制；reduced-motion 静态球
- **迭代记录**：初版平面网格 → 稀疏化 → 自转 → Y 轴 3D 旋转 → Claude 的经纬球面版（并排对比原片确认更接近）

## 6. EdgeGlow（备份分支）

- **分支**：`feat/ai-sheet-fill-edge-glow`（commit `c757cdf`）
- **文件**：`registry/mayumi/ui/edge-glow.tsx`（仅该分支）
- **API**：`intensity`（0–1，点燃指数逼近/熄灭 380ms 线性）、`radius`、`spread`、`flow`、`fallback`、children 包裹模式
- **技术**：圆角矩形 SDF + fbm 噪声域扭曲的 WebGL 边缘流光；DPR 1 渲染（高模糊无需 retina）、空载不绘制
- **未发布原因**：尚未在真实场景检验，按决定暂缓发布

## 发布与部署状态

- **生产站**：`https://mayumi.netlify.app`（master，PR #48 已合并）
- **可安装**：46 个组件（含 ViewGallery），`npx shadcn add @mayumi/<name>`
- **演示级（demoOnly，未分发）**：AIFill、PixelWaveform、ClickRipple、ThinkingOrb、AI Sheet Fill、VoiceInput 均有文档页可交互演示
- **文档站**：移动端已适配（抽屉导航、dvh、触控基线）
- **测试**：view-gallery 11 项、ai-fill 4 项、voice-player 12 项、edge-glow 3 项，全部通过；typecheck / lint / 生产构建全绿

## 给审查人的建议检查点

1. **还原度**：各组件文档页 vs 参考视频逐段对比（重点：AIFill 的光晕时序、ThinkingOrb 的球面受光）
2. **降级行为**：reduced-motion 下的表现是否都可理解
3. **未发布组件是否该转正**：PixelWaveform / ClickRipple / ThinkingOrb 目前只在仓库源码层，未进 registry 分发
4. **EdgeGlow 去留**：备份分支的 WebGL 方案是否值得保留为「AI 激活态」统一语言
