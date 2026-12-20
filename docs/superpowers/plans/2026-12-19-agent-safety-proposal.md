# Agent safety proposal

## Goal

Make the shortest correct local change also correct for Mayumi's registry consumers and docs readers. Add machine checks only for mistake classes with repeated evidence.

Base SHA: `52a6d3341e1bbd87f64858b3f6f7a18adaf9ff49`.

The working tree separately contains the one-file `voice-player.json` freshness repair. This proposal does not change product code.

## Data shape

The registry checker consumes three existing shapes.

```ts
type RegistryItem = {
  name: string
  files: { path: string }[]
  dependencies?: string[]
  registryDependencies?: string[]
}

type ImportEdge = {
  specifier: string
  kind: "static" | "type" | "side-effect" | "re-export" | "dynamic" | "opaque-dynamic"
  line: number
}

type ClosureIssue = {
  item: string
  kind: "missing-source" | "missing-file" | "unpackaged-file" | "missing-registry-dependency" | "missing-package-dependency" | "misplaced-target" | "opaque-dynamic"
  target: string
  location: string
}
```

`RegistryItem` defines what a consumer receives. `ImportEdge` defines what the source needs. `ClosureIssue` reports the difference with a file and line.

## Class 1. Source changes landed without regenerated artifacts

### Evidence

- `3508aa7f26a4` changed `slider.tsx` and `window.tsx` without updating their payloads. `376d9f3fc777` repaired both.
- `1ea4c6e81352` added four components and changed two components without complete payloads. `9e12b819f7a7` repaired eight files.
- `53995e7d081f` changed `voice-player.tsx` without regenerating `voice-player.json`.

The historical checker verified all artifact assertions across these defective and repaired revisions. See `/tmp/mayumi-history-evidence/artifact-audit.txt`.

### Decision

Keep the existing CI freshness check. Make the `ci` check required on `master` and `bigsur` through branch protection.

The check already fails on this class. No new abstraction earns its place.

```bash
pnpm --filter www exec shadcn build
git diff --exit-code -- apps/www/public/r
test -z "$(git status --porcelain -- apps/www/public/r)"
```

The working tree's regenerated `voice-player.json` passed the equivalent local idempotence check. The exact CI diff gate still needs a clean committed tree.

## Class 2. Registry dependency metadata drifted from imports

### Evidence

- `944dffe603a1` added CVA to Dialog without declaring `class-variance-authority`.
- `a95831f0c2ea` repeated the omission for Segmented Control.
- `3524942ee733` introduced Badge with the same omission.
- `53995e7d081f` added the static PixelWaveform import without shipping the module or declaring a registry dependency.
- The consumer probe also found that Button's five PNG files install under `components/ui/fingerprints`, while `button.tsx` resolves them under `registry/mayumi/ui/fingerprints`.

The source typecheck cannot see these omissions. The monorepo already resolves every imported package and file.

### Probe

The throwaway checker is `/tmp/mayumi-registry-probes/check-registry.mjs`.

It covers relative imports, `@/registry/mayumi/*` aliases, multiline imports, type imports, re-exports, dynamic imports with static specifiers, and opaque dynamic imports. Its self-test includes a declared-dependency positive control.

Current output:

```text
ISSUE missing-package-dependency badge -> class-variance-authority at registry/mayumi/ui/badge.tsx:1
ISSUE missing-package-dependency dialog -> class-variance-authority at registry/mayumi/ui/dialog.tsx:2
ISSUE missing-package-dependency segmented-control -> class-variance-authority at registry/mayumi/ui/segmented-control.tsx:2
ISSUE unpackaged-file voice-player -> pixel-waveform at registry/mayumi/ui/voice-player.tsx:9 [registry/mayumi/ui/pixel-waveform.tsx]
4 issue(s)
```

`shadcn build` exits 0 on the same input. The probe therefore proves a gap that freshness does not cover.

The real `shadcn add` baseline produced both dot and pixel resolution failures for PixelWaveform. It also produced five resolution failures for `./fingerprints/print-*.png`. This asset target defect is part of the same registry metadata class.

### Decision

Add a TypeScript-AST-based closure checker at the registry boundary. Run it against source and generated payloads in CI.

The permanent test home is `apps/www/registry/mayumi/registry-payload.test.ts`. The existing Vitest glob discovers it. A standalone script can own the checker so CI and tests share one implementation.

The checker must enforce these rules.

1. A relative or `@/registry/mayumi/*` import must resolve to a file in the same item or to an item named in `registryDependencies`.
2. A referenced registry item must exist.
3. An external package import must appear in `dependencies`, except explicit runtime-provided packages such as React.
4. An opaque dynamic import must fail with its file and line. The checker must not silently ignore it.
5. The generated `public/r/<name>.json` payload must pass the same closure rules.
6. An explicit file `target` must match the path that importers use after installation. Button's five PNG targets must be `~/registry/mayumi/ui/fingerprints/`.

