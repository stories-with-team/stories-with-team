'use client'

import { useEffect, useRef, useState } from 'react'
import type { PresenceMode, PresenceParticipant } from './presence'

const PRESENCE_URL = '/api/presence'
const HEARTBEAT_INTERVAL = 10_000

export function usePresence(mode: PresenceMode, editing: boolean) {
  const [participants, setParticipants] = useState<PresenceParticipant[]>([])
  const [participantId, setParticipantId] = useState<string | null>(null)
  const [connected, setConnected] = useState(false)
  const [hasError, setHasError] = useState(false)
  const statusRef = useRef({ mode, editing, away: false })
  statusRef.current = { ...statusRef.current, mode, editing }

  useEffect(() => {
    const id = crypto.randomUUID()
    const participant: PresenceParticipant = {
      id,
      name: `ゲスト ${id.slice(0, 4)}`,
      mode: statusRef.current.mode,
      editing: statusRef.current.editing,
      away: document.hidden,
    }
    statusRef.current.away = document.hidden
    setParticipantId(id)

    const publish = async () => {
      try {
        const response = await fetch(PRESENCE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...participant, ...statusRef.current }),
        })
        if (!response.ok) throw new Error('Failed to update collaborator presence')
        setHasError(false)
      } catch (error) {
        setHasError(true)
        console.error('Presence update failed:', error)
      }
    }

    const source = new EventSource(PRESENCE_URL)
    source.addEventListener('open', () => {
      setConnected(true)
      setHasError(false)
    })
    source.addEventListener('error', () => {
      setConnected(false)
      setHasError(true)
    })
    source.addEventListener('presence', (event) => {
      try {
        const nextParticipants = JSON.parse((event as MessageEvent<string>).data) as PresenceParticipant[]
        setParticipants(nextParticipants)
      } catch (error) {
        console.error('Presence update could not be read:', error)
      }
    })

    const visibilityChanged = () => {
      statusRef.current.away = document.hidden
      void publish()
    }
    document.addEventListener('visibilitychange', visibilityChanged)
    const heartbeat = window.setInterval(() => void publish(), HEARTBEAT_INTERVAL)

    return () => {
      window.clearInterval(heartbeat)
      document.removeEventListener('visibilitychange', visibilityChanged)
      source.close()
      void fetch(`${PRESENCE_URL}?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
        keepalive: true,
      }).catch((error: unknown) => console.error('Presence cleanup failed:', error))
    }
  }, [])

  useEffect(() => {
    if (!participantId) return

    const update = async () => {
      try {
        const response = await fetch(PRESENCE_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: participantId,
            name: `ゲスト ${participantId.slice(0, 4)}`,
            ...statusRef.current,
          }),
        })
        if (!response.ok) throw new Error('Failed to update collaborator presence')
      } catch (error) {
        console.error('Presence update failed:', error)
      }
    }

    void update()
  }, [participantId, mode, editing])

  return { participants, participantId, connected, hasError }
}
