import { BookOpen, ChevronRight, Files, LayoutGrid, PanelTop, ShieldCheck, Workflow } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import type { Route } from './routes'

const navigation = [
  { path: 'overview', label: 'Overview', icon: LayoutGrid },
  { path: 'workspace/sources', label: 'Workspace', icon: Workflow },
  { path: 'example', label: 'Example brief', icon: Files },
  { path: 'guide', label: 'Quick guide', icon: BookOpen },
] as const

export function AppShell({ route, children }: { route: Route; children: ReactNode }) {
  const content = useRef<HTMLElement>(null)
  const initialRoute = useRef(route)
  const current = navigation.find(({ path }) => path === route) ?? navigation[1]
  const desktop = import.meta.env.MODE === 'desktop'

  useEffect(() => {
    if (initialRoute.current === route) return
    initialRoute.current = route
    window.scrollTo(0, 0)
    content.current?.querySelector<HTMLElement>('section:not([hidden]) h1')?.focus({ preventScroll: true })
  }, [route])

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content" onClick={(event) => {
        event.preventDefault()
        content.current?.focus()
      }}>Skip to content</a>
      <aside className="app-sidebar">
        <a className="brand" href="#/overview" aria-label="Project Brief home">
          <span className="brand-mark"><PanelTop size={22} strokeWidth={2.3} aria-hidden="true" /></span>
          <span>Project Brief</span>
        </a>
        <nav className="app-nav" aria-label="Main navigation">
          {navigation.map(({ path, label, icon: Icon }) => (
            <a key={path} href={'#/' + path} aria-current={current.path === path ? 'page' : undefined}>
              <Icon size={18} strokeWidth={1.9} aria-hidden="true" /> <span>{label}</span>
              {current.path === path && <ChevronRight className="nav-chevron" size={15} aria-hidden="true" />}
            </a>
          ))}
        </nav>
        <div className="sidebar-note">
          <ShieldCheck size={20} aria-hidden="true" />
          <div><strong>On-device AI</strong><p>{desktop ? 'Projects save on this computer.' : 'Your sources stay in this browser tab.'}</p></div>
        </div>
      </aside>
      <div className="app-body">
        <header className="app-topbar">
          <div className="breadcrumb"><span>Project Brief</span><ChevronRight size={14} aria-hidden="true" /><strong>{current.label}</strong></div>
          <div className="edition"><span aria-hidden="true" />{desktop ? 'Local edition' : 'Browser demo'}</div>
        </header>
        <main className="app-content" id="main-content" ref={content} tabIndex={-1}>{children}</main>
      </div>
    </div>
  )
}
