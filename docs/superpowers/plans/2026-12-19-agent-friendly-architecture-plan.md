# Mayumi agent-friendly architecture plan

Make local component edits correct for registry consumers and docs readers. AR-0 migrates the lint toolchain. AR-1 removes duplicated docs facts. AR-2 closes the install contract. AR-3 consolidates docs source access. The PRs land in that order.

## How to read this

One box is one unit of work. Every box names the evidence that checks it. A nested box is a sub-step of the box above it. Check a box only when its evidence exists, a file, a log line, a screenshot, a test run, or a SHA. The body is a how-to. The appendices explain and record.

The program runs `pstack/skills/poteto-mode/playbooks/autopilot-stack.md`. The operator lands every PR. Every PR stops at merge-ready.

Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Perf boxes use deterministic output contracts without wall-clock thresholds or network-dependent installation.

## Program checklist

### Arm the program

- [ ] State the protocol and this plan to the operator, then stop. Start execution only on the operator's explicit go.
- [ ] Read these from trunk at program start. Re-read them at every tick. If pstack is not vendored, read the confirmed local plugin at `/Volumes/ORICO/Users/jiangwei/.claude/plugins/cache/cursor-plugins/pstack/0.15.36` and the operator skills at `/Volumes/ORICO/Users/jiangwei/.agents/skills`.
  - [ ] `git show origin/main:pstack/skills/poteto-mode/playbooks/autopilot-stack.md` when vendored. Otherwise read the local `autopilot-stack.md`.
  - [ ] `git show origin/main:pstack/skills/swarm/SKILL.md` when vendored. Otherwise read the local `swarm/SKILL.md`.
  - [ ] `git show origin/main:pstack/skills/poteto-mode/playbooks/opening-a-pr.md` when vendored. Otherwise read the local `opening-a-pr.md`.
  - [ ] `git show origin/main:pstack/skills/how/SKILL.md`, `interrogate/SKILL.md`, `technical-writing/SKILL.md`, `unslop/SKILL.md`, and `show-me-your-work/SKILL.md` when vendored. Otherwise read their local equivalents.
- [ ] On the operator's go, arm the audit tick as `/loop 1h` with the tick prompt below. Never leave the cadence to memory.
- [ ] Use this tick prompt, verbatim. "Re-read the execution playbook from trunk. Audit the operation against it and fix drift in this tick. Probe every active lane and judge progress by side effects only. Stand down a stuck lane and dispatch its replacement now. Then post a short status message to the operator in chat only when the audit found a tracked change that no earlier status message reported, such as a PR opened, a code-ready head, a round launched or closed, a verdict, a merge, a stuck agent and the action taken, a blocker added or cleared, or a decision only the operator can make. Name every such change and nothing else. Do not repeat a table, the merged list, or an unchanged blocker. If the audit found none, end the turn with no reply text. Either way, log this tick's row in your decision trail. The row names the items reported, or none."
- [ ] On the operator's hold or stand-down, send every owner a zero-writes order at once.

### Spawn owners

- [ ] Spawn one owner per PR with the full lifecycle the execution playbook names.
- [ ] Follow this dependency graph. Start dependent work only after its parent merges, or base it on the parent branch when the execution playbook stacks.
  - [ ] AR-0 branches from `bigsur` and carries the ESLint migration.
  - [ ] AR-1 branches from AR-0 and carries the architecture reports and plans.
  - [ ] AR-2 branches from AR-1 and carries the existing `voice-player.json` baseline repair.
  - [ ] AR-3 branches from AR-2.
- [ ] Hold the file boundaries. AR-0 touches ESLint configuration, package metadata, two Story files, and the CI lint step. AR-1 touches docs navigation, contributor guidance, README, docs closure tests, and program documents. AR-2 touches registry metadata, generated payloads, registry checks, component tests, and CI. AR-3 touches docs data access, demo-only implementations, route tracing, and their references.
- [ ] Hold the review gate. AR-1 and AR-3 change reader-visible content. They wait for the operator's review in chat with screenshots and a video before merge.

