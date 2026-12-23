#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const defaultTracePath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../.next/server/app/components/[slug]/page.js.nft.json')
const buildLogPath = process.argv[2]
if (!buildLogPath) {
  console.error('Usage: node scripts/check-route-trace.mjs <build-log> [trace-json]')
  process.exit(1)
}
const tracePath = process.argv[3]
  ? path.resolve(process.argv[3])
  : defaultTracePath
const trace = JSON.parse(fs.readFileSync(tracePath, 'utf8'))
const buildLog = fs.readFileSync(buildLogPath, 'utf8')
if (!Array.isArray(trace.files) || trace.files.length === 0 || !trace.files.every(file => typeof file === 'string')) {
  console.error('Invalid route trace: files must be a nonempty array of strings')
  process.exit(1)
}
const failures = []
for (const file of trace.files) {
  if (file.includes('.test.') || file.includes('.stories.'))
    failures.push(file)
}
if (buildLog.includes('Dynamic filesystem access causes tracing')) {
  failures.push('dynamic filesystem warning')
}
if (failures.length) {
  console.error(failures.join('\n'))
  process.exitCode = 1
}
else {
  console.log(`Route trace clean: ${trace.files.length} files, no tests, stories, or dynamic filesystem warnings`)
}
