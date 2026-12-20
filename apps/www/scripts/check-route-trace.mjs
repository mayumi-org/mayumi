#!/usr/bin/env node
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const tracePath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../.next/server/app/components/[slug]/page.js.nft.json")
const buildLogPath = process.argv[2]
const trace = JSON.parse(fs.readFileSync(tracePath, "utf8"))
const buildLog = buildLogPath ? fs.readFileSync(buildLogPath, "utf8") : ""
const failures = []
for (const file of trace.files) {
  if (file.includes(".test.") || file.includes(".stories.")) failures.push(file)
}
if (buildLog.includes("Dynamic filesystem access causes tracing")) {
  failures.push("dynamic filesystem warning")
}
if (failures.length) {
  console.error(failures.join("\n"))
  process.exitCode = 1
} else {
  console.log(`Route trace clean: ${trace.files.length} files, no tests, stories, or dynamic filesystem warnings`)
}