### PR mechanics, for every PR

- [ ] Resolve the forge once. Default to `gh`; if `command -v origin` succeeds and Origin can resolve the repository, use `origin pr` for every PR operation. Record any fallback to `gh`. Never require `gt`.
- [ ] Open the PR ready, never draft, per **Opening a PR**. Use the run's built-in PR tool when it has one, else `origin pr create --status open --base <base-branch>` or `gh pr create --base <base-branch>` according to the resolved forge. AR-1 targets the AR-0 branch. AR-2 targets the AR-1 branch. AR-3 targets the AR-2 branch.
- [ ] Run the repo's lint and typecheck once before the PR-facing push. Push with hooks on.
- [ ] Run `/deslop` before each commit and `/no-comments` before review.
- [ ] Triage every Bugbot and security-reviewer comment per `../references/bugbot-triage.md`.
- [ ] Rebase onto current trunk before the code-ready report and babysit. Keep that merge base in fix rounds. Rebase again only at merge prep, on a `git merge-tree` conflict with trunk, on a CI failure that comes from a change on trunk, or when a known concurrent change to the same files lands. Stack children rebase onto their parent branch.

### Verdict and merge, for every PR

- [ ] Run deterministic local gates and the PR's targeted live scenarios at the code-ready head. Use audit reviewers for the changed contracts and reader-visible behavior. A rebase or minor fix gets a single verifier at the new head, and a wording-only change gets none. The root audits the receipts in the merge-ready report before the verdict.
- [ ] Judge every finding by the execution playbook's blocking rule. The verdict is clean when none blocks. A failure on trunk behavior in a lane marked `Regression lane against trunk.` is recorded against trunk and does not block the PR. A new head gets a fresh verdict, except for results that stay valid under the patch-id rule in `playbooks/shipping.md`.
- [ ] Stop every PR at merge-ready. The operator lands the contiguous verified stack bottom-up. A restack that leaves `git patch-id` unchanged keeps the prior verdict.

### Boot recipe

Run only scenarios that exercise behavior changed by the PR. Use a local worktree and browser for reader-visible changes, and local scripts for deterministic contract checks. Save screenshots for review-gated UI changes.

- [ ] `git fetch origin <head-branch> && git checkout <head SHA>`.
- [ ] Install with Node 22 and pnpm 11.9.0. Start the docs app only for browser scenarios.
- [ ] Save review screenshots and video under `/tmp/swarm-<pr-id>/review/` when the PR has a review gate.

## Migrate the lint toolchain (AR-0)

**Depends on.** None.

**Files.**

- [ ] Edit `apps/www/eslint.config.mjs` and `apps/www/package.json`.
- [ ] Edit `pnpm-workspace.yaml` and `pnpm-lock.yaml`.
- [ ] Edit `apps/www/registry/mayumi/ui/bento-demo.stories.tsx` and `traffic-lights.stories.tsx`.
- [ ] Edit `.github/workflows/ci.yml` to run lint before the registry and build checks.

**Build.**

- [ ] Replace `eslint-config-next` with `@aiou/eslint-config` and upgrade ESLint to 10. Keep `@aiou/eslint-ignore` and `@aiou/eslint-plugin-progress` as direct development dependencies.
- [ ] Disable formatting, SSR global-access bans, and rules that conflict with existing public exports and test conventions. Ignore generated `public/r`. Point Tailwind at `app/globals.css` through the documented option. The new snapshot does not need a final settings override.
- [ ] Remove the unused Ellipsis import and change three Story callbacks from `console.log` to `console.warn`.
- [ ] Scope the remaining peer compatibility declaration to `eslint-plugin-jsx-a11y>eslint` version 10. The new snapshot needs no TypeScript peer declaration.
- [ ] Record exact package and version entries under `minimumReleaseAgeExclude` with the operator's request and removal after 2027-04-18. Do not use `minimumReleaseAge: 0` or widen the exception to unrelated packages.

