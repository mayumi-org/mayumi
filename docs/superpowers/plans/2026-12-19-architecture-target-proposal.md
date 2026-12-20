# Mayumi agent-friendly 目标架构

Base SHA：`52a6d3341e1bbd87f64858b3f6f7a18adaf9ff49`。

## 目标与既定事实

让最短的正确本地修改同时满足 registry 消费者和文档读者。保留组件 props、registry 条目名、安装 URL 和 payload 形状。保留就近测试、Story glob、单一静态页面模板及服务端 demo 边界。

已核实 5 个发布契约缺口。`voice-player` 缺少 `pixel-waveform.tsx`，Button 的 5 张 PNG 安装目标错误，Badge、Dialog、Segmented Control 缺少 `class-variance-authority`。freshness、现有测试和 monorepo 类型检查看不到这些缺口。

采用打包变体 A。`voice-player.files` 增加第二项 `registry/mayumi/ui/pixel-waveform.tsx`，不新增独立 registry 条目。A 和独立条目变体 B 都在修正 Button target 后通过真实消费者实验，A 的公开面更小。

单独的一文件 `voice-player.json` 基线修复后，完整测试、类型检查、freshness 和生产构建已通过。以下检查是目标验收条件，不表示新检查已经实施或通过。

## 六条架构规则

### 规则 1. 源码 import 必须能闭合成发布清单

防止漏发本地模块、漏声明 npm 包、引用不存在的 registry 条目、跨层导入和静默忽略动态 import。

`apps/www/scripts/check-registry.mjs` 使用 TypeScript AST，同时检查 `registry.json` 源码条目和 `public/r/*.json`。相对导入与 `@/registry/mayumi/*` 必须解析到同条目文件或已声明的 `registryDependencies`。外部包必须出现在 `dependencies`，React 等运行时提供包使用显式白名单。无法静态求值的动态 import 必须报错并给出文件与行号。生成 payload 使用同一套规则。

跨文件代码导入统一使用 `@/registry/mayumi/*`，同目录资产保留相对导入。每个非测试、非 Story 的 `registry/mayumi/ui/**/*.tsx` 必须属于某个条目的 `files`。检查器只报告 `RegistryItem`、`ImportEdge`、`ClosureIssue`，不写清单。

机器检查：

```bash
pnpm --filter www exec vitest run registry/mayumi/registry-payload.test.ts
pnpm --filter www exec node scripts/check-registry.mjs
```

### 规则 2. 真实消费者必须能安装并解析交付文件

防止源码闭包检查重复自己的错误假设，也防止显式 `target` 与安装后的 import 路径不一致。

`apps/www/scripts/test-registry-consumer.mjs` 将 `apps/www/fixtures/registry-consumer/` 复制到临时目录。fixture 不能解析 `apps/www/node_modules`。脚本把 registry URL 指向本地 payload，执行真实 `shadcn add voice-player`，分别编译 dot 和 pixel 入口，并检查传递安装的 Button 资产。fixture 自己声明编译所需工具。

Button 的五个 target 必须位于 `~/registry/mayumi/ui/fingerprints/`。消费者内必须存在这 5 个文件，`tsc --noEmit` 和 dot、pixel 的实际 bundle 都必须成功。

机器检查：

```bash
pnpm --filter www exec node scripts/test-registry-consumer.mjs
```

### 规则 3. 生成物必须新鲜且只能由生成器写入

防止源码修改后漏更新 `public/r`，也防止手改生成副本掩盖清单问题。

`registry.json` 是唯一人工维护的发布元数据。`shadcn build` 独占写入 `public/r`。保留现有 CI freshness，不增加另一层生成器。

机器检查：

```bash
pnpm --filter www exec shadcn build
git diff --exit-code -- apps/www/public/r
test -z "$(git status --porcelain -- apps/www/public/r)"
```

### 规则 4. 文档目录和 demo 键从 docsMeta 派生

防止新分组被 sidebar 隐藏、demo 缺 key 或残留 key，以及手抄数量漂移。

