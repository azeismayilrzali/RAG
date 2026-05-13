import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getDocuments, uploadDocument, deleteDocument } from '@/api/documents'

export const useDocuments = (projectId: number) =>
  useQuery({ queryKey: ['documents', projectId], queryFn: () => getDocuments(projectId) })

export const useUploadDocument = (projectId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (file: File) => uploadDocument(projectId, file),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['documents', projectId] }),
  })
}

export const useDeleteDocument = (projectId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (docId: number) => deleteDocument(projectId, docId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['documents', projectId] }),
  })
}
