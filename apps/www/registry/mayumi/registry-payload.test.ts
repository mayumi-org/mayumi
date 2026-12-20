import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const appRoot = process.cwd()
const checker = path.join(appRoot, "scripts/check-registry.mjs")
const registry = JSON.parse(fs.readFileSync(path.join(appRoot, "registry.json"), "utf8"))

function item(name: string) {
  return registry.items.find((entry: { name: string }) => entry.name === name)
}

describe("registry payload closure", () => {
  it("passes the import-form self test", () => {
    expect(() => execFileSync(process.execPath, [checker, "--self-test"])).not.toThrow()
  })

  it("has no source or payload closure issues", () => {
    expect(() => execFileSync(process.execPath, [checker, appRoot])).not.toThrow()
  })

  it("ships PixelWaveform and resolves Button asset targets", () => {
    const voicePlayer = item("voice-player")
    expect(voicePlayer.files.map((file: { path: string }) => file.path)).toContain(
      "registry/mayumi/ui/pixel-waveform.tsx"
    )
    const button = item("button")
    const assets = button.files.filter((file: { path: string }) => file.path.endsWith(".png"))
    expect(assets).toHaveLength(5)
    for (const file of assets) {
      expect(file.target).toBe(`~/registry/mayumi/ui/fingerprints/${path.basename(file.path)}`)
    }
  })

  it("declares class-variance-authority for every direct importer", () => {
    for (const name of ["badge", "dialog", "segmented-control"]) {
      expect(item(name).dependencies).toContain("class-variance-authority")
    }
  })
})