`docsMeta` 使用 `as const satisfies readonly DocMeta[]` 保留字面量 slug 和顺序。`DocSlug` 从该数组派生，`demos` 使用 `Record<DocSlug, ComponentType>`。`DocsNav` 从 `entries` 的去重 group 派生分组，删除 `GROUPS`。README 删除组件数量，不写同步两个数字的测试。

registry title 拥有组件名，docs title 拥有读者向标题，两者无需字符串相等。六个现有未文档化条目默认保持现状，是否补齐页面由 operator 单独决定。

机器检查：

```bash
pnpm typecheck
pnpm --filter www exec vitest run registry/mayumi/docs-closure.test.tsx
```

### 规则 5. 服务端数据访问只有一个入口

防止客户端导入全部 demo，也防止动态文件读取把测试和 Story 纳入路由跟踪文件。

`lib/docs.tsx` 只拥有 demo 绑定。新增 `lib/docs-source.ts` 独占源码文本读取。只有服务端 `app/**` 可以导入它们，客户端只读 `docs-meta.ts`。现有 ESLint 配置负责禁止反向导入，不新增 `server-only` 依赖。

`docs-source.ts` 对 registry 文档使用 `public/r/<slug>.json` 的静态上下文导入，对 4 个 demo-only 实现使用字面量路径读取。页面不再直接使用 `node:fs`、`path` 或 `sourcePath`。生产构建验证这个边界。

`check-route-trace.mjs` 读取 `.next/server/app/components/[slug]/page.js.nft.json`，发现测试或 Story 即失败，并检查构建日志中的动态源码读取警告。

机器检查：

```bash
pnpm --filter www lint
set -o pipefail
pnpm --filter www build 2>&1 | tee /tmp/mayumi-www-build.log
pnpm --filter www exec node scripts/check-route-trace.mjs /tmp/mayumi-www-build.log
```

### 规则 6. 回归测试观察公开行为并沿用现有发现机制

防止 VoicePlayer 的 12 个测试在 pixel 分支被删除后仍通过，也防止新增测试或 Story 需要同步列表。

VoicePlayer 测试通过 props、role、accessible name 和播放事件观察 dot 与 pixel 分支。PixelWaveform 测试观察各 state 的公开输出，不断言 Canvas 私有绘制调用。测试和 Story 继续就近放置，现有 `registry/**/*.test.{ts,tsx}` 与 Storybook glob 保持不变。现有 lint 和 Storybook build 加入同一 CI job。

机器检查：

```bash
pnpm --filter www exec vitest run registry/mayumi/ui/voice-player.test.tsx registry/mayumi/ui/pixel-waveform.test.tsx
pnpm test
pnpm --filter storybook build
```

## 目标目录图

```text
apps/www/
├── registry.json                    # 人工拥有的条目、文件、依赖和 target 元数据
├── registry/mayumi/
│   ├── ui/                          # 可安装组件、已打包内部模块、资产、就近测试和 Story
│   ├── lib/                         # 可安装共享运行时代码
│   ├── styles/                      # 可安装主题资源
│   ├── registry-payload.test.ts     # 源码与 payload 闭包、布局和元数据回归
│   └── docs-closure.test.tsx        # docsMeta、导航和 demo 双向闭包
├── components/demos/
│   ├── *-demo.tsx                   # 文档示例组装
│   └── impl/                        # 未注册 demo-only 实现，按 docsMeta slug 命名
├── lib/
│   ├── docs-meta.ts                 # 纯数据目录，拥有 slug、顺序、分组和文档标题
│   ├── docs.tsx                     # 服务端 demo 绑定
│   └── docs-source.ts               # 服务端源码文本访问
├── app/components/                  # 静态路由组合，不直接读文件或改写元数据
├── public/r/                        # shadcn build 独占写入的生成物
├── fixtures/registry-consumer/      # 隔离消费者 fixture，不进入 Vitest glob
└── scripts/
    ├── check-registry.mjs
    ├── test-registry-consumer.mjs
    └── check-route-trace.mjs
```

