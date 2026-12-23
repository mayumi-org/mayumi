// @vitest-environment node

import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { describe, expect, it } from 'vitest'

const script = path.join(process.cwd(), 'scripts/check-route-trace.mjs')

function runCheck(files: unknown, buildLog = '') {
  const directory = mkdtempSync(path.join(tmpdir(), 'route-trace-'))
  const tracePath = path.join(directory, 'trace.json')
  const buildLogPath = path.join(directory, 'build.log')

  try {
    writeFileSync(tracePath, JSON.stringify({ files }))
    writeFileSync(buildLogPath, buildLog)
    return spawnSync(process.execPath, [script, buildLogPath, tracePath], {
      encoding: 'utf8',
    })
  }
  finally {
    rmSync(directory, { recursive: true, force: true })
  }
}

describe('route trace checker', () => {
  it('accepts a clean trace and build log', () => {
    const result = runCheck(['../../server/app/page.js', '../../node_modules/react/index.js'])

    expect(result.status).toBe(0)
    expect(result.stdout).toBe(
      'Route trace clean: 2 files, no tests, stories, or dynamic filesystem warnings\n',
    )
    expect(result.stderr).toBe('')
  })

  it.each(['../../components/example.test.ts', '../../components/example.stories.tsx'])(
    'rejects test and Story contamination from %s',
    (file) => {
      const result = runCheck([file])

      expect(result.status).toBe(1)
      expect(result.stderr).toBe(`${file}\n`)
      expect(result.stdout).toBe('')
    },
  )

  it('rejects the dynamic filesystem warning', () => {
    const result = runCheck(
      ['../../server/app/page.js'],
      'Dynamic filesystem access causes tracing to include the entire directory',
    )

    expect(result.status).toBe(1)
    expect(result.stderr).toBe('dynamic filesystem warning\n')
    expect(result.stdout).toBe('')
  })

  it.each([
    ['a string', '../../server/app/page.js'],
    ['an empty string', ''],
    ['an empty array', []],
    [
      'a missing entry',
      [null],
    ],
    [
      'a non-string entry',
      ['../../server/app/page.js', 42],
    ],
  ])('rejects %s as files', (_description, files) => {
    const result = runCheck(files)

    expect(result.status).toBe(1)
    expect(result.stderr).toBe('Invalid route trace: files must be a nonempty array of strings\n')
    expect(result.stdout).toBe('')
  })

  it('requires a build log argument', () => {
    const result = spawnSync(process.execPath, [script], { encoding: 'utf8' })

    expect(result.status).toBe(1)
    expect(result.stderr).toBe(
      'Usage: node scripts/check-route-trace.mjs <build-log> [trace-json]\n',
    )
    expect(result.stdout).toBe('')
  })
})
