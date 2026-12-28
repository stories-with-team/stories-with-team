import type { PresenceParticipant } from '@/lib/presence'

type ActiveParticipant = PresenceParticipant & { lastSeen: number }
type PresenceClient = {
  controller: ReadableStreamDefaultController<Uint8Array>
  encoder: TextEncoder
}

let participants = new Map<string, ActiveParticipant>()
const clients = new Set<PresenceClient>()
const PARTICIPANT_TIMEOUT = 30_000

function getActiveParticipants(
  currentParticipants: ReadonlyMap<string, ActiveParticipant>,
  now: number,
) {
  const activeParticipants = new Map(
    [...currentParticipants].filter(([, participant]) => now - participant.lastSeen <= PARTICIPANT_TIMEOUT),
  )

  return {
    participants: activeParticipants,
    active: [...activeParticipants.values()].map(({ lastSeen: _lastSeen, ...participant }) => participant),
    changed: activeParticipants.size !== currentParticipants.size,
  }
}

function broadcastParticipants() {
  const snapshot = getActiveParticipants(participants, Date.now())
  participants = snapshot.participants
  const { active } = snapshot
  const message = `event: presence\ndata: ${JSON.stringify(active)}\n\n`

  for (const client of clients) {
    try {
      client.controller.enqueue(client.encoder.encode(message))
    } catch {
      clients.delete(client)
    }
  }
}

function isPresencePayload(value: unknown): value is PresenceParticipant {
  if (!value || typeof value !== 'object') return false

  const participant = value as Partial<PresenceParticipant>
  return (
    typeof participant.id === 'string' &&
    participant.id.length > 0 &&
    participant.id.length <= 64 &&
    typeof participant.name === 'string' &&
    participant.name.length > 0 &&
    participant.name.length <= 32 &&
    (participant.mode === 'storyboard' || participant.mode === 'markdown') &&
    typeof participant.editing === 'boolean' &&
    typeof participant.away === 'boolean'
  )
}

export async function GET() {
  let client: PresenceClient | undefined
  let keepAlive: ReturnType<typeof setInterval>
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const connectedClient = { controller, encoder: new TextEncoder() }
      client = connectedClient
      clients.add(connectedClient)
      const snapshot = getActiveParticipants(participants, Date.now())
      participants = snapshot.participants
      const { active, changed } = snapshot
      controller.enqueue(
        connectedClient.encoder.encode(`event: presence\ndata: ${JSON.stringify(active)}\n\n`),
      )
      if (changed) broadcastParticipants()
      keepAlive = setInterval(() => {
        try {
          controller.enqueue(connectedClient.encoder.encode(':keep-alive\n\n'))
        } catch {
          clearInterval(keepAlive)
          clients.delete(connectedClient)
        }
      }, 25_000)
    },
    cancel() {
      clearInterval(keepAlive)
      if (client) clients.delete(client)
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  })
}

export async function POST(request: Request) {
  const payload: unknown = await request.json().catch(() => null)
  if (!isPresencePayload(payload)) {
    return Response.json({ error: 'Invalid presence data' }, { status: 400 })
  }

  const snapshot = getActiveParticipants(participants, Date.now())
  participants = snapshot.participants
  const previous = participants.get(payload.id)
  participants.set(payload.id, { ...payload, lastSeen: Date.now() })

  const changed =
    snapshot.changed ||
    !previous ||
    previous.name !== payload.name ||
    previous.mode !== payload.mode ||
    previous.editing !== payload.editing ||
    previous.away !== payload.away
  if (changed) broadcastParticipants()

  return Response.json({ ok: true, count: participants.size })
}

export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get('id')
  if (!id || id.length > 64) {
    return Response.json({ error: 'Invalid participant id' }, { status: 400 })
  }

  if (participants.delete(id)) broadcastParticipants()
  return new Response(null, { status: 204 })
}