`pixel-waveform.tsx` 留在 `registry/mayumi/ui/`，由 voice-player 打包。`ai-fill`、`click-ripple`、`thinking-orb` 和 `voice-input` 的 demo-only 实现移入 `components/demos/impl/`。因此 UI 目录中的每个运行时实现都有发布所有者。

## 允许的导入方向

- registry UI 可以导入 registry runtime 和已声明的 npm 包。registry 代码不能导入 `app`、`components`、`lib/docs*`、`public/r`、测试或 Story。
- demos 和 demo-only 实现可以导入 registry。registry 不能反向导入 demos。
- `docs-meta.ts` 不导入运行时模块，客户端和服务端都可以读取。
- `docs.tsx` 可以导入 `docs-meta.ts` 与 demos。只有服务端 `app/**` 可以导入 `docs.tsx`。
- `docs-source.ts` 可以读取 `docs-meta.ts`、生成 payload 和字面量 demo-only 路径。只有服务端页面可以导入它。
- 页面可以组合 docs、导航和 registry 组件。任何下层模块都不能导入页面。
- 测试和 Story 可以导入 owning module 的公开接口。运行时代码不能导入测试或 Story。

## 数据与元数据所有者

- `registry.json` 拥有消费者收到哪些文件、npm 依赖、registry 依赖和安装 target。
- `shadcn build` 拥有 `public/r` 的生成。闭包检查器拥有验证结果，不拥有写操作。
- `docsMeta` 拥有文档目录、顺序、分组、文档标题和 demo-only 分类。
- `docs.tsx` 拥有 slug 到 Demo 组件的服务端绑定。
- `docs-source.ts` 拥有文档源码文本访问。页面只请求数据，不选择文件系统路径。
- README 不拥有组件数量。registry title 与 docs title 分别拥有安装名和展示名。

## 永久回归位置

| 已采样行为或缺陷 | 永久位置 |
|---|---|
| slider、window、voice-player 生成物过期 | `.github/workflows/ci.yml` 的 freshness 步骤 |
| voice-player 缺 PixelWaveform，dot 与 pixel 安装解析 | `registry/mayumi/registry-payload.test.ts` 和 `scripts/test-registry-consumer.mjs` |
| Badge、Dialog、Segmented Control 缺 CVA | `registry/mayumi/registry-payload.test.ts`，并对当前清单执行全量闭包检查 |
| Button 五张 PNG target 与安装路径 | `registry/mayumi/registry-payload.test.ts` 和 `scripts/test-registry-consumer.mjs` |
| Line Chart 的“数据展示”分组消失 | `registry/mayumi/docs-closure.test.tsx` |
| demo 缺 key、残留 key | `registry/mayumi/docs-closure.test.tsx`，缺 key 同时由 `pnpm typecheck` 拒绝 |
| VoicePlayer pixel 分支被删除 | `registry/mayumi/ui/voice-player.test.tsx` |
| PixelWaveform 的 idle、speaking 等状态 | `registry/mayumi/ui/pixel-waveform.test.tsx` |
| demo-only 源码指向 wrapper 或未注册实现混入 UI | `registry/mayumi/docs-closure.test.tsx` 和 `registry/mayumi/registry-payload.test.ts` |
| 客户端导入 demo 表 | `pnpm --filter www lint` 和 `pnpm --filter www build` |
| 动态源码读取拉回测试和 Story | `scripts/check-route-trace.mjs` 与 CI 构建日志检查 |

## 审计发现逐项映射

