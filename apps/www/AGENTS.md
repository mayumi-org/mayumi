<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Authoring rules

| Rule | Owner | Machine check |
| --- | --- | --- |
| Registry source and manifest define the install contract | `registry/mayumi/` and `registry.json` | `pnpm --filter www exec node scripts/check-registry.mjs`, plus `pnpm --filter www build` |
| `shadcn build` writes all generated registry payloads | `public/r/` | `pnpm --filter www exec shadcn build && git diff --exit-code apps/www/public/r` |
| `docsMeta` owns slugs, order, groups, and demo-only classification | `lib/docs-meta.ts` | `pnpm --filter www exec vitest run registry/mayumi/docs-closure.test.tsx` |
| `docs.tsx` owns server-only demo bindings | `lib/docs.tsx` | `pnpm typecheck` and the docs closure test |
| Tests and stories live beside their owning module | `registry/**/*.{test,stories}.{ts,tsx}` and `components/demos/impl/**/*.{test,stories}.{ts,tsx}` | `pnpm test` and `pnpm --filter storybook build` |
| Keep registry and client imports inside their ownership boundaries | `eslint.config.mjs` | `pnpm --filter www exec vitest run registry/mayumi/import-boundaries.test.ts` |
| Route traces exclude tests, stories, and dynamic filesystem warnings | `scripts/check-route-trace.mjs` | `pnpm --filter www exec vitest run registry/mayumi/route-trace.test.ts` and the CI route trace step |

When adding a component, create its source, registry entry, demo, docs entry, test, and story. Run `pnpm --filter www exec shadcn build` to regenerate payloads. Use the focused test beside the changed component before running the full verification commands above.
