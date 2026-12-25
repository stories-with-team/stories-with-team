import { markdown2storyMap } from './md2storyMap'

export function storyMapExportFilename(title: string, extension: 'md' | 'html') {
  let baseName = title
    .normalize('NFKC')
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^\.+|\.+$/g, '')
    .replace(/^-+|-+$/g, '')

  if (!baseName) {
    baseName = 'story-map'
  } else if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i.test(baseName)) {
    baseName = `story-map-${baseName}`
  }

  return `${baseName}.${extension}`
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character]
  })
}

export function createStoryMapHtml(markdown: string) {
  const storyMap = markdown2storyMap(markdown)
  const title = storyMap.title.trim() || 'Untitled story map'
  const stories = storyMap.storyList.map((story) => {
    const details = story.details.length > 0
      ? `<ul class="details">\n${story.details.map((detail) => `          <li class="detail">${escapeHtml(detail.description)}</li>`).join('\n')}\n        </ul>`
      : ''

    return `      <section class="story">\n        <h2 class="activity">${escapeHtml(story.activity.description)}</h2>\n${details ? `${details}\n` : ''}      </section>`
  }).join('\n')

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(title)}</title>
    <style>
      :root { color-scheme: light; font-family: system-ui, sans-serif; color: #1f2937; background: #f8fafc; }
      * { box-sizing: border-box; }
      body { margin: 0; padding: 1rem; }
      main { max-width: 72rem; margin: 0 auto; }
      h1 { margin: .5rem 0 1.5rem; text-align: center; font-size: 1.5rem; line-height: 2rem; font-weight: 600; }
      .board-scroll { overflow-x: auto; padding-bottom: 1rem; }
      .story-list { display: flex; align-items: flex-start; gap: 1rem; min-height: 420px; width: max-content; }
      .story { width: 170px; min-width: 170px; }
      .activity { margin: 0 0 .5rem; padding: .75rem; border: 1px solid #fde68a; border-radius: .75rem; background: #fffbeb; box-shadow: 0 1px 2px rgb(15 23 42 / 8%); color: #1e293b; font-size: .875rem; line-height: 1.25rem; font-weight: 400; white-space: pre-wrap; }
      .details { margin: 0; padding: 0; list-style: none; }
      .detail { margin: .375rem; padding: .625rem; border: 1px solid #e2e8f0; border-radius: .5rem; background: #f1f5f9; box-shadow: 0 1px 2px rgb(15 23 42 / 8%); color: #1e293b; font-size: .875rem; line-height: 1.25rem; white-space: pre-wrap; }
    </style>
  </head>
  <body>
    <main>
      <h1>${escapeHtml(title)}</h1>
      <div class="board-scroll" role="region" aria-label="Story map board" tabindex="0">
        <div class="story-list">
${stories ? `${stories}\n` : ''}        </div>
      </div>
    </main>
  </body>
</html>
`
}
