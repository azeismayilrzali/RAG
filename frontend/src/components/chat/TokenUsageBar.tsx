import { cn } from '@/lib/utils'
import type { TokenUsage } from '@/types'

export default function TokenUsageBar({ usage }: { usage: TokenUsage }) {
  const pct = usage.usage_percent

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-foreground/80">{usage.model}</span>
        <span className="text-muted-foreground">
          <span className={cn(
            'font-medium',
            pct >= 95 ? 'text-destructive' : pct >= 80 ? 'text-yellow-500' : 'text-foreground'
          )}>
            {usage.total_tokens.toLocaleString()}
          </span>
          {' / '}
          {usage.context_window.toLocaleString()} tokens
          <span className="ml-1.5 opacity-50">({pct.toFixed(1)}%)</span>
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all duration-700',
            pct >= 95 ? 'bg-destructive' : pct >= 80 ? 'bg-yellow-500' : 'bg-primary'
          )}
          style={{ width: `${Math.min(pct, 100)}%` }}
        />
      </div>
      <p className="text-[10px] text-muted-foreground text-right">
        {usage.tokens_remaining.toLocaleString()} tokens remaining
      </p>
    </div>
  )
}
