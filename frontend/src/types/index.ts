export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
}

export interface UserOut {
  id: number
  email: string
  is_active: boolean
  created_at: string
}

export interface ProjectOut {
  id: number
  user_id: number
  name: string
  description: string | null
  system_prompt: string | null
  created_at: string
}

export interface ProjectCreate {
  name: string
  description?: string
  system_prompt?: string
}

export interface ProjectUpdate {
  name?: string
  description?: string
  system_prompt?: string
}

export interface DocumentOut {
  id: number
  project_id: number
  filename: string
  file_type: string
  chunk_count: number
  created_at: string
}

export interface TokenUsage {
  model: string
  prompt_tokens: number
  completion_tokens: number
  total_tokens: number
  context_window: number
  tokens_remaining: number
  usage_percent: number
}

export interface ChatResponse {
  answer: string
  sources: string[]
  token_usage: TokenUsage
}

export interface ChatMessageOut {
  id: number
  role: 'user' | 'assistant'
  content: string
  model: string | null
  prompt_tokens: number | null
  completion_tokens: number | null
  total_tokens: number | null
  created_at: string
}

export interface ChatSessionStats {
  project_id: number
  total_messages: number
  total_prompt_tokens: number
  total_completion_tokens: number
  total_tokens: number
  models_used: string[]
}
