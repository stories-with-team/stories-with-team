import { beforeEach, describe, expect, it, vi } from 'vitest'

const { readFile, writeFile } = vi.hoisted(() => ({
  readFile: vi.fn<(path: string) => Promise<string>>(),
  writeFile: vi.fn<(path: string, markdown: string) => Promise<void>>(),
}))

vi.mock('node:fs', () => ({
  default: {
    promises: { readFile, writeFile },
  },
}))

import { GET, POST } from './route'

const initialMarkdown = '# Initial storyboard'

beforeEach(() => {
  readFile.mockReset()
  writeFile.mockReset()
  readFile.mockImplementation(async (path) => {
    if (path === 'data/storyboard.md') {
      throw new Error('Storyboard does not exist')
    }
    return initialMarkdown
  })
  writeFile.mockResolvedValue(undefined)
})

async function readEvent(reader: ReadableStreamDefaultReader<Uint8Array>) {
  while (true) {
    const { value, done } = await reader.read()
    expect(done).toBe(false)
    const chunk = new TextDecoder().decode(value)
    if (chunk.startsWith('data: ')) {
      return JSON.parse(chunk.slice(6).trim())
    }
  }
}

describe('/api/contents', () => {
  it('saves a storyboard and returns the submitted content', async () => {
    const markdown = '# Updated storyboard'
    const request = new Request('http://localhost/api/contents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storyboard: markdown }),
    })

    const response = await POST(request)

    expect(response.status).toBe(200)
    await expect(response.json()).resolves.toEqual({ storyboard: markdown })
    expect(writeFile).toHaveBeenCalledWith('data/storyboard.md', markdown)
  })

  it('rejects a non-string storyboard without saving it', async () => {
    const request = new Request('http://localhost/api/contents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storyboard: 123 }),
    })

    const response = await POST(request)

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: 'markdown is not string',
    })
    expect(writeFile).not.toHaveBeenCalled()
  })

  it('streams the initial storyboard to a GET client', async () => {
    const response = await GET(new Request('http://localhost/api/contents'))
    const reader = response.body!.getReader()

    try {
      expect(response.headers.get('Content-Type')).toBe('text/event-stream')
      await expect(readEvent(reader)).resolves.toEqual({
        storyboard: initialMarkdown,
      })
      expect(readFile).toHaveBeenNthCalledWith(1, 'data/storyboard.md', {
        encoding: 'utf8',
      })
      expect(readFile).toHaveBeenNthCalledWith(
        2,
        'data/initial-storyboard.md',
        { encoding: 'utf8' },
      )
    } finally {
      await reader.cancel()
    }
  })

  it('broadcasts a saved storyboard to connected GET clients', async () => {
    const response = await GET(new Request('http://localhost/api/contents'))
    const reader = response.body!.getReader()

    try {
      await readEvent(reader)

      const markdown = '# Shared update'
      const request = new Request('http://localhost/api/contents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ storyboard: markdown }),
      })
      await POST(request)

      await expect(readEvent(reader)).resolves.toEqual({
        storyboard: markdown,
      })
    } finally {
      await reader.cancel()
    }
  })
})
