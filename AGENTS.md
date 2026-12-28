# AGENTS.md

## Overview

- Next.js 16 App Router, React 19, TypeScript, and Tailwind CSS 4 story-map sharing application.
- `app/page.tsx` handles SSE subscription and saving; `app/ui/Main.tsx` manages storyboard/Markdown modes and exports.
- `interface/StoryMap.ts` defines the story-map types and generates IDs with `nanoid`.
- `lib/md2storyMap.tsx` converts between Markdown and the `StoryMap` model.
- `app/api/contents/route.ts` saves Markdown to `data/storyboard.md` and broadcasts updates to connected clients over SSE.
- If no saved file exists, the API loads `data/initial-storyboard.md` as the initial storyboard.

## Programming conventions

- Prefer functional programming when creating programs.
- Prefer pure functions, immutable data, and simple function composition; isolate side effects at function boundaries.

## Commands

Use Node.js 22.

```bash
npm install
npm run dev
npm run build
npm start
```

Unit tests:

```bash
npm test -- --run
npm test -- --run lib/md2storyMap.test.tsx
npm test -- --run app/api/contents/route.test.ts
npm test -- --run lib/storyMapExport.test.ts
```

Run a single Vitest file with `npm test -- --run <test-file-path>`.

E2E tests:

```bash
npm run build
npm start
npx playwright install --with-deps
npx playwright test
npm run test:e2e
```

Use `npm run test:e2e` when the app is available at `http://localhost:3000`.

Storybook:

```bash
npm run storybook
npm run build-storybook
```

The current `npm run lint` script invokes `next lint`, which Next.js 16 does not support. The current `eslint.config.mjs` FlatCompat setup also encounters a circular configuration error. Do not report lint as passing until this configuration issue is fixed.

## Data flow

- `app/page.tsx` opens `EventSource('/api/contents')` and receives `{ storyboard: string }` updates.
- Markdown editor changes are validated with `markdown2storyMap` before they are saved.
- Storyboard drag operations update `StoryMap`, serialize it through `storyMap2markdown`, and call the save callback.
- `lib/storyMapExport.ts` creates standalone HTML and escapes story content.
- API file paths are repository-relative `data/...` paths.

## Markdown model conventions

- `# Title` creates `StoryMap.title`.
- `## Activity` creates a Story and Activity card.
- `### Detail` appends a Detail card to the most recent Story.
- Plain text lines and heading levels deeper than three are ignored.
- An `### Detail` before any `## Activity` causes a parser error.
- IDs are regenerated when Markdown is parsed. Treat them as runtime identifiers, not IDs persisted in Markdown.
- For drag/reordering changes, update the `StoryMap` immutably and serialize the updated model back to Markdown.

## Testing conventions

- Place Vitest unit tests beside implementation or under `app/api` using `*.test.ts` or `*.test.tsx`.
- Mock `node:fs` in API tests with `vi.hoisted` and `vi.mock`; verify status codes and exact file paths.
- Export tests verify filename sanitization, reserved names, non-ASCII titles, and HTML escaping.
- Playwright tests should use roles and accessible names, and read download content from the stream.
- Keep Storybook component stories under `stories/**/*.stories.ts`.
