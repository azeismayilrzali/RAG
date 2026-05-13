import client from './client'
import { useAuthStore } from '@/store/auth'
import type { ChatResponse, ChatMessageOut, ChatSessionStats, TokenUsage } from '@/types'

export const sendMessage = (projectId: number, message: string) =>
  client.post<ChatResponse>(`/projects/${projectId}/chat`, { message }).then((r) => r.data)

export const getChatHistory = (projectId: number, skip = 0, limit = 100) =>
  client.get<ChatMessageOut[]>(`/projects/${projectId}/chat/history`, { params: { skip, limit } }).then((r) => r.data)

export const getChatStats = (projectId: number) =>
  client.get<ChatSessionStats>(`/projects/${projectId}/chat/stats`).then((r) => r.data)

export const clearChatHistory = (projectId: number) =>
  client.delete(`/projects/${projectId}/chat/history`)

export const streamMessage = async (
  projectId: number,
  message: string,
  onChunk: (content: string) => void,
  onDone: (sources: string[], tokenUsage: TokenUsage) => void,
): Promise<void> => {
  const token = useAuthStore.getState().accessToken

  const response = await fetch(`/api/projects/${projectId}/chat/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ message }),
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({ detail: 'Stream request failed' }))
    throw new Error(err.detail ?? 'Stream failed')
  }

  const reader = response.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })

    // Process complete SSE lines
    const lines = buffer.split('\n')
    buffer = lines.pop() ?? ''

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      const jsonStr = line.slice(6).trim()
      if (!jsonStr) continue
      try {
        const data = JSON.parse(jsonStr)
        if (data.type === 'chunk' && data.content) {
          onChunk(data.content)
        } else if (data.type === 'done') {
          onDone(data.sources ?? [], data.token_usage)
        }
      } catch {
        // ignore malformed lines
      }
    }
  }
}
