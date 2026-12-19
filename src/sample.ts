export const sources = {
  email: {
    title: 'Client email',
    detail: 'Email · May 12',
    excerpts: [
      'We’re refreshing the Northstar Studio website to show more of our recent work and make it easier for prospective clients to get in touch.',
      'We’d like the new site to launch on June 10.',
    ],
  },
  kickoff: {
    title: 'Kickoff notes',
    detail: 'Meeting notes · May 15',
    excerpts: [
      'The team discussed a June 17 launch to leave time for a final review of the case studies.',
      'We still need to confirm who will approve the final website copy.',
    ],
  },
  scope: {
    title: 'Scope outline',
    detail: 'PDF · Page 1',
    excerpts: [
      'The redesign includes a homepage, a work index with three case studies, and a contact page with an inquiry form.',
      'The site should adapt to mobile and desktop screens. The client will provide case study images and copy.',
    ],
  },
} as const

export type SourceId = keyof typeof sources
export type Citation = { source: SourceId; excerpt: number }

export const project = {
  title: 'Northstar website redesign',
  summary: 'A website refresh for an independent design studio.',
  filename: 'northstar-website-redesign-brief.md',
}

export const briefSections = [
  {
    id: 'goal',
    title: 'Project goal',
    text: 'Showcase Northstar Studio’s recent work and make it easier for prospective clients to get in touch.',
    citation: { source: 'email', excerpt: 0 },
  },
  {
    id: 'deliverables',
    title: 'Deliverables',
    text: 'A homepage, a work index with three case studies, and a contact page with an inquiry form.',
    citation: { source: 'scope', excerpt: 0 },
  },
  {
    id: 'open-question',
    title: 'Open question',
    text: 'Who will approve the final website copy?',
    citation: { source: 'kickoff', excerpt: 1 },
  },
] as const

export type SectionId = (typeof briefSections)[number]['id']
export type BriefEdits = Partial<Record<SectionId, string>>

export const deadlineOptions = [
  { date: 'June 10', citation: { source: 'email', excerpt: 1 } },
  { date: 'June 17', citation: { source: 'kickoff', excerpt: 0 } },
] as const

export type Deadline = (typeof deadlineOptions)[number]['date']

export function citationLabel(citation: Citation) {
  const source = sources[citation.source]
  return `${source.title} (${source.detail})`
}

export function createMarkdown(edits: BriefEdits, deadline: Deadline | null) {
  const sections = briefSections.map((section) => {
    const edit = edits[section.id]
    const attribution = edit === undefined
      ? `Source — ${citationLabel(section.citation)}`
      : 'Reviewer-entered'
    return `## ${section.title}\n\n${edit ?? section.text}\n\n${attribution}`
  })
  const decision = deadlineOptions.find((option) => option.date === deadline)
  const timing = decision
    ? `**${decision.date}** (reviewer decision)\n\nSource — ${citationLabel(decision.citation)}`
    : `**Unresolved**\n\n${deadlineOptions.map((option) =>
      `- ${option.date} — ${citationLabel(option.citation)}`).join('\n')}`
  return [`# ${project.title}`, project.summary, ...sections.slice(0, 2),
    `## Launch date\n\n${timing}`, sections[2], ''].join('\n\n')
}
