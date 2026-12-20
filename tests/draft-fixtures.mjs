export const draftFixtures = [
  {
    name: 'Competing launch dates',
    notes: [
      { title: 'Client email', text: 'Project goal: Increase newsletter signups.\n\nThe client requested a launch deadline of June 10.' },
      { title: 'Kickoff notes', text: 'The team proposed June 17 as the website launch date.\n\nOpen question: Who will approve the final copy?' },
      { title: 'Scope', text: 'Deliverables include a new homepage and a signup form.' },
    ],
    expected: {
      goals: ['increase newsletter signups'],
      deliverables: ['new homepage', 'signup form'],
      dates: ['june 10', 'june 17'],
      questions: ['approve the final copy'],
    },
  },
  {
    name: 'Missing deadline',
    notes: [
      { title: 'Workshop notes', text: 'Project goal: Teach volunteers to use the ticketing system.\n\nDeliverables include a training guide and three practice exercises.' },
      { title: 'Review notes', text: 'Open question: Who will own the monthly training updates?' },
    ],
    expected: {
      goals: ['teach volunteers'],
      deliverables: ['training guide', 'practice exercises'],
      dates: [],
      questions: ['monthly training updates'],
    },
  },
  {
    name: 'PDF and pasted note',
    files: [{
      path: 'public/sources/northstar-scope.pdf',
      label: 'northstar-scope.pdf · Page 1',
      text: 'The redesign includes a homepage, a work index with three case studies, and a contact page with an inquiry form. The site should adapt to mobile and desktop screens. The client will provide case study images and copy.',
    }],
    notes: [
      { title: 'Project kickoff', text: 'Project goal: Showcase recent case studies and increase client inquiries.\n\nLaunch deadline: June 17.' },
    ],
    expected: {
      goals: ['increase client inquiries'],
      deliverables: ['three case studies', 'inquiry form'],
      dates: ['june 17'],
      questions: [],
    },
  },
]