**You see.**

- [ ] `pnpm --filter www lint` prints 0 errors and 167 warnings. Source files remain linted while `public/r`, `.next`, `out`, `build`, `next-env.d.ts`, and `storybook-static` are ignored. `pnpm peers check` reports no issues.

**Verify, unit.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Perf boxes use deterministic output contracts without wall-clock thresholds or network-dependent installation.

- [ ] Run `pnpm --filter www lint`, `pnpm peers check`, `pnpm test`, and `pnpm typecheck`. Preserve 50 test files and 235 passing cases.
- [ ] Verify the unused-import and console rules fail on their pre-fix revisions. Verify `public/r/button.json` is ignored and `registry/mayumi/ui/button.tsx` is linted with `ESLint.isPathIgnored`.
- [ ] Run `pnpm --filter storybook build` and `pnpm --filter www build`. Keep the two existing dynamic filesystem warnings for AR-3.

**Verify, live.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Perf boxes use deterministic output contracts without wall-clock thresholds or network-dependent installation. Ten lanes on `local verification` at the PR head, per the boot recipe. Run only the named local scenarios; no cloud VM or network installation is required.

- [ ] Lane 1. Regression lane against trunk. Run the original and replacement lint configs. Save `lint-regression.png`. Pass when trunk records 0 errors and 3 warnings while head records 0 errors and 167 warnings with the four small fixes.
- [ ] Lane 2. Lint registry and demo source files. Save `lint-source-files.png`. Pass when `registry/mayumi/ui/button.tsx` and `components/demos/button-demo.tsx` are linted.
- [ ] Lane 3. Inspect generated and build-output ignores. Save `lint-generated-ignores.png`. Pass when `public/r`, `.next`, `out`, `build`, `next-env.d.ts`, and `storybook-static` are ignored.
- [ ] Lane 4. Reintroduce the unused Ellipsis import in scratch. Save `lint-unused-negative.png`. Pass when `unused-imports/no-unused-imports` fails on that file.
- [ ] Lane 5. Reintroduce one `console.log` callback in scratch. Save `lint-console-negative.png`. Pass when `no-console` fails on that Story.
- [ ] Lane 6. Check Tailwind warnings and the CSS entry. Save `lint-tailwind.png`. Pass when the config loads `app/globals.css` and reports existing arbitrary-value and class-order warnings without reading `src/style.css`.
- [ ] Lane 7. Run the peer dependency check. Save `lint-peers.png`. Pass when `pnpm peers check` prints `No peer dependency issues found` with only the scoped a11y declaration.
- [ ] Lane 8. Run the full unit and type suites. Save `lint-tests-types.png`. Pass when 235 tests and both TypeScript projects pass.
- [ ] Lane 9. Build Storybook and inspect the TrafficLights callbacks. Save `lint-storybook.png`. Pass when the build exits 0 and all three callbacks emit through `console.warn`.
- [ ] Lane 10. Build the docs app. Save `lint-next-build.png`. Pass when all 49 static pages generate and only the two known dynamic filesystem warnings remain.

**Verify, perf.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Perf boxes use deterministic output contracts without wall-clock thresholds or network-dependent installation.

- [ ] Metric. Use lint exit status, error count, and source coverage. Do not measure elapsed time.
- [ ] Probe. Run lint once at the PR head with the committed config.
- [ ] Baseline. Preserve the known 0-error baseline and confirm generated directories remain ignored.
- [ ] Rule. Lint must exit 0 and preserve source coverage. Do not use wall-clock thresholds.

**Review gate.** None. AR-0 is not review-gated.

**Merge.**

- [ ] Root's clean verdict at the exact head SHA.
- [ ] Bugbot triage done.
- [ ] Rebased onto current trunk after the verdict, patch-id unchanged.
- [ ] Stop at merge-ready. The operator lands AR-0 before AR-1 continues.

## Remove duplicated docs facts (AR-1)

