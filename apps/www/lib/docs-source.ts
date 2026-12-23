import { promises as fs } from "node:fs"
import path from "node:path"

import { docsMeta } from "./docs-meta"
import { registryPayloads } from "./registry-sources"

const demoSourceReaders = {
  "thinking-orb": async () => [
    {
      path: "components/demos/impl/thinking-orb.tsx",
      content: await fs.readFile(
        path.join(process.cwd(), "components/demos/impl/thinking-orb.tsx"),
        "utf8"
      ),
    },
  ],
  "click-ripple": async () => [
    {
      path: "components/demos/impl/click-ripple.tsx",
      content: await fs.readFile(
        path.join(process.cwd(), "components/demos/impl/click-ripple.tsx"),
        "utf8"
      ),
    },
  ],
  "voice-input": async () => [
    {
      path: "components/demos/impl/voice-input.tsx",
      content: await fs.readFile(
        path.join(process.cwd(), "components/demos/impl/voice-input.tsx"),
        "utf8"
      ),
    },
  ],
  "ai-sheet-fill": async () => [
    {
      path: "components/demos/impl/ai-sheet-fill.tsx",
      content: await fs.readFile(
        path.join(process.cwd(), "components/demos/impl/ai-sheet-fill.tsx"),
        "utf8"
      ),
    },
  ],
} as const

export async function getDocSource(slug: string) {
  const meta = docsMeta.find((entry) => entry.slug === slug)
  if (!meta) throw new Error(`Unknown component slug: ${slug}`)
  if ("demoOnly" in meta && meta.demoOnly) {
    return demoSourceReaders[slug as keyof typeof demoSourceReaders]()
  }
  const payload = registryPayloads[slug as keyof typeof registryPayloads] as
    | { files: { path: string; content: string }[] }
    | undefined
  if (!payload) throw new Error(`Missing registry payload: ${slug}`)
  const files = payload.files.filter((entry) => entry.path.endsWith(".tsx"))
  if (files.length === 0) throw new Error(`Missing TSX source in registry payload: ${slug}`)
  return files.map((file) => ({ path: file.path, content: file.content }))
}
