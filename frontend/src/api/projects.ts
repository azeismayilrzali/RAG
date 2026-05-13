import client from './client'
import type { ProjectOut, ProjectCreate, ProjectUpdate } from '@/types'

export const getProjects = () => client.get<ProjectOut[]>('/projects').then((r) => r.data)
export const getProject = (id: number) => client.get<ProjectOut>(`/projects/${id}`).then((r) => r.data)
export const createProject = (data: ProjectCreate) => client.post<ProjectOut>('/projects', data).then((r) => r.data)
export const updateProject = (id: number, data: ProjectUpdate) => client.put<ProjectOut>(`/projects/${id}`, data).then((r) => r.data)
export const deleteProject = (id: number) => client.delete(`/projects/${id}`)