**Depends on.** AR-0.

**Files.**

- [ ] Edit `apps/www/components/docs-nav.tsx`.
- [ ] Create `apps/www/registry/mayumi/docs-closure.test.tsx`.
- [ ] Edit `apps/www/AGENTS.md`.
- [ ] Edit `README.md`.
- [ ] Create `docs/agent-friendly/architecture-review-2026-12-18.html` and `docs/agent-friendly/architecture-comparison-2026-12-19.html`.
- [ ] Create `docs/superpowers/plans/2026-12-19-agent-safety-proposal.md`, `2026-12-19-architecture-target-proposal.md`, and `2026-12-19-agent-friendly-architecture-plan.md`.

**Build.**

- [ ] Add the failing docs closure test first. Then delete `GROUPS` and derive ordered unique groups from `entries` in `DocsNav`.
- [ ] Delete the numeric component count from README. Document the registry owner, test locations, and verification commands in `AGENTS.md` without changing the generated Next.js block.

**You see.**

- [ ] Line Chart appears under `数据展示` in desktop and mobile sidebars. All 44 docs entries remain reachable. README no longer claims 41 components.

**Verify, unit.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Perf boxes use deterministic output contracts without wall-clock thresholds or network-dependent installation.

- [ ] `docs-closure.test.tsx` fails on the old `GROUPS` omission and passes after derivation. It catches missing and stale demo keys in both directions. Run `pnpm --filter www exec vitest run registry/mayumi/docs-closure.test.tsx`.
- [ ] Run `pnpm test`, `pnpm typecheck`, and `pnpm --filter www lint`. Preserve the baseline of 0 lint errors.

**Verify, live.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Perf boxes use deterministic output contracts without wall-clock thresholds or network-dependent installation. Ten lanes on `local verification` at the PR head, per the boot recipe. Run only the named local scenarios; no cloud VM or network installation is required.

- [ ] Lane 1. Regression lane against trunk. Open `/components/line-chart` at trunk and head. Save `line-chart-regression.png`. Pass when trunk records the missing sidebar group and head shows Line Chart under `数据展示` with the same working page content.
- [ ] Lane 2. Render every docs entry in `DocsNav`. Save `all-docs-entries.png`. Pass when all 44 links and all five groups are present with no duplicate group.
- [ ] Lane 3. Search for Line Chart in the sidebar. Save `line-chart-search.png`. Pass when exactly one matching sidebar link remains visible and opens the correct route.
- [ ] Lane 4. Open the mobile navigation. Save `mobile-line-chart.png`. Pass when Line Chart appears under `数据展示` and the drawer closes after selection.
- [ ] Lane 5. Open ⌘K and select Line Chart. Save `command-line-chart.png`. Pass when the existing command-menu behavior still opens `/components/line-chart`.
- [ ] Lane 6. Open the Line Chart route directly. Save `line-chart-direct.png`. Pass when the chart demo and notes render without a server error.
- [ ] Lane 7. Read README quick start. Save `readme-without-count.png`. Pass when no numeric component count remains and the install commands are unchanged.
- [ ] Lane 8. Visit all 44 component routes. Save `docs-route-sweep.png`. Pass when every route renders its mapped demo without a missing-demo error.
- [ ] Lane 9. Navigate the sidebar by keyboard. Save `sidebar-keyboard.png`. Pass when focus order reaches Line Chart and Enter opens it.
- [ ] Lane 10. Compare desktop and mobile group order. Save `responsive-groups.png`. Pass when both preserve `docsMeta` order and include `数据展示`.

**Verify, perf.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Perf boxes use deterministic output contracts without wall-clock thresholds or network-dependent installation.

- [ ] Metric. Use build exit status and generated page count. Do not measure elapsed time.
- [ ] Probe. Run the production build once at the PR head.
- [ ] Baseline. Require the same 49 static pages as trunk.
- [ ] Rule. The production build must exit 0 and generate all 49 static pages. Do not use build-time thresholds.

