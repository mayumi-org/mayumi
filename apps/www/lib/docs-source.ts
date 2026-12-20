import { promises as fs } from "node:fs"
import path from "node:path"

import { docsMeta } from "./docs-meta"
import { registryPayloads } from "./registry-sources"

const demoSourceReaders = {
  "thinking-orb": () => fs.readFile(path.join(process.cwd(), "components/demos/impl/thinking-orb.tsx"), "utf8"),
  "click-ripple": () => fs.readFile(path.join(process.cwd(), "components/demos/impl/click-ripple.tsx"), "utf8"),
  "voice-input": () => fs.readFile(path.join(process.cwd(), "components/demos/impl/voice-input.tsx"), "utf8"),
  "ai-sheet-fill": () => fs.readFile(path.join(process.cwd(), "components/demos/impl/ai-sheet-fill.tsx"), "utf8"),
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
  const file = payload.files.find((entry) => entry.path.endsWith(".tsx"))
  if (!file) throw new Error(`Missing TSX source in registry payload: ${slug}`)
  return file.content
}
