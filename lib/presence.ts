export type PresenceMode = 'storyboard' | 'markdown'

export type PresenceParticipant = {
  id: string
  name: string
  mode: PresenceMode
  editing: boolean
  away: boolean
}
