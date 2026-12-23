// @vitest-environment node

import { ESLint } from 'eslint'
import { describe, expect, it } from 'vitest'

const eslint = new ESLint({
  cwd: process.cwd(),
})

async function restrictedImports(filePath: string, source: string) {
  const [result] = await eslint.lintText(
    `import value from ${JSON.stringify(source)}\nconsole.log(value)\n`,
    { filePath },
  )
  return result.messages.filter(message => message.ruleId === 'no-restricted-imports')
}

const restrictedCases = [
  ['registry/mayumi/ui/example.tsx', '@/components/demos/impl/voice-input'],
  ['registry/mayumi/ui/example.tsx', '../../../components/demos/impl/voice-input'],
  ['registry/mayumi/ui/example.tsx', '@/lib/docs'],
  ['registry/mayumi/ui/example.tsx', '../../../lib/docs'],
  ['registry/mayumi/ui/example.tsx', '../../../app/components/button/page'],
  ['components/example.tsx', '@/lib/docs'],
  ['components/example.tsx', '../lib/docs'],
  ['components/example.tsx', '@/lib/docs-source'],
  ['components/example.tsx', '../lib/docs-source'],
] as const

const allowedCases = [
  ['registry/mayumi/ui/example.tsx', './pixel-waveform'],
  ['registry/mayumi/ui/example.tsx', '@/registry/mayumi/ui/pixel-waveform'],
  ['registry/mayumi/ui/example.tsx', '@base-ui/react/context-menu'],
  ['components/example.tsx', '../lib/docs-meta'],
] as const

describe('import boundaries', () => {
  it.each(restrictedCases)('rejects %s importing %s', async (filePath, source) => {
    expect(await restrictedImports(filePath, source)).toHaveLength(1)
  }, 30_000)

  it.each(allowedCases)('allows %s importing %s', async (filePath, source) => {
    expect(await restrictedImports(filePath, source)).toHaveLength(0)
  })
})