1. **Agent 指令不真实，README 数量漂移。** 在 `apps/www/AGENTS.md` 的 Next.js 生成块之外补充唯一 authoring 流程、所有者和检查命令。删除 README 数字。对应规则 3 和 4。
2. **最近示例产生错误安全感。** voice-player 增加 PixelWaveform 文件，三个条目补 CVA，Button 修正五个 target。对应规则 1、2 和 6。
3. **错误修改不能快速失败，freshness 不足。** 新增源码与 payload 闭包、隔离消费者、docs closure 和路由跟踪检查。现有 lint、Storybook build 和全部检查进入同一个必需 CI job。对应规则 1 至 6。
4. **一次修改散落多处。** 删除 GROUPS、README 数量和 `sourcePath`。分组、demo key 类型和源码路径改为派生。无法消除的源码、清单、demo、文档和测试步骤写入 AGENTS.md。对应规则 1、4 和 5。
5. **同类任务有多种方式。** 跨文件代码统一别名导入，同目录资产使用相对导入。检查器拒绝其他形式。对应规则 1。
6. **新代码位置不清。** PixelWaveform 成为已打包内部模块，其余 demo-only 实现移入 `components/demos/impl/`。六个未文档化条目默认不改，避免扩大产品范围。对应规则 1。
7. **规则没有工具执行。** 每条重复出现的 import、发布、分组、demo 和行为错误都有上述命令。类型系统负责 demo key，CI 负责跨文件契约。对应规则 1 至 6。
8. **registry 条目过浅。** 保留清单作为元数据所有者，用闭包检查器验证实际 import 图。`docs-source.ts` 收拢数据访问。当前不生成依赖元数据。对应规则 1 和 5。
9. **测试直接导入源码，看不到发布行为。** 真实 `shadcn add` 覆盖安装结果，公开接口测试覆盖 pixel 行为。对应规则 2 和 6。
10. **动态源码读取扩大部署跟踪。** 页面改经 `docs-source.ts` 访问 payload 和字面量 demo 路径，再用同一 NFT 文件比较前后清单和实际部署大小。对应规则 5。
11. **文档标题与源码入口漂移。** 明确 registry title 和 docs title 的不同职责。非 demoOnly 源码来自同 slug payload，demoOnly 源码来自同 slug 的 `impl` 文件，删除自由填写的 `sourcePath`。对应规则 4 和 5。

## 实施阶段

### 阶段 0. 固定基线

保留单独的一文件 `voice-player.json` freshness 修复。记录完整测试、类型检查、freshness 和生产构建的绿色结果。此阶段不改产品代码。

### 阶段 1. 先删除重复事实

先加入 Line Chart 和 stale demo key 的失败回归，再删除 `DocsNav.GROUPS` 并从 `entries` 派生分组。删除 README 组件数量。补充 AGENTS.md 的所有者和 authoring 流程。运行文档测试、完整测试、类型检查和生产构建。

### 阶段 2. 尽早建立发布护栏

先提交闭包检查器、checker 自测和隔离消费者测试，证明旧代码上的 4 个 import 元数据缺口及 Button 的 5 个资产错误会失败，而 freshness 仍通过。

随后采用变体 A，补齐三个 CVA 依赖和五个 Button target。加入 VoicePlayer 与 PixelWaveform 行为测试。将检查器、消费者测试、lint 和 Storybook build 加入 CI。全部检查绿色后，由 operator 设置分支保护。

### 阶段 3. 收拢文档与数据访问

将 `docsMeta` 改为字面量类型来源，派生 `DocSlug` 并约束 `demos`。增加 `docs-source.ts` 和服务端导入边界。移除页面动态 `fs.readFile` 与 `DocMeta.sourcePath`，移动 demo-only 实现并更新引用。

先用当前构建记录路由 NFT 文件数、部署体积和耗时，再比较修改后的同一指标。验收要求是没有动态源码读取警告，NFT 不含测试和 Story。未测量的部署收益不写成既定数字。

### 阶段 4. 最终验收

负向控制必须分别复现旧闭包错误、旧消费者安装错误、Line Chart 分组遗漏和 pixel 分支删除。修复后运行：

```bash
pnpm test
pnpm typecheck
pnpm --filter www lint
pnpm --filter www exec node scripts/check-registry.mjs
pnpm --filter www exec node scripts/test-registry-consumer.mjs
pnpm --filter www exec shadcn build
git diff --exit-code -- apps/www/public/r
test -z "$(git status --porcelain -- apps/www/public/r)"
pnpm --filter storybook build
set -o pipefail
pnpm --filter www build 2>&1 | tee /tmp/mayumi-www-build.log
pnpm --filter www exec node scripts/check-route-trace.mjs /tmp/mayumi-www-build.log
```

