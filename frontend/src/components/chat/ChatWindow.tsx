import { useEffect, useRef, useState } from 'react'
import { Send, Trash2, Loader2, BrainCircuit, MessageSquare } from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import ChatMessage from './ChatMessage'
import TokenUsageBar from './TokenUsageBar'
import { useChatHistory, useClearHistory, useChatStats } from '@/hooks/useChat'
import { streamMessage } from '@/api/chat'
import type { TokenUsage } from '@/types'

const SUGGESTIONS = [
  { icon: '📄', text: 'Summarize the documents' },
  { icon: '🔍', text: 'List the main topics' },
  { icon: '💡', text: 'Extract key points' },
  { icon: '❓', text: 'What can I ask about?' },
]

export default function ChatWindow({ projectId }: { projectId: number }) {
  const qc = useQueryClient()
  const [input, setInput] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [pendingUserMsg, setPendingUserMsg] = useState('')
  const [streamingContent, setStreamingContent] = useState('')
  const [lastUsage, setLastUsage] = useState<TokenUsage | null>(null)
  const [lastSources, setLastSources] = useState<string[]>([])
  const [streamError, setStreamError] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const { data: messages = [], isLoading } = useChatHistory(projectId)
  const { data: stats } = useChatStats(projectId)
  const clearHistory = useClearHistory(projectId)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, streamingContent, isStreaming])

  const handleSend = async (text?: string) => {
    const msg = (text ?? input).trim()
    if (!msg || isStreaming) return

    setInput('')
    setStreamError('')
    setStreamingContent('')
    setPendingUserMsg(msg)
    setIsStreaming(true)

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }

    try {
      await streamMessage(
        projectId,
        msg,
        (chunk) => setStreamingContent((prev) => prev + chunk),
        (sources, tokenUsage) => {
          setLastUsage(tokenUsage)
          setLastSources(sources)
        },
      )
      await Promise.all([
        qc.invalidateQueries({ queryKey: ['chat', projectId] }),
        qc.invalidateQueries({ queryKey: ['chat-stats', projectId] }),
      ])
    } catch (err) {
      setStreamError((err as Error).message || 'Something went wrong. Please try again.')
    } finally {
      setIsStreaming(false)
      setStreamingContent('')
      setPendingUserMsg('')
    }
  }

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend() }
  }

  const showEmpty = !isLoading && messages.length === 0 && !isStreaming

  return (
    <div className="flex flex-col h-full" style={{ background: 'hsl(var(--background))' }}>

      {/* ── Top bar ── */}
      {stats && stats.total_messages > 0 && (
        <div className="shrink-0 flex items-center justify-between px-5 py-2 border-b border-border bg-muted/30">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <MessageSquare className="w-3 h-3 text-primary" />
            <span className="font-medium">{stats.total_messages}</span> messages ·
            <span className="font-medium">{stats.total_tokens.toLocaleString()}</span> tokens
          </div>
          <button
            onClick={() => clearHistory.mutate()}
            disabled={clearHistory.isPending}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive transition-colors px-2 py-1 rounded-lg hover:bg-destructive/8"
          >
            {clearHistory.isPending ? <Loader2 className="w-3 h-3 animate-spin" /> : <Trash2 className="w-3 h-3" />}
            Clear chat
          </button>
        </div>
      )}

      {/* ── Token bar ── */}
      {lastUsage && (
        <div className="shrink-0 px-5 py-2.5 border-b border-border bg-muted/20">
          <TokenUsageBar usage={lastUsage} />
        </div>
      )}

      {/* ── Messages ── */}
      <div className="flex-1 overflow-y-auto min-h-0">

        {isLoading && (
          <div className="flex justify-center items-center h-full">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        )}

        {showEmpty && (
          <div className="flex flex-col items-center justify-center h-full px-6 py-16">
            {/* Hero */}
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center mb-6 shadow-lg">
              <BrainCircuit className="w-10 h-10 text-primary" />
            </div>
            <h2 className="text-2xl font-bold mb-2 text-foreground">Ask me anything</h2>
            <p className="text-sm text-muted-foreground text-center max-w-sm mb-10 leading-relaxed">
              I've read all your documents. Ask questions, get summaries, or explore the content.
            </p>

            {/* Suggestion cards */}
            <div className="grid grid-cols-2 gap-3 w-full max-w-md">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s.text}
                  onClick={() => handleSend(s.text)}
                  className="flex items-start gap-3 px-4 py-3.5 rounded-2xl border border-border bg-card hover:bg-muted/50 hover:border-primary/30 hover:shadow-sm text-left transition-all group active:scale-[0.98]"
                >
                  <span className="text-lg leading-none mt-0.5">{s.icon}</span>
                  <span className="text-xs text-muted-foreground font-medium leading-relaxed group-hover:text-foreground transition-colors">
                    {s.text}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {!showEmpty && !isLoading && (
          <div className="max-w-4xl mx-auto px-4 sm:px-8 py-8 space-y-8">
            {messages.map((msg, i) => (
              <ChatMessage
                key={msg.id}
                message={msg}
                sources={
                  !isStreaming && msg.role === 'assistant' && i === messages.length - 1
                    ? lastSources
                    : undefined
                }
              />
            ))}

            {/* Pending user message while streaming */}
            {pendingUserMsg && (
              <ChatMessage
                key="pending-user"
                message={{
                  id: -1, role: 'user', content: pendingUserMsg,
                  model: null, prompt_tokens: null, completion_tokens: null,
                  total_tokens: null, created_at: new Date().toISOString(),
                }}
              />
            )}

            {/* Streaming AI bubble */}
            {isStreaming && (
              <div className="flex items-start gap-3 animate-slide-up">
                <div className="w-8 h-8 rounded-full bg-primary/15 border border-primary/25 flex items-center justify-center shrink-0 mt-0.5">
                  <BrainCircuit className="w-4 h-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0 pt-1">
                  {streamingContent ? (
                    <p className="text-sm leading-7 whitespace-pre-wrap break-words text-foreground">
                      {streamingContent}
                      <span className="inline-block w-[3px] h-[1.1em] bg-primary ml-0.5 animate-pulse align-middle rounded-sm" />
                    </p>
                  ) : (
                    <div className="flex items-center gap-1.5 py-1">
                      <span className="w-2 h-2 rounded-full bg-primary/70 animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 rounded-full bg-primary/70 animate-bounce" style={{ animationDelay: '120ms' }} />
                      <span className="w-2 h-2 rounded-full bg-primary/70 animate-bounce" style={{ animationDelay: '240ms' }} />
                    </div>
                  )}
                </div>
              </div>
            )}

            {streamError && (
              <div className="text-sm text-destructive bg-destructive/8 border border-destructive/20 rounded-xl px-4 py-3">
                ⚠ {streamError}
              </div>
            )}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* ── Input ── */}
      <div className="shrink-0 px-4 sm:px-8 py-4 border-t border-border bg-background">
        <div className="max-w-4xl mx-auto">
          <div className="relative flex items-end gap-2 bg-card border-2 border-border rounded-2xl px-4 py-3 shadow-sm focus-within:border-primary/50 focus-within:shadow-md transition-all duration-200">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              onInput={(e) => {
                const t = e.currentTarget
                t.style.height = 'auto'
                t.style.height = Math.min(t.scrollHeight, 128) + 'px'
              }}
              placeholder="Ask a question about your documents..."
              rows={1}
              disabled={isStreaming}
              className="flex-1 resize-none bg-transparent text-sm focus:outline-none placeholder:text-muted-foreground/60 leading-6 min-h-[24px] max-h-32 disabled:opacity-50"
            />
            <Button
              onClick={() => handleSend()}
              disabled={!input.trim() || isStreaming}
              size="icon"
              className="h-9 w-9 rounded-xl shrink-0 shadow-sm"
            >
              {isStreaming
                ? <Loader2 className="w-4 h-4 animate-spin" />
                : <Send className="w-4 h-4" />
              }
            </Button>
          </div>
          <p className="text-center text-[11px] text-muted-foreground/40 mt-2">
            Enter to send · Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  )
}