Use a consumer fixture for changed payloads. Run `shadcn add` in a project that cannot resolve `apps/www/node_modules`, then run `tsc --noEmit`. This verifies observable installation behavior rather than reproducing the checker's assumptions.

### PixelWaveform decision

Choose variant A. Add `pixel-waveform.tsx` to the voice-player `files` array.

Both variants passed the real consumer experiment after the probe isolated the separate Button asset fix.

```text
A: shadcn add=0, dotResolution=0, pixelResolution=0
B: shadcn add=0, dotResolution=0, pixelResolution=0
```

Variant A avoids a new public registry item and preserves the current docs contract. Variant B remains available if PixelWaveform later needs an independent install page.

Verified artifacts are `/tmp/mayumi-registry-probes/packaging-summary-A.json` and `/tmp/mayumi-registry-probes/packaging-summary-B.json`.

## Class 3. Hand-maintained docs catalogs drifted

### Evidence

- `7c9a6024d1be` added Line Chart and `数据展示`. `docs-nav.tsx:14` never gained that group.
- `94fb87244ac5` increased the UI count to 42 while the README remained at 41.
- `1ea4c6e81352` increased the UI count to 46 while the README remained at 41.

### Probe

The throwaway test is `/tmp/mayumi-docs-test-probes/docs-closure.test.tsx`.

It renders the real `DocsNav` and checks both directions of the docs and demo relationship.

```ts
expect(groupClosureErrors(docsMeta, renderedGroups)).toEqual([])
for (const entry of docsMeta) {
  expect(container.querySelector(`a[href="/components/${entry.slug}"]`)).toHaveTextContent(entry.title)
}
expect(demoClosureErrors(docsMeta.map((entry) => entry.slug), currentDemoKeys())).toEqual([])
```

Current result:

```text
FAIL renders every docsMeta group and entry in DocsNav
  expected [ 'missing rendered group: 数据展示' ] to deeply equal []
PASS has a demos key for every docsMeta slug and no stale keys
PASS detects a new valid group omitted from DocsNav
PASS detects a stale demo key
```

### Decision

Derive the rendered groups from the `entries` passed to `DocsNav`. Keep the current `docsMeta` order. Do not maintain a second `GROUPS` array.

Add the render and demo closure test at `apps/www/registry/mayumi/docs-closure.test.tsx`. Vitest already discovers this location.

Remove the numeric component count from README prose. The registry owns that fact. A test that compares two hand-written numbers would preserve the duplication.

Keep `docs.tsx` as the server-only demo owner. Its separation prevents client components from importing every demo. The closure test provides the missing integrity check without changing that boundary.

## Pixel behavior regression test

The pixel behavior gap belongs to the VoicePlayer registry change, so it does not need a separate historical mistake class.

Add the probe's public-interface assertion to `voice-player.test.tsx`.

```ts
render(<VoicePlayer src="/voice.mp3" title="设计摘要" waveform="pixel" duration={12} />)
expect(screen.getByRole("img", { name: "voice waveform: idle" })).toBeInTheDocument()
expect(document.querySelector('[data-slot="voice-waveform"]')).not.toBeInTheDocument()

fireEvent.click(screen.getByRole("button", { name: "播放" }))
fireEvent.play(document.querySelector("audio") as HTMLAudioElement)

expect(screen.getByRole("img", { name: "voice waveform: speaking" })).toBeInTheDocument()
```

Observed results:

```text
Pixel branch present: 2 passed
Pixel branch removed by the scratch-only transform: 1 failed, 1 passed
Default dot control: passed in both runs
```

The test observes roles and state that a consumer can read. It does not assert internal drawing calls.

## Test and directory placement

Keep tests beside their owning modules. The existing `registry/**/*.test.{ts,tsx}` glob is sufficient.

- Put VoicePlayer behavior in `registry/mayumi/ui/voice-player.test.tsx`.
- Put PixelWaveform state coverage in `registry/mayumi/ui/pixel-waveform.test.tsx` when that module's packaging is settled.
- Put docs and registry contract tests in `registry/mayumi/`.
- Keep the consumer installation fixture separate from the unit-test glob. Run it through its own CI command.

No source or test directory move is required for these checks.

## Acceptance evidence for the implementation

A guard is acceptable only with these results.

- The closure checker fails on the current four import metadata gaps while freshness passes.
- The consumer fixture also fails on Button's five asset targets.
- The checker passes after the manifest and packaging fixes.
- The consumer fixture reproduces the baseline missing-module and missing-asset failures and passes after the chosen PixelWaveform packaging and Button target fixes.
- The docs test fails on the current `GROUPS` omission and passes after groups are derived.
- The pixel behavior test fails when the branch is removed and passes with it present.
- The full `pnpm test`, `pnpm typecheck`, registry freshness check, and production build pass.
- Branch protection makes the completed CI job required. Until then, a red job can still merge.

## Scratch artifacts

All probes are throwaway artifacts.

- `/tmp/mayumi-history-evidence/`
- `/tmp/mayumi-registry-probes/`
- `/tmp/mayumi-docs-test-probes/`
