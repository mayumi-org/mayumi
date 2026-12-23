#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const SCRATCH = '/tmp/mayumi-registry-probes'
const SOURCE_EXTENSIONS = [
  '.tsx',
  '.ts',
  '.jsx',
  '.js',
  '.mjs',
  '.cjs',
  '.json',
  '.css',
  '.png',
  '.svg',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
]
const IMPLICIT_PACKAGES = new Set([
  'react',
  'react-dom',
  'react/jsx-runtime',
  'react/jsx-dev-runtime',
])

function importEdges(source) {
  const sourceFile = ts.createSourceFile('registry-item.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const edges = []
  const lineAt = node => sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile)).line + 1
  const add = (kind, specifier, node) => edges.push({
    kind,
    specifier,
    line: lineAt(node),
  })
  const visit = (node) => {
    if (ts.isImportDeclaration(node)) {
      if (ts.isStringLiteral(node.moduleSpecifier) || ts.isNoSubstitutionTemplateLiteral(node.moduleSpecifier)) {
        add(node.importClause?.isTypeOnly ? 'type' : 'static', node.moduleSpecifier.text, node)
      }
    }
    else if (ts.isExportDeclaration(node) && node.moduleSpecifier) {
      if (ts.isStringLiteral(node.moduleSpecifier) || ts.isNoSubstitutionTemplateLiteral(node.moduleSpecifier)) {
        add(node.isTypeOnly ? 'type' : 're-export', node.moduleSpecifier.text, node)
      }
    }
    else if (ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword) {
      const [specifier] = node.arguments
      if (specifier && (ts.isStringLiteral(specifier) || ts.isNoSubstitutionTemplateLiteral(specifier))) {
        add('dynamic', specifier.text, node)
      }
      else {
        add('opaque-dynamic', specifier?.getText(sourceFile) ?? '<missing>', node)
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sourceFile)
  return edges
}

function resolveLocal(appRoot, importer, specifier) {
  const unresolved = specifier.startsWith('@/registry/mayumi/')
    ? path.join(appRoot, specifier.slice(2))
    : path.resolve(path.dirname(importer), specifier)
  const candidates = [unresolved]
  if (!path.extname(unresolved)) {
    candidates.push(...SOURCE_EXTENSIONS.map(extension => unresolved + extension))
    candidates.push(...SOURCE_EXTENSIONS.map(extension => path.join(unresolved, `index${extension}`)))
  }
  return candidates.find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile()) ?? candidates[0]
}

function packageName(specifier) {
  if (specifier.startsWith('@'))
    return specifier.split('/').slice(0, 2).join('/')
  return specifier.split('/')[0]
}

function registryDependencyName(dependency) {
  if (/^https?:\/\//.test(dependency)) {
    const pathname = new URL(dependency).pathname
    return pathname.endsWith('.json')
      ? path.basename(pathname, '.json')
      : path.basename(pathname)
  }
  return dependency.replace(/\.json$/, '')
}

function checkRegistry(appRoot) {
  const manifestPath = path.join(appRoot, 'registry.json')
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
  const owners = new Map()
  for (const item of manifest.items) {
    for (const file of item.files ?? []) {
      const normalized = path.normalize(file.path)
      const itemNames = owners.get(normalized) ?? []
      itemNames.push(item.name)
      owners.set(normalized, itemNames)
    }
  }

  const issues = []
  for (const item of manifest.items) {
    const declaredRegistry = new Set((item.registryDependencies ?? []).map(registryDependencyName))
    const declaredPackages = new Set(item.dependencies ?? [])
    for (const file of item.files ?? []) {
      if (!/\.[cm]?[jt]sx?$/.test(file.path))
        continue
      const absolutePath = path.join(appRoot, file.path)
      if (!fs.existsSync(absolutePath)) {
        issues.push({
          kind: 'missing-source',
          source: item.name,
          target: file.path,
          location: file.path,
        })
        continue
      }
      const source = fs.readFileSync(absolutePath, 'utf8')
      for (const edge of importEdges(source)) {
        const location = `${file.path}:${edge.line}`
        if (edge.kind === 'opaque-dynamic') {
          issues.push({
            kind: 'opaque-dynamic',
            source: item.name,
            target: edge.specifier,
            location,
          })
          continue
        }
        if (edge.specifier.startsWith('.') || edge.specifier.startsWith('@/registry/mayumi/')) {
          const resolved = resolveLocal(appRoot, absolutePath, edge.specifier)
          const relative = path.relative(appRoot, resolved)
          if (!fs.existsSync(resolved)) {
            issues.push({
              kind: 'missing-file',
              source: item.name,
              target: edge.specifier,
              location,
            })
            continue
          }
          const targetOwners = owners.get(path.normalize(relative)) ?? []
          if (targetOwners.includes(item.name))
            continue
          if (targetOwners.length === 0) {
            issues.push({
              kind: 'unpackaged-file',
              source: item.name,
              target: path.basename(relative).replace(/\.[^.]+$/, ''),
              location,
              detail: relative,
            })
          }
          else if (!targetOwners.some(owner => declaredRegistry.has(owner))) {
            issues.push({
              kind: 'missing-registry-dependency',
              source: item.name,
              target: targetOwners.join(','),
              location,
              detail: relative,
            })
          }
          continue
        }
        if (edge.specifier.startsWith('@/') || edge.specifier.startsWith('node:'))
          continue
        const dependency = packageName(edge.specifier)
        if (!IMPLICIT_PACKAGES.has(dependency) && !declaredPackages.has(dependency)) {
          issues.push({
            kind: 'missing-package-dependency',
            source: item.name,
            target: dependency,
            location,
          })
        }
      }
    }
  }
  return issues.sort((left, right) =>
    `${left.source}:${left.kind}:${left.target}:${left.location}`.localeCompare(
      `${right.source}:${right.kind}:${right.target}:${right.location}`,
    ),
  )
}