## 仅由 operator 决定的事项

- 在阶段 2 的 CI 绿色后，将 `ci` 设为 `master` 和 `bigsur` 的必需检查。仓库管理员才能执行该设置。未设置前，红色 CI 仍可合并。
- 是否为 `bento`、`view-gallery`、`island`、`splitter`、`alert-dialog`、`skeleton` 新建文档页。默认不纳入本次改造，因为它们是否应有公开文档属于产品范围，而不是机械契约。

## 取舍理由

选择现有清单加闭包检查，拒绝立即生成全部依赖元数据。后者需要新生成器和运行时白名单设计，当前证据只要求让错误失败。选择 voice-player 内打包 PixelWaveform，拒绝独立条目变体 B，因为两者都通过消费者实验，而 B 增加公开条目和文档契约。保留就近测试与 Story，拒绝测试目录迁移，因为现有 glob 已正确发现它们。删除分组和数量副本，拒绝同步副本的测试，因为派生能直接消除漂移。保留服务端 demo 表，拒绝客户端共享导入，因为现有边界避免把全部 demo 放入客户端模块图。使用现有 ESLint 边界，拒绝新增 `server-only` 依赖，因为相同约束不需要新包。

## ESLint 工具链补充

在 AR-1 之前增加 AR-0，用 `@aiou/eslint-config`、`@aiou/eslint-ignore` 和 `@aiou/eslint-plugin-progress` 的指定 snapshot 替换 `eslint-config-next`，并将 ESLint 升级到 10。

采用增量迁移。关闭格式化、SSR 全局访问禁令和与现有公开导出及测试约定冲突的规则。生成 `public/r` 不进入 lint。Tailwind 使用 `app/globals.css`。两个 Story 文件只需移除一个未使用导入并将三个 `console.log` 改为 `console.warn`。

最终探针结果为 0 errors、167 warnings。peer 检查、235 项测试、两个类型检查、Storybook 构建和 49 页 Next 构建均通过。source、demo、生成目录和构建输出的 `isPathIgnored` 结果已逐项确认。

snapshot `20261219125246` 已修复 Tailwind 路径和 TypeScript peer 问题。`eslint-plugin-jsx-a11y>eslint` 版本 10 仍需 scoped peer 兼容声明，因为 `@antfu/eslint-config@10.0.0` 在全新 lockfile 中也会自动安装这个 optional peer。snapshot 的发布时间例外使用精确的 `minimumReleaseAgeExclude` 包和版本条目，并带原因和到期日，到期后移除这些条目并重跑冻结锁文件安装。

新旧 lint 各运行 5 次并交错测量。trunk 中位数为 4.824 秒，head 中位数为 10.462 秒。新增规则使 lint 变慢，性能门槛取 trunk 的 2 倍或 15 秒中的较大值。

## Arena 综合记录

Gemini 因区域限制退出，operator 选择只保留 Kimi 候选。交叉评审跳过。

Kimi 候选作为基础方案。主会话做了两处收缩。移除新增 `server-only` 依赖，改用现有 ESLint 边界。六个缺失文档页改为 operator 的产品范围决策，默认不在本次改造中补齐。

候选的其余内容保留，包括 A 打包方案、六条规则、闭包和消费者检查、派生文档元数据、`docs-source.ts`、demo-only 目录调整及分阶段验证。

## 目标方案验证

- `pnpm --filter www lint` 通过，结果为 0 errors、3 warnings。警告位于两个 Story 的未使用变量和两处现有 `<img>` 用法。
- `pnpm --filter storybook build` 通过。现有 chunk size 警告保留，不作为本次改造的新失败。
- 主会话复核历史探针，11 个历史版本的断言全部通过。
- 主会话复核文档与 pixel 探针，现有行为通过，旧缺陷按预期失败。
- 主会话运行真实消费者实验，A 与 B 的 `shadcn add`、dot bundle 和 pixel bundle 均通过。
