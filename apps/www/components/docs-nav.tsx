'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import type { DocMeta } from '@/lib/docs-meta'
import { SearchField } from '@/registry/mayumi/ui/search-field'
import {
  SidebarNav,
  SidebarNavItem,
} from '@/registry/mayumi/ui/sidebar-nav'

export function DocsNav({ entries }: { entries: readonly DocMeta[] }) {
  const pathname = usePathname()
  const [query, setQuery] = useState('')
  const groups = [
    ...new Set(entries.map(entry => entry.group)),
  ]
  const filtered = entries.filter(e =>
    (e.title + e.slug).toLowerCase().includes(query.toLowerCase()),
  )
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <SearchField
        placeholder="搜索组件"
        value={query}
        onChange={e => setQuery(e.target.value)}
      />
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto">
        {groups.map((group) => {
          const items = filtered.filter(e => e.group === group)
          if (items.length === 0)
            return null
          return (
            <div key={group}>
              <p className="px-2 pb-1 text-xs text-fg-tertiary">{group}</p>
              <SidebarNav aria-label={group}>
                {items.map(e => (
                  <Link key={e.slug} href={`/components/${e.slug}`}>
                    <SidebarNavItem
                      active={pathname === `/components/${e.slug}`}
                      tabIndex={-1}
                    >
                      {e.title}
                    </SidebarNavItem>
                  </Link>
                ))}
              </SidebarNav>
            </div>
          )
        })}
      </div>
    </div>
  )
}