function printIssues(appRoot, issues) {
  for (const issue of issues) {
    const detail = issue.detail
      ? ` [${issue.detail}]`
      : ''
    console.log(`ISSUE ${issue.kind} ${issue.source} -> ${issue.target} at ${issue.location}${detail}`)
  }
  console.log(`${issues.length} issue(s) in ${appRoot}`)
}

function selfTest() {
  fs.mkdirSync(SCRATCH, { recursive: true })
  const appRoot = fs.mkdtempSync(path.join(SCRATCH, 'self-test-'))
  const files = {
    'entry.tsx': [
      '// import { ignored } from "./commented"',
      'import { relative } from "./relative"',
      'import { aliased } from "@/registry/mayumi/ui/alias"',
      'import {',
      '  multiline',
      '} from "./multiline"',
      'import type { TypeOnly } from "./type-only"',
      'import { declared } from "./declared"',
      'import { missing } from "./missing"',
      'import { cva } from "class-variance-authority"',
      'import { createRoot } from "react-dom/client"',
      'import { utility } from "some-package/subpath"',
      'const lazy = import("./dynamic")',
      'const opaque = import(dynamicName)',
      'export { value } from "./re-export"',
      'export { relative, aliased, multiline, declared, missing, cva, createRoot, utility, lazy, opaque }',
    ].join('\n'),
    'relative.tsx': 'export const relative = true',
    'alias.tsx': 'export const aliased = true',
    'multiline.tsx': 'export const multiline = true',
    'type-only.tsx': 'export type TypeOnly = boolean',
    'dynamic.tsx': 'export default true',
    'declared.tsx': 'export const declared = true',
    're-export.tsx': 'export const value = true',
  }
  for (const [name, content] of Object.entries(files)) {
    const target = path.join(appRoot, 'registry/mayumi/ui', name)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, content)
  }
  const items = Object.keys(files).map(name => ({
    name: name.replace(/\.tsx$/, ''),
    type: 'registry:ui',
    files: [
      { path: `registry/mayumi/ui/${name}`, type: 'registry:ui' },
    ],
    ...(name === 'entry.tsx'
      ? {
          registryDependencies: ['https://example.test/r/declared.json'],
        }
      : {}),
  }))
  fs.writeFileSync(path.join(appRoot, 'registry.json'), JSON.stringify({ items }, null, 2))
  const actual = checkRegistry(appRoot).map(issue => `${issue.kind}:${issue.target}`)
  const expected = [
    'missing-file:./missing',
    'missing-package-dependency:class-variance-authority',
    'missing-package-dependency:some-package',
    'missing-registry-dependency:alias',
    'missing-registry-dependency:dynamic',
    'missing-registry-dependency:multiline',
    'missing-registry-dependency:re-export',
    'missing-registry-dependency:relative',
    'missing-registry-dependency:type-only',
    'opaque-dynamic:dynamicName',
  ].sort()
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    console.error('SELF-TEST FAIL')
    console.error(`expected ${JSON.stringify(expected)}`)
    console.error(`actual   ${JSON.stringify(actual)}`)
    process.exitCode = 1
    return
  }
  console.log('SELF-TEST PASS relative, alias, multiline, type, dynamic, re-export, missing file, opaque dynamic, package dependency, package subpath, React subpath, declared dependency control')
}

if (process.argv.includes('--self-test')) {
  selfTest()
}
else {
  const appRoot = path.resolve(process.argv[2] ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'))
  const issues = checkRegistry(appRoot)
  printIssues(appRoot, issues)
  if (issues.length > 0)
    process.exitCode = 1
}
