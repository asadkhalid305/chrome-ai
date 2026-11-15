export interface DiscussionReply {
  id: string
  author: string
  initials: string
  text: string
}

export const discussionTitle = 'Planning the repair café'

// Original fictional discussion. Later replies change proposals into decisions;
// the source stays visible so the reader can check what the summary kept.
export const discussionReplies: readonly DiscussionReply[] = [
  {
    id: 'proposal',
    author: 'Nora',
    initials: 'NO',
    text: 'Could we run a small repair café next Saturday? I was thinking of 10 in the morning in the courtyard. We could help neighbors fix bicycles and mend clothes, then share some coffee. Before I put anything on the noticeboard, we need a time, a venue, and a clear list of what we can actually repair.',
  },
  {
    id: 'timing',
    author: 'Sam',
    initials: 'SA',
    text: 'I can bring the bicycle tools, but I cannot get there before one. Would two in the afternoon work instead? The forecast might change, so I would rather have an indoor option. Also, I finally found the missing pump in my hallway, underneath a pile of coats.',
  },
  {
    id: 'venue',
    author: 'Aisha',
    initials: 'AI',
    text: 'I asked about the community hall. Room B looks free from two until four, but I am still waiting for the booking confirmation. The side entrance may be step-free; I have asked the caretaker whether it will be open. Please do not announce accessible entry until we know for sure.',
  },
  {
    id: 'scope',
    author: 'Leo',
    initials: 'LE',
    text: 'I can help with ordinary bicycle repairs and bring two repair stands. I cannot work on electric bikes or electrical appliances. For clothes, I can show people how to replace a button, but we do not yet have someone who can use a sewing machine. Is anyone able to ask another volunteer?',
  },
  {
    id: 'decision',
    author: 'Nora',
    initials: 'NO',
    text: 'Let us settle on Saturday, two to four in the afternoon, and use Room B if Aisha gets the confirmation. I will make the sign-up sheet by Thursday. The notice should say bicycles and simple hand sewing only, with no electrical repairs. Sam brings the tools; Leo brings the stands.',
  },
  {
    id: 'confirmation',
    author: 'Aisha',
    initials: 'AI',
    text: 'The booking is now confirmed: Room B, Saturday, two to four. We can stop considering the courtyard. I still do not have an answer about the side entrance, so accessibility remains an open question. I will follow up with the caretaker tomorrow and update this thread.',
  },
  {
    id: 'capacity',
    author: 'Sam',
    initials: 'SA',
    text: 'Could we limit bookings to twelve bicycles so that nobody waits all afternoon? That is only a suggestion; we have not agreed on a capacity yet. I will bring the pump, tire levers, and a set of Allen keys. There is no need for anyone to buy another pump.',
  },
  {
    id: 'next-step',
    author: 'Nora',
    initials: 'NO',
    text: 'Thanks, everyone. The time and Room B are confirmed. Keep the twelve-bike limit as an open question for our next check-in, and do not publish a number yet. I will ask for another sewing volunteer when I share the draft sign-up sheet. We still need Aisha’s update about the entrance.',
  },
]

export function discussionText(replies: readonly DiscussionReply[]) {
  return `Topic: ${discussionTitle}\n\n${replies.map((reply) => `${reply.author}: ${reply.text}`).join('\n\n')}`
}