**Review gate.** The operator reviews before merge.

- [ ] Copy lane 1, lane 2, and lane 4 screenshots into `/tmp/swarm-AR-1/review/AR-1-review-line-chart.png`, `AR-1-review-all-docs.png`, and `AR-1-review-mobile.png`.
- [ ] Record a 30 to 60 second video of the sidebar and mobile navigation. Save it as `/tmp/swarm-AR-1/review/AR-1-review.mp4`.
- [ ] Post the screenshots and the video in chat. Stop at merge-ready. Wait for the operator's click.

**Merge.**

- [ ] Root's clean verdict at the exact head SHA.
- [ ] Bugbot triage done.
- [ ] Rebased onto current trunk after the verdict, patch-id unchanged.
- [ ] Stop at merge-ready. The operator lands AR-1 before AR-2 continues.

## Close the registry install contract (AR-2)

**Depends on.** AR-1.

**Files.**

- [ ] Edit `apps/www/registry.json`.
- [ ] Regenerate `apps/www/public/r/registry.json`, `voice-player.json`, `button.json`, `badge.json`, `dialog.json`, `segmented-control.json`, and `command.json` when the import-style change affects it.
- [ ] Create `apps/www/scripts/check-registry.mjs`.
- [ ] Create `apps/www/registry/mayumi/registry-payload.test.ts`.
- [ ] Edit `apps/www/registry/mayumi/ui/voice-player.test.tsx` and create `pixel-waveform.test.tsx`.
- [ ] Edit `apps/www/registry/mayumi/ui/command.tsx` only to unify cross-file imports.
- [ ] Edit `.github/workflows/ci.yml`.

**Build.**

- [ ] Add the closure checker and static payload regressions first. Prove four import metadata failures and five Button asset target failures while freshness passes.
- [ ] Add `pixel-waveform.tsx` to voice-player, add CVA to Badge, Dialog, and Segmented Control, and move five Button targets to `~/registry/mayumi/ui/fingerprints/`.
- [ ] Add public-role VoicePlayer pixel coverage and PixelWaveform state coverage. Add registry checks, lint, and Storybook build to CI.

**You see.**

- [ ] Static payload checks cover PixelWaveform, all five Button targets, and direct CVA declarations. The closure checker prints `0 issue(s)` and the full CI job is green.

**Verify, unit.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Perf boxes use deterministic output contracts without wall-clock thresholds or network-dependent installation.

- [ ] `registry-payload.test.ts` covers relative, alias, multiline, type, re-export, dynamic, opaque dynamic, missing target, and positive declared-dependency cases. Run `pnpm --filter www exec vitest run registry/mayumi/registry-payload.test.ts` and `pnpm --filter www exec node scripts/check-registry.mjs`.
- [ ] VoicePlayer pixel roles change from idle to speaking. PixelWaveform exposes every documented state. Run `pnpm --filter www exec vitest run registry/mayumi/ui/voice-player.test.tsx registry/mayumi/ui/pixel-waveform.test.tsx`.
- [ ] Run `pnpm test`, `pnpm typecheck`, `pnpm --filter www lint`, and `pnpm --filter storybook build`.

**Verify, live.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Perf boxes use deterministic output contracts without wall-clock thresholds or network-dependent installation. Ten lanes on `local verification` at the PR head, per the boot recipe.

