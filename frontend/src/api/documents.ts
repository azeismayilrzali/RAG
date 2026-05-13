import client from './client'
import type { DocumentOut } from '@/types'

export const getDocuments = (projectId: number) =>
  client.get<DocumentOut[]>(`/projects/${projectId}/documents`).then((r) => r.data)

export const uploadDocument = (projectId: number, file: File) => {
  const form = new FormData()
  form.append('file', file)
  return client.post<DocumentOut>(`/projects/${projectId}/documents`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then((r) => r.data)
}

export const deleteDocument = (projectId: number, docId: number) =>
  client.delete(`/projects/${projectId}/documents/${docId}`)
