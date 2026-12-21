import { readFileSync } from 'node:fs'
import path from 'node:path'
import { render } from '@testing-library/react'
import ts from 'typescript'
import { describe, expect, it, vi } from 'vitest'
import { DocsNav } from '@/components/docs-nav'
import { docsMeta, type DocMeta } from '@/lib/docs-meta'
import { getDocSource } from '@/lib/docs-source'

vi.mock('next/navigation', () => ({
  usePathname: () => '/components/button',
}))

function groupClosureErrors(entries: readonly DocMeta[], renderedGroups: string[]) {
  return [
    ...new Set(entries.map(entry => entry.group)),
  ]
    .filter(group => !renderedGroups.includes(group))
    .map(group => `missing rendered group: ${group}`)
}

function demoClosureErrors(slugs: string[], demoKeys: string[]) {
  return [
    ...slugs.filter(slug => !demoKeys.includes(slug)).map(slug => `missing demo: ${slug}`),
    ...demoKeys.filter(key => !slugs.includes(key)).map(key => `stale demo: ${key}`),
  ]
}

function currentDemoKeys() {
  const filename = path.resolve(process.cwd(), 'lib/docs.tsx')
  const source = ts.createSourceFile(
    filename,
    readFileSync(filename, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  )
  let keys: string[] = []
  function visit(node: ts.Node) {
    if (
      ts.isVariableDeclaration(node)
      && ts.isIdentifier(node.name)
      && node.name.text === 'demos'
      && node.initializer
      && ts.isObjectLiteralExpression(node.initializer)
    ) {
      keys = node.initializer.properties.map((property) => {
        if (!ts.isPropertyAssignment(property))
          throw new Error('Unexpected demos property')
        const name = property.name
        if (ts.isIdentifier(name) || ts.isStringLiteral(name))
          return name.text
        throw new Error('Unexpected demos key')
      })
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return keys
}

describe('docs registry closure', () => {
  it('renders every docsMeta group and entry in DocsNav', () => {
    const { container } = render(<DocsNav entries={docsMeta} />)
    const renderedGroups = Array.from(container.querySelectorAll('p')).map(
      element => element.textContent ?? '',
    )
    expect(groupClosureErrors(docsMeta, renderedGroups)).toEqual([])
    for (const entry of docsMeta) {
      expect(container.querySelector(`a[href="/components/${entry.slug}"]`)).toHaveTextContent(
        entry.title,
      )
    }
  })

  it('has a demos key for every docsMeta slug and no stale keys', () => {
    expect(demoClosureErrors(docsMeta.map(entry => entry.slug), currentDemoKeys())).toEqual([])
  })

  it('detects a new valid group omitted from DocsNav', () => {
    const added: DocMeta = {
      slug: 'new-chart',
      title: 'New Chart',
      description: 'probe',
      group: '数据展示',
    }
    expect(groupClosureErrors([added], ['窗口层', '列表层', '基础控件', '重交互'])).toEqual([
      'missing rendered group: 数据展示',
    ])
  })

  it('reads registry source from the install payload', async () => {
    for (const slug of ['voice-player', 'line-chart'] as const) {
      const payload = JSON.parse(readFileSync(path.resolve(process.cwd(), `public/r/${slug}.json`), 'utf8'))
      const expected = payload.files
        .filter((file: { path: string }) => file.path.endsWith('.tsx'))
        .map((file: { path: string, content: string }) => ({
          path: file.path,
          content: file.content,
        }))
      expect(await getDocSource(slug)).toEqual(expected)
    }
  })

  it('reads demo-only source from its real implementation', async () => {
    for (const slug of [
      'thinking-orb',
      'click-ripple',
      'voice-input',
      'ai-sheet-fill',
    ] as const) {
      const expected = readFileSync(
        path.resolve(process.cwd(), `components/demos/impl/${slug}.tsx`),
        'utf8',
      )
      expect(await getDocSource(slug)).toEqual([
        { path: `components/demos/impl/${slug}.tsx`, content: expected },
      ])
    }
  })

  it('detects a stale demo key', () => {
    expect(demoClosureErrors(['button'], ['button', 'removed-component'])).toEqual([
      'stale demo: removed-component',
    ])
  })
})
