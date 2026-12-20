#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process"
import fs from "node:fs"
import http from "node:http"
import path from "node:path"
import { fileURLToPath } from "node:url"

const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const SCRATCH = "/tmp/mayumi-registry-consumer"
const SOURCE = APP_ROOT
const TOOLS = path.join(APP_ROOT, "node_modules/.bin")
const SHADCN = path.join(TOOLS, "shadcn")
const CHECKER = path.join(APP_ROOT, "scripts/check-registry.mjs")
const NPM_CACHE = path.join(SCRATCH, "npm-cache")
const variant = process.argv[2] ?? "current"

function run(command, args, cwd, logPath, expected = 0) {
  const rendered = [command, ...args].map((part) => JSON.stringify(part)).join(" ")
  const result = spawnSync(command, args, {
    cwd,
    env: {
      ...process.env,
      CI: "1",
      NO_COLOR: "1",
      NODE_PATH: "",
      npm_config_cache: NPM_CACHE,
      npm_config_audit: "false",
      npm_config_fund: "false",
    },
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
  })
  const output = [`$ cd ${cwd}`, `$ ${rendered}`, result.stdout, result.stderr, `exit=${result.status}`]
    .filter(Boolean)
    .join("\n")
  fs.writeFileSync(logPath, `${output  }\n`)
  console.log(`\n${output}`)
  if (expected === "nonzero") {
    if (result.status === 0) throw new Error(`Expected failure: ${rendered}`)
  } else if (result.status !== expected) {
    throw new Error(`Command failed with ${result.status}: ${rendered}; see ${logPath}`)
  }
  return result
}

async function runAsync(command, args, cwd, logPath, expected = 0) {
  const rendered = [command, ...args].map((part) => JSON.stringify(part)).join(" ")
  const child = spawn(command, args, {
    cwd,
    env: {
      ...process.env,
      CI: "1",
      NO_COLOR: "1",
      NODE_PATH: "",
      npm_config_cache: NPM_CACHE,
      npm_config_audit: "false",
      npm_config_fund: "false",
    },
    stdio: ["ignore", "pipe", "pipe"],
  })
  let stdout = ""
  let stderr = ""
  child.stdout.setEncoding("utf8")
  child.stderr.setEncoding("utf8")
  child.stdout.on("data", (chunk) => { stdout += chunk })
  child.stderr.on("data", (chunk) => { stderr += chunk })
  const status = await new Promise((resolve, reject) => {
    child.once("error", reject)
    child.once("close", resolve)
  })
  const output = [`$ cd ${cwd}`, `$ ${rendered}`, stdout, stderr, `exit=${status}`]
    .filter(Boolean)
    .join("\n")
  fs.writeFileSync(logPath, `${output  }\n`)
  console.log(`\n${output}`)
  if (expected === "nonzero") {
    if (status === 0) throw new Error(`Expected failure: ${rendered}`)
  } else if (status !== expected) {
    throw new Error(`Command failed with ${status}: ${rendered}; see ${logPath}`)
  }
  return { stdout, stderr, status }
}

function editManifest() {}

function createConsumer(consumer) {
  fs.cpSync(path.join(SOURCE, "fixtures/registry-consumer"), consumer, { recursive: true })
}

function listFiles(root, prefix = "") {
  const entries = []
  for (const entry of fs.readdirSync(path.join(root, prefix), { withFileTypes: true })) {
    const relative = path.join(prefix, entry.name)
    if (relative === "node_modules" || relative.startsWith(`node_modules${  path.sep}`) || relative.startsWith(`dist${  path.sep}`)) continue
    if (entry.isDirectory()) entries.push(...listFiles(root, relative))
    else entries.push(relative)
  }
  return entries.sort()
}

async function serve(root, callback) {
  const server = http.createServer((request, response) => {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname)
    const target = path.resolve(root, `.${  pathname}`)
    if (!target.startsWith(path.resolve(root) + path.sep) || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
      response.writeHead(404)
      response.end("not found")
      return
    }
    response.writeHead(200, { "content-type": "application/json" })
    fs.createReadStream(target).pipe(response)
  })
  await new Promise((resolve, reject) => {
    server.once("error", reject)
    server.listen(0, "127.0.0.1", resolve)
  })
  const port = server.address().port
  try {
    return await callback(port)
  } finally {
    await new Promise((resolve) => server.close(resolve))
  }
}

