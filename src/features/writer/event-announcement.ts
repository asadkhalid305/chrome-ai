export interface EventDetails {
  name: string
  when: string
  where: string
  details: string
}

// Original fictional event. These fields supply facts, not model instructions.
export const sampleEvent: EventDetails = {
  name: 'Neighborhood repair café',
  when: 'Saturday 21 November, 14:00–16:00',
  where: 'Community hall, Room B, Berlin',
  details:
    'Free entry. Bring a bicycle or clothes that need simple hand sewing. No electrical repairs. Tools are provided. No registration required.',
}

export const announcementTask =
  'Write a short, welcoming event announcement using only the supplied event facts. Include the event name, time, place, and practical details. Do not invent links, contact details, accessibility claims, or additional activities. Omit missing details. Return only the announcement in plain text, without a preamble.'

export function eventContext(event: EventDetails) {
  return `Event: ${event.name.trim()}\nWhen: ${event.when.trim()}\nWhere: ${event.where.trim()}${event.details.trim() ? `\nDetails: ${event.details.trim()}` : ''}`
}
