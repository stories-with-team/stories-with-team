import { describe, expect, it } from 'vitest'
import { createStoryMapHtml, storyMapExportFilename } from './storyMapExport'

describe('storyMapExportFilename', () => {
  it('creates a readable filename and removes unsafe path characters', () => {
    expect(storyMapExportFilename('../Team: story?', 'md')).toBe('Team-story.md')
  })

  it('uses a fallback for an empty title and preserves non-ASCII titles', () => {
    expect(storyMapExportFilename('  ', 'html')).toBe('story-map.html')
    expect(storyMapExportFilename('物語マップ', 'md')).toBe('物語マップ.md')
  })

  it('avoids reserved device names', () => {
    expect(storyMapExportFilename('CON', 'html')).toBe('story-map-CON.html')
  })
})

describe('createStoryMapHtml', () => {
  it('creates a self-contained StoryBoard layout with ordered and escaped content', () => {
    const html = createStoryMapHtml(
      '# Plan <today>\n## First & foremost\n### Detail <one>\n## Second\n### Detail "two"',
    )

    expect(html).toContain('<title>Plan &lt;today&gt;</title>')
    expect(html).toContain('<h1>Plan &lt;today&gt;</h1>')
    expect(html).toContain('<div class="board-scroll" role="region"')
    expect(html).toContain('<div class="story-list">')
    expect(html).toContain('<h2 class="activity">First &amp; foremost</h2>')
    expect(html).toContain('<li class="detail">Detail &lt;one&gt;</li>')
    expect(html).toContain('<li class="detail">Detail &quot;two&quot;</li>')
    expect(html.indexOf('First &amp; foremost')).toBeLessThan(html.indexOf('Second</h2>'))
    expect(html).toContain('.story-list { display: flex;')
    expect(html).toContain('.activity {')
    expect(html).toContain('.detail {')
    expect(html).not.toMatch(/<(?:script|img|iframe)\b/i)
    expect(html).not.toMatch(/(?:src|href)=["']https?:/i)
  })

  it('renders an empty map with a useful title', () => {
    expect(createStoryMapHtml('')).toContain('<h1>Untitled story map</h1>')
  })
})