function rewriteRegistryUrls(registryRoot, port) {
  for (const name of fs.readdirSync(registryRoot)) {
    if (!name.endsWith(".json")) continue
    const target = path.join(registryRoot, name)
    const item = JSON.parse(fs.readFileSync(target, "utf8"))
    if (item.registryDependencies) {
      item.registryDependencies = item.registryDependencies.map((dependency) => {
        if (!/^https?:\/\//.test(dependency)) return dependency
        const pathname = new URL(dependency).pathname
        return `http://127.0.0.1:${port}${pathname.startsWith("/r/") ? pathname.slice(2) : pathname}`
      })
    }
    fs.writeFileSync(target, `${JSON.stringify(item, null, 2)  }\n`)
  }
}

function assertResolutionIsolated(consumer, metafilePath) {
  const metafile = JSON.parse(fs.readFileSync(metafilePath, "utf8"))
  const inputs = Object.keys(metafile.inputs)
  const outside = inputs.filter((input) => !path.resolve(consumer, input).startsWith(path.resolve(consumer) + path.sep))
  if (outside.length > 0) throw new Error(`Consumer resolved files outside itself: ${outside.join(", ")}`)
  const forbidden = inputs.filter((input) => input.includes("apps/www/node_modules"))
  if (forbidden.length > 0) throw new Error(`Consumer resolved apps/www/node_modules: ${forbidden.join(", ")}`)
}

async function probeCvaItems(root, appRoot) {
  const components = {
    badge: {
      source: `import { Badge } from "@/registry/mayumi/ui/badge"\nexport const example = <Badge>Status</Badge>\n`,
    },
    dialog: {
      source: `import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/registry/mayumi/ui/dialog"\nexport const example = <Dialog><DialogTrigger>Open</DialogTrigger><DialogContent><DialogTitle>Title</DialogTitle></DialogContent></Dialog>\n`,
    },
    "segmented-control": {
      source: `import { SegmentedControl, SegmentedControlItem, SegmentedControlList } from "@/registry/mayumi/ui/segmented-control"\nexport const example = <SegmentedControl defaultValue="a"><SegmentedControlList><SegmentedControlItem value="a">A</SegmentedControlItem></SegmentedControlList></SegmentedControl>\n`,
    },
  }
  const results = {}
  for (const [name, component] of Object.entries(components)) {
    const consumer = path.join(root, `consumer-${name}`)
    createConsumer(consumer)
    for (const probe of ["probe-dot.tsx", "probe-pixel.tsx"]) {
      fs.rmSync(path.join(consumer, probe), { force: true })
    }
    await serve(path.join(appRoot, "public/r"), async (port) => {
      rewriteRegistryUrls(path.join(appRoot, "public/r"), port)
      await runAsync(
        SHADCN,
        ["add", `http://127.0.0.1:${port}/${name}.json`, "--yes", "--overwrite"],
        consumer,
        path.join(root, `${name}-add.log`)
      )
    })
    fs.writeFileSync(path.join(consumer, `probe-${name}.tsx`), component.source)
    run(
      path.join(consumer, "node_modules/.bin/esbuild"),
      [`probe-${name}.tsx`, "--bundle", "--platform=browser", "--format=esm", "--outfile=dist/bundle.js", "--metafile=dist/meta.json"],
      consumer,
      path.join(root, `${name}-resolution.log`)
    )
    assertResolutionIsolated(consumer, path.join(consumer, "dist/meta.json"))
    run(
      path.join(consumer, "node_modules/.bin/tsc"),
      ["--noEmit"],
      consumer,
      path.join(root, `${name}-typecheck.log`)
    )
    results[name] = 0
  }
  return results
}

async function probe(mode) {
  const label = mode.toLowerCase()
  const root = path.join(SCRATCH, `probe-${label}`)
  const appRoot = path.join(root, "registry/apps/www")
  const consumer = path.join(root, "consumer")
  fs.rmSync(root, { recursive: true, force: true })
  fs.mkdirSync(path.dirname(appRoot), { recursive: true })
  fs.cpSync(SOURCE, appRoot, {
    recursive: true,
    filter: (source) => !source.includes("node_modules") && !source.includes(".next"),
  })
  editManifest(appRoot, mode)

  const check = run(process.execPath, [CHECKER, appRoot], root, path.join(root, "closure.log"), mode === "baseline" ? 1 : 0)
  if (mode === "baseline" && !check.stdout.includes("voice-player -> pixel-waveform")) {
    throw new Error("Baseline checker did not expose the PixelWaveform omission")
  }
  if (mode !== "baseline" && check.stdout.includes("voice-player -> pixel-waveform")) {
    throw new Error(`${mode} checker still exposes the PixelWaveform omission`)
  }

  run(SHADCN, ["build"], appRoot, path.join(root, "shadcn-build.log"))
  createConsumer(consumer)

  await serve(path.join(appRoot, "public/r"), async (port) => {
    const registryRoot = path.join(appRoot, "public/r")
    rewriteRegistryUrls(registryRoot, port)
    await runAsync(
      SHADCN,
      ["add", `http://127.0.0.1:${port}/voice-player.json`, "--yes", "--overwrite"],
      consumer,
      path.join(root, "shadcn-add.log")
    )
  })

  const written = listFiles(consumer)
  fs.writeFileSync(path.join(root, "written-files.txt"), `${written.join("\n")  }\n`)
  console.log(`\n${mode} written files:\n${written.join("\n")}`)
  const voicePath = path.join(consumer, "registry/mayumi/ui/voice-player.tsx")
  const pixelPath = path.join(consumer, "registry/mayumi/ui/pixel-waveform.tsx")
  if (!fs.existsSync(voicePath)) throw new Error(`${mode}: shadcn did not write voice-player.tsx`)
  if (mode === "baseline" && fs.existsSync(pixelPath)) throw new Error("Baseline unexpectedly wrote pixel-waveform.tsx")
  if (mode !== "baseline" && !fs.existsSync(pixelPath)) throw new Error(`${mode}: shadcn did not write pixel-waveform.tsx`)

  const results = {}
  for (const waveform of ["dot", "pixel"]) {
    const outfile = `dist/${waveform}.js`
    const metafile = `dist/${waveform}-meta.json`
    const expected = mode === "baseline" ? "nonzero" : 0
    const result = run(
      path.join(consumer, "node_modules/.bin/esbuild"),
      [
        `probe-${waveform}.tsx`,
        "--bundle",
        "--platform=browser",
        "--format=esm",
        "--loader:.png=dataurl",
        `--outfile=${outfile}`,
        `--metafile=${metafile}`,
      ],
      consumer,
      path.join(root, `${waveform}-resolution.log`),
      expected
    )
    results[waveform] = result.status
    if (mode === "baseline") {
      const log = fs.readFileSync(path.join(root, `${waveform}-resolution.log`), "utf8")
      if (!log.includes("Could not resolve") || !log.includes("pixel-waveform")) {
        throw new Error(`Baseline ${waveform} failed for an unexpected reason`)
      }
    } else {
      assertResolutionIsolated(consumer, path.join(consumer, metafile))
    }
  }
  const cvaResolution = mode === "current" ? await probeCvaItems(root, appRoot) : {}
  return { mode, add: 0, dotResolution: results.dot, pixelResolution: results.pixel, cvaResolution }
}

if (!["baseline", "current", "all"].includes(variant)) {
  console.error("Usage: node test-registry-consumer.mjs [baseline|current|all]")
  process.exit(2)
}

const modes = variant === "all" ? ["baseline", "current"] : [variant]
const summaries = []
for (const mode of modes) summaries.push(await probe(mode))
const summaryPath = path.join(SCRATCH, `packaging-summary-${variant}.json`)
fs.writeFileSync(summaryPath, `${JSON.stringify(summaries, null, 2)  }\n`)
console.log(`\nPACKAGING PROBE PASS ${JSON.stringify(summaries)}`)
console.log(`Summary: ${summaryPath}`)
