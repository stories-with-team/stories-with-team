import { describe, expect, it } from 'vitest'
import { DELETE, GET, POST } from './route'

async function readPresenceEvent(reader: ReadableStreamDefaultReader<Uint8Array>) {
  while (true) {
    const { value, done } = await reader.read()
    expect(done).toBe(false)
    const chunk = new TextDecoder().decode(value)
    if (chunk.includes('event: presence')) {
      const data = chunk.split('\n').find((line) => line.startsWith('data: '))
      return JSON.parse(data!.slice(6))
    }
  }
}

function presenceRequest(method: 'POST' | 'DELETE', body?: unknown, id?: string) {
  return new Request(`http://localhost/api/presence${id ? `?id=${id}` : ''}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
}

describe('/api/presence', () => {
  it('broadcasts active collaborators and removes them when they leave', async () => {
    const response = await GET()
    const reader = response.body!.getReader()
    const participant = {
      id: 'presence-test-user',
      name: 'ゲスト test',
      mode: 'markdown',
      editing: true,
      away: false,
    }

    try {
      expect(await readPresenceEvent(reader)).not.toContainEqual(
        expect.objectContaining({ id: participant.id }),
      )

      const update = await POST(presenceRequest('POST', participant))
      expect(update.status).toBe(200)
      expect(await readPresenceEvent(reader)).toContainEqual(participant)

      const leave = await DELETE(presenceRequest('DELETE', undefined, participant.id))
      expect(leave.status).toBe(204)
      expect(await readPresenceEvent(reader)).not.toContainEqual(
        expect.objectContaining({ id: participant.id }),
      )
    } finally {
      await reader.cancel()
    }
  })

  it('rejects invalid presence data', async () => {
    const response = await POST(presenceRequest('POST', {
      id: 'invalid-user',
      name: 'Guest',
      mode: 'unknown',
      editing: false,
      away: false,
    }))

    expect(response.status).toBe(400)
    await expect(response.json()).resolves.toEqual({
      error: 'Invalid presence data',
    })
  })
})
