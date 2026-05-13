import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getProjects, getProject, createProject, updateProject, deleteProject } from '@/api/projects'
import type { ProjectCreate, ProjectUpdate } from '@/types'

export const useProjects = () => useQuery({ queryKey: ['projects'], queryFn: getProjects })

export const useProject = (id: number) =>
  useQuery({ queryKey: ['projects', id], queryFn: () => getProject(id) })

export const useCreateProject = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: ProjectCreate) => createProject(data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  })
}

export const useUpdateProject = (id: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (data: ProjectUpdate) => updateProject(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  })
}

export const useDeleteProject = () => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteProject(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
  })
}
