import type { Draft } from './draft'
import type { ProjectSource } from './retrieval'

export type Review = {
  draft: Draft
  sources: readonly ProjectSource[]
  chosenDate: string | null
  rejected: number
  loadMs: number
  generationMs: number
}

export type ProjectSnapshot = {
  schemaVersion: 1
  sources: ProjectSource[]
  review: Review | null
}

export type ProjectSummary = {
  id: string
  title: string
  head: number
  createdAt: string
  updatedAt: string
}

export type Revision = { revision: number; savedAt: string }
export type OpenProject = ProjectSummary & Revision & { snapshot: ProjectSnapshot }