- [ ] Lane 1. Regression lane against trunk. Run the AST closure check on the old manifest. Save `registry-closure-regression.png`. Pass when it reports the four import metadata gaps.
- [ ] Lane 2. Remove PixelWaveform from a scratch manifest. Save `registry-pixel-negative.png`. Pass when closure reports `voice-player -> pixel-waveform`.
- [ ] Lane 3. Inspect Button payload targets. Save `registry-button-targets.png`. Pass when all five PNGs use `~/registry/mayumi/ui/fingerprints/`.
- [ ] Lane 4. Inspect Badge, Dialog, and Segmented Control. Save `registry-cva-declarations.png`. Pass when each declares `class-variance-authority`.
- [ ] Lane 5. Run freshness against a source-only change. Save `registry-freshness-negative.png`. Pass when the generated payload diff fails the check.
- [ ] Lane 6. Run a manifest-only omission. Save `registry-closure-negative.png`. Pass when closure fails while freshness stays clean.
- [ ] Lane 7. Drive the docs VoicePlayer pixel demo through playback. Save `docs-pixel-playback.png`. Pass when the accessible waveform state changes from idle to speaking.
- [ ] Lane 8. Exercise the default dot control. Save `docs-dot-control.png`. Pass when playback and the static waveform still work.
- [ ] Lane 9. Inspect Command and Activity Bar dependency declarations. Save `registry-positive-controls.png`. Pass when their sibling registry dependencies resolve in the manifest.
- [ ] Lane 10. Build the registry and docs app. Save `registry-static-build.png`. Pass when all 49 static pages generate and the full CI job is green.

**Verify, perf.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Perf boxes use deterministic output contracts without wall-clock thresholds or network-dependent installation.

- [ ] Metric. Use closure issue counts and static file, dependency, and target assertions. Do not measure installation time.
- [ ] Probe. Run the AST checker and static payload tests once at the PR head.
- [ ] Baseline. Reproduce the four historical import gaps and five incorrect Button targets in scratch.
- [ ] Rule. Validate file, dependency, and target correctness from static payloads. Do not measure installation time or require network installation.

**Review gate.** None. AR-2 is not review-gated.

**Merge.**

- [ ] Root's clean verdict at the exact head SHA.
- [ ] Bugbot triage done.
- [ ] Rebased onto current trunk and AR-1 after the verdict, patch-id unchanged.
- [ ] Stop at merge-ready. The operator lands AR-2 before AR-3 continues. The operator can then require `ci` on `master` and `bigsur` through branch protection.

## Consolidate docs source access (AR-3)

**Depends on.** AR-2.

**Files.**

- [ ] Edit `apps/www/lib/docs-meta.ts` and `apps/www/lib/docs.tsx`.
- [ ] Create `apps/www/lib/docs-source.ts`.
- [ ] Edit `apps/www/app/components/[slug]/page.tsx`.
- [ ] Edit `apps/www/eslint.config.mjs`.
- [ ] Move demo-only implementations from `apps/www/registry/mayumi/ui/` to `apps/www/components/demos/impl/` and update their importers and stories.
- [ ] Create `apps/www/scripts/check-route-trace.mjs`.
- [ ] Edit `apps/www/registry/mayumi/docs-closure.test.tsx` for the new implementation paths.
- [ ] Edit `.github/workflows/ci.yml` to add the route trace check.

**Build.**

- [ ] Preserve literal slugs with `as const satisfies readonly DocMeta[]`. Derive `DocSlug` and type `demos` as `Record<DocSlug, ComponentType>`.
- [ ] Read registry source from generated payloads and demo-only source from literal implementation paths in `docs-source.ts`. Delete free-form `sourcePath` and direct page filesystem access.
- [ ] Move demo-only implementations out of the installable UI directory. Add ESLint boundaries and a route trace check without adding a `server-only` dependency.

**You see.**

- [ ] The source panel matches the install payload for registry components and shows real implementations for demo-only pages. The build emits no dynamic filesystem warning, and the route NFT contains no tests or stories.

**Verify, unit.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Perf boxes use deterministic output contracts without wall-clock thresholds or network-dependent installation.

- [ ] `docs-closure.test.tsx` covers docs and demo keys, all groups, source ownership, and demo-only implementation paths. Run `pnpm --filter www exec vitest run registry/mayumi/docs-closure.test.tsx`.
- [ ] Run `pnpm test`, `pnpm typecheck`, `pnpm --filter www lint`, `pnpm --filter storybook build`, and `pnpm --filter www exec node scripts/check-registry.mjs`.
- [ ] `check-route-trace.mjs` fails on the old NFT with tests and stories and passes on the new NFT. It rejects either dynamic filesystem warning.

