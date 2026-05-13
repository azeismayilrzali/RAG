import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getChatHistory, getChatStats, clearChatHistory } from '@/api/chat'

export const useChatHistory = (projectId: number) =>
  useQuery({
    queryKey: ['chat', projectId],
    queryFn: () => getChatHistory(projectId),
    staleTime: 0,           // always refetch on mount/window focus
    refetchOnWindowFocus: true,
  })

export const useChatStats = (projectId: number) =>
  useQuery({ queryKey: ['chat-stats', projectId], queryFn: () => getChatStats(projectId) })

export const useClearHistory = (projectId: number) => {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => clearChatHistory(projectId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['chat', projectId] })
      qc.invalidateQueries({ queryKey: ['chat-stats', projectId] })
    },
  })
}
