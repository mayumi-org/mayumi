# Agent-ready implementation review

Base: `52a6d3341e1bbd87f64858b3f6f7a18adaf9ff49`. Review HEAD: `7bcc92da54e54032d0d3da9f3a2f78fabc136034`.

## Verdict

The merged AR-0 through AR-3 implementation passes its local gates, but the review found a reader-facing source omission and guardrails that can report false success. The operator approved removing wall-clock and network-dependent checks before other fix rounds.

## Accepted fix: remove fragile checks

**Files.** `.github/workflows/ci.yml`, `apps/www/scripts/test-registry-consumer.mjs`, `apps/www/fixtures/registry-consumer/`, and the architecture plans under `docs/superpowers/plans/`.

**Scenario.** A consumer installation can fail because of registry access, package-manager behavior, or CLI prompts rather than a source defect. Wall-clock thresholds also vary with machine load. These failures do not provide a stable merge signal.

**Fix direction.** Delete the consumer installation script and fixture from the repository and CI. Replace permanent consumer assertions with the existing static payload tests. Keep performance sections in the plan only as deterministic output contracts, without elapsed-time thresholds or deployed-byte gates.

**Test to run first.** Run `registry/mayumi/registry-payload.test.ts` and `scripts/check-registry.mjs`. Confirm they still cover PixelWaveform packaging, five Button targets, and three direct CVA declarations. Then search for stale consumer-script and wall-clock references and run the full local CI equivalents.

## Coverage retained

- TypeScript AST closure for source imports and generated registry payloads.
- Static assertions for PixelWaveform, Button asset targets, and CVA declarations.
- VoicePlayer and PixelWaveform public behavior tests.
- Docs navigation, demo key, and source ownership closure tests.
- ESLint, both typechecks, Storybook, registry freshness, Next production build, and route trace checks.

One-off `shadcn add` experiments remain valid historical evidence for the packaging decision. They are not permanent checks.

## Proposed follow-ups awaiting approval

1. **Fixed: VoicePlayer omitted PixelWaveform source.** `apps/www/lib/docs-source.ts` now returns every TSX payload file, and the page renders each file with its path. `docs-closure.test.tsx` requires the complete ordered file list, and the built VoicePlayer HTML contains both implementation files.
2. **Fixed: Relative imports bypassed ownership boundaries.** `apps/www/eslint.config.mjs` now rejects both aliases and equivalent relative paths for registry-to-application and components-to-server-docs imports. `import-boundaries.test.ts` covers nine restricted forms and four allowed controls with the real ESLint API.
3. **Medium: Route trace accepts malformed input.** `apps/www/scripts/check-route-trace.mjs:6-21` accepts string or empty `files` and a missing build log. Validate input shape and required arguments first.
4. **Medium: Registry self-test misses branches.** `apps/www/scripts/check-registry.mjs:149-192` lacks module re-export and missing-file fixtures. Add those negative controls before changing the checker.
5. **Low: ReactDOM subpath false positive.** `apps/www/scripts/check-registry.mjs:123-127` checks implicit packages by full specifier. Compare the extracted package root and add a `react-dom/client` fixture.
6. **Low: Ownership documentation is stale.** `apps/www/AGENTS.md:19` omits `components/demos/impl/` test and Story locations. Update the existing globs without adding another permanent check.

CommonJS and TypeScript import-equals support is deferred until the repository uses those module forms. External URL availability checks and wall-clock performance gates remain excluded.

## Process gaps

- `master` and `bigsur` had no branch protection during review. Only the operator can make `ci` required.
- Full cloud live-lane evidence was not produced. Future evidence is limited to scenarios affected by the change.
- Deployment bytes and deployment time are not acceptance metrics.