**Verify, live.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Perf boxes use deterministic output contracts without wall-clock thresholds or network-dependent installation. Ten lanes on `local verification` at the PR head, per the boot recipe. Run only the named local scenarios; no cloud VM or network installation is required.

- [ ] Lane 1. Regression lane against trunk. Compare VoicePlayer source and installed payload at trunk and head. Save `source-payload-regression.png`. Pass when trunk records the stale payload and head shows identical source text in the page and payload.
- [ ] Lane 2. Open VoicePlayer source. Save `voice-player-source.png`. Pass when the source panel includes PixelWaveform and matches `public/r/voice-player.json` content.
- [ ] Lane 3. Open Thinking Orb source. Save `thinking-orb-source.png`. Pass when the page shows the real implementation from `components/demos/impl/` rather than the wrapper demo.
- [ ] Lane 4. Open Click Ripple source. Save `click-ripple-source.png`. Pass when the page shows the real implementation and its demo still renders.
- [ ] Lane 5. Open Voice Input source. Save `voice-input-source.png`. Pass when the page shows the real composition and PixelWaveform remains packaged with VoicePlayer.
- [ ] Lane 6. Open AI Sheet Fill source. Save `ai-fill-source.png`. Pass when the page shows the real implementation and the demo still renders.
- [ ] Lane 7. Visit all 44 component routes. Save `source-route-sweep.png`. Pass when every route renders without filesystem or missing-demo errors.
- [ ] Lane 8. Inspect the client navigation bundle. Save `client-navigation-bundle.png`. Pass when it contains `docsMeta` but not the server-only demo map or all demo implementations.
- [ ] Lane 9. Inspect the route NFT and build log. Save `route-trace-clean.png`. Pass when no test, Story, or dynamic filesystem warning appears.
- [ ] Lane 10. Run the production build and inspect all static paths. Save `static-routes-clean.png`. Pass when all 44 component pages remain SSG and the build exits 0.

**Verify, perf.** Tests alone are not sufficient verification. A PR is verified only when its unit, live, and perf boxes are all checked. Perf boxes use deterministic output contracts without wall-clock thresholds or network-dependent installation.

- [ ] Metric. Use route NFT file count, warning count, and static page count. Do not measure time or deployed bytes.
- [ ] Probe. Run one production build and inspect the same component-route NFT and build log.
- [ ] Baseline. Compare against the historical 901-file trace with tests, Stories, and two dynamic filesystem warnings.
- [ ] Rule. Route NFT must stay below 901 files and contain no test or Story. Do not use build-time, deployment-time, or deployed-byte gates.

**Review gate.** The operator reviews before merge.

- [ ] Copy lane 2, lane 3, and lane 9 screenshots into `/tmp/swarm-AR-3/review/AR-3-review-voice-source.png`, `AR-3-review-demo-source.png`, and `AR-3-review-route-trace.png`.
- [ ] Record a 30 to 60 second video of registry and demo-only source panels. Save it as `/tmp/swarm-AR-3/review/AR-3-review.mp4`.
- [ ] Post the screenshots and the video in chat. Stop at merge-ready. Wait for the operator's click.

**Merge.**

- [ ] Root's clean verdict at the exact head SHA.
- [ ] Bugbot triage done.
- [ ] Rebased onto current trunk, AR-1, and AR-2 after the verdict, patch-id unchanged.
- [ ] Stop at merge-ready. The operator lands AR-3 last.

## Close the program

- [ ] Every box above is checked with its evidence.
- [ ] Reply to the operator with the report the execution playbook names.

## Appendix A. Prototype evidence

