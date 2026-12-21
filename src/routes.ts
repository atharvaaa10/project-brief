import { useEffect, useState } from 'react'

const routes = ['overview', 'example', 'guide', 'workspace/sources', 'workspace/evidence', 'workspace/review'] as const
export type Route = (typeof routes)[number]
export type WorkspaceStep = 'sources' | 'evidence' | 'review'
export const workspacePages = [
  { step: 'sources', label: 'Add sources', title: 'Add your sources' },
  { step: 'evidence', label: 'Find evidence', title: 'Find supporting evidence' },
  { step: 'review', label: 'Review brief', title: 'Generate and review a brief' },
] as const

function readRoute(): Route {
  const path = window.location.hash.replace(/^#\/?/, '').replace(/\/$/, '')
  if (path === 'workspace') return 'workspace/sources'
  return routes.find((route) => route === path) ?? 'overview'
}

export function useRoute() {
  const [route, setRoute] = useState(readRoute)
  useEffect(() => {
    const changed = () => setRoute(readRoute())
    window.addEventListener('hashchange', changed)
    return () => window.removeEventListener('hashchange', changed)
  }, [])
  return route
}
