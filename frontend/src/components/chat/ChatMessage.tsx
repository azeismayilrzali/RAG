import { cn } from '@/lib/utils'
import { BrainCircuit, FileText, User } from 'lucide-react'
import type { ChatMessageOut } from '@/types'

interface Props {
  message: ChatMessageOut
  sources?: string[]
}

export default function ChatMessage({ message, sources }: Props) {
  const isUser = message.role === 'user'

  if (isUser) {
    return (
      <div className="flex items-start justify-end gap-3 animate-slide-up">
        <div className="max-w-[70%] space-y-1">
          <div className="bg-primary text-primary-foreground rounded-2xl rounded-tr-sm px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-sm">
            {message.content}
          </div>
        </div>
        <div className="w-8 h-8 rounded-full bg-muted border border-border flex items-center justify-center shrink-0 mt-0.5">
          <User className="w-4 h-4 text-muted-foreground" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex items-start gap-3 animate-slide-up">
      <div className="w-8 h-8 rounded-full bg-primary/15 border border-primary/25 flex items-center justify-center shrink-0 mt-0.5">
        <BrainCircuit className="w-4 h-4 text-primary" />
      </div>

      <div className="flex-1 min-w-0 space-y-3 pt-0.5">
        <div className="text-sm leading-7 whitespace-pre-wrap break-words text-foreground">
          {message.content}
        </div>

        {sources && sources.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 pb-1">
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <FileText className="w-3 h-3" />
              Sources
            </span>
            {sources.map((s) => (
              <span
                key={s}
                className="text-xs bg-primary/10 text-primary border border-primary/20 px-2.5 py-1 rounded-full font-medium"
              >
                {s}
              </span>
            ))}
          </div>
        )}

        {message.total_tokens && (
          <p className="text-[11px] text-muted-foreground/50">
            {message.total_tokens.toLocaleString()} tokens
            {message.model && <span className="ml-1 opacity-70">· {message.model}</span>}
          </p>
        )}
      </div>
    </div>
  )
}