- ESLint migration. `/tmp/mayumi-eslint-snapshot-125246` uses the three `20261219125246` snapshot packages with ESLint 10 and a fresh lockfile. Incremental migration reduced 4315 errors to 4 errors before two small Story fixes. Final lint has 0 errors and 167 warnings. Peer check, 235 tests, both typechecks, Storybook build, and the 49-page Next build pass. Logs are `/tmp/mayumi-aiou-125246-lint.log` and `/tmp/mayumi-aiou-125246-verification.log`.
- Registry history. Base `52a6d3341e1bbd87f64858b3f6f7a18adaf9ff49`. `/tmp/mayumi-history-evidence/verify.mjs` passed 11 historical revision checks.
- Docs and behavior. `/tmp/mayumi-docs-test-probes/run-probes.sh` produced `PASS existing-voice-player`, `EXPECTED FAIL docs-closure`, `PASS pixel-present`, and `EXPECTED FAIL pixel-removed`.
- Registry closure. `/tmp/mayumi-registry-probes/check-registry.mjs` found four import metadata gaps and passed its import-form self-test.
- Consumer variants. `/tmp/mayumi-registry-probes/packaging-summary-A.json` and `packaging-summary-B.json` both record successful add, dot, and pixel results after the Button target correction. Variant A is selected because it adds no public item.
- Deployment bytes and timing are not acceptance metrics. AR-3 claims only the observed route trace contents and successful static build.
- The six undocumented registry items remain outside scope unless the operator adds a documentation program.

## Appendix B. Alternatives rejected

- Independent PixelWaveform item. It passed the consumer probe but adds a public registry entry and docs contract that the current behavior does not need.
- Full metadata generation. It adds a generator and runtime whitelist before a closure check can provide the required evidence.
- A shared test directory migration. The existing colocated tests and glob already provide discovery and focused commands.
- A new `server-only` package. Existing ESLint boundaries can enforce the import direction without a new dependency.
- Six new component documentation pages. This is a separate product decision and is not required for the mechanical contracts.
- Requiring documentation fixes without executable checks. The plan derives duplicated facts and tests public behavior instead.

## Appendix C. Risks

- AR-0. The three snapshot packages and their newest transitive dependencies do not pass the repository's normal release-age window. The workspace exception must name the snapshot, the operator's request, and the expiry after the normal window. Remove the exact `minimumReleaseAgeExclude` entries at that expiry and rerun a frozen-lockfile install.
- AR-0. The a11y peer declaration is compatibility evidence, not upstream support. Recheck it when `eslint-plugin-jsx-a11y` supports ESLint 10 or `@antfu/eslint-config` stops installing it by default, then remove the declaration.
- AR-0. Snapshot `20261219125246` fixes the Tailwind path and TypeScript peer issue. The a11y optional peer still comes from `@antfu/eslint-config@10.0.0` even with a fresh lockfile. Keep the scoped a11y declaration until upstream removes or updates that peer.
- AR-1. A derived group order can change navigation order. Lane 10 compares desktop and mobile order with `docsMeta`.
- AR-2. Permanent checks validate the manifest and generated payloads statically. One-off consumer experiments informed the contract but are not CI dependencies.
- AR-3. Static source imports can change bundle contents. Targeted scenarios inspect routes, the client bundle, NFT, and build output.
- All PRs. Live evidence is limited to changed behavior and uses local scenarios. Wall-clock timing and network-dependent installation are not gates.
- Branch protection. Only the operator can require `ci`. Until that setting exists, red checks can merge.

## Appendix D. Links and reading list

- Read `apps/www/AGENTS.md` and the relevant Next.js 16.3.2 guide under `apps/www/node_modules/next/dist/docs/` before editing the route.
- AR-1 and AR-3 read `pstack/skills/how/SKILL.md`. AR-2 and AR-3 read `pstack/skills/interrogate/SKILL.md` for contested checks.
- Every PR reads `pstack/skills/poteto-mode/playbooks/refactoring.md`, `opening-a-pr.md`, and `pstack/skills/show-me-your-work/SKILL.md`.
- Decision trails stay local unless the operator requests an auditable committed trail. Record the base SHA, each head SHA, probe paths, and targeted review evidence.
