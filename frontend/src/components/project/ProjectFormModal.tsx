import { useEffect, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X, Loader2, ArrowRight } from 'lucide-react'
import { useCreateProject, useUpdateProject } from '@/hooks/useProjects'
import type { ProjectOut } from '@/types'

interface Props {
  open: boolean
  onClose: () => void
  project?: ProjectOut
}

export default function ProjectFormModal({ open, onClose, project }: Props) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [systemPrompt, setSystemPrompt] = useState('')

  const create = useCreateProject()
  const update = useUpdateProject(project?.id ?? 0)
  const isPending = create.isPending || update.isPending
  const isEdit = !!project

  useEffect(() => {
    if (open) {
      setName(project?.name ?? '')
      setDescription(project?.description ?? '')
      setSystemPrompt(project?.system_prompt ?? '')
    }
  }, [open, project])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    const data = {
      name: name.trim(),
      description: description || undefined,
      system_prompt: systemPrompt || undefined,
    }
    if (project) {
      await update.mutateAsync(data)
    } else {
      await create.mutateAsync(data)
    }
    onClose()
  }

  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 animate-fade-in" style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(8px)' }} />

        <Dialog.Content
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-[calc(100vw-2rem)] max-w-md rounded-3xl overflow-hidden shadow-2xl focus:outline-none"
          style={{ background: 'hsl(var(--card))' }}
        >
          {/* ── Gradient Header ── */}
          <div
            className="relative px-7 pt-8 pb-7"
            style={{
              background: 'linear-gradient(135deg, hsl(258 90% 60% / 0.12) 0%, hsl(258 90% 60% / 0.04) 100%)',
              borderBottom: '1px solid hsl(var(--border))',
            }}
          >
            {/* Close button */}
            <button
              onClick={onClose}
              className="absolute top-5 right-5 w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-black/8 transition-all"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Large icon */}
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5 text-2xl shadow-sm"
              style={{
                background: 'linear-gradient(135deg, hsl(258 90% 60% / 0.2), hsl(258 90% 60% / 0.08))',
                border: '1px solid hsl(258 90% 60% / 0.25)',
              }}
            >
              {isEdit ? '✏️' : '🗂️'}
            </div>

            <Dialog.Title className="text-2xl font-bold text-foreground leading-tight">
              {isEdit ? 'Edit Project' : 'New Project'}
            </Dialog.Title>
            <Dialog.Description className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
              {isEdit
                ? 'Update your project name, description or AI behavior.'
                : 'Set up a workspace, upload documents and chat with your AI.'}
            </Dialog.Description>
          </div>

          {/* ── Form ── */}
          <form onSubmit={handleSubmit}>
            <div className="px-7 py-6 space-y-5">

              {/* Name */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-foreground">
                  Project Name <span className="text-red-500">*</span>
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Legal Assistant, HR Policy Bot..."
                  required
                  autoFocus
                  className="w-full rounded-xl px-4 py-3 text-sm bg-background border-2 border-transparent outline-none transition-all placeholder:text-muted-foreground/50"
                  style={{ boxShadow: '0 0 0 1px hsl(var(--border))' }}
                  onFocus={(e) => { e.currentTarget.style.boxShadow = '0 0 0 2px hsl(258 90% 60% / 0.5)' }}
                  onBlur={(e) => { e.currentTarget.style.boxShadow = '0 0 0 1px hsl(var(--border))' }}
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-foreground">
                  Description
                  <span className="ml-1.5 text-xs font-normal text-muted-foreground">(optional)</span>
                </label>
                <input
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What will this project be used for?"
                  className="w-full rounded-xl px-4 py-3 text-sm bg-background outline-none transition-all placeholder:text-muted-foreground/50"
                  style={{ boxShadow: '0 0 0 1px hsl(var(--border))' }}
                  onFocus={(e) => { e.currentTarget.style.boxShadow = '0 0 0 2px hsl(258 90% 60% / 0.5)' }}
                  onBlur={(e) => { e.currentTarget.style.boxShadow = '0 0 0 1px hsl(var(--border))' }}
                />
              </div>

              {/* System Prompt */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-foreground">
                  System Prompt
                  <span className="ml-1.5 text-xs font-normal text-muted-foreground">(optional)</span>
                </label>
                <textarea
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  placeholder="You are an expert assistant. Answer only based on provided documents..."
                  rows={3}
                  className="w-full resize-none rounded-xl px-4 py-3 text-sm bg-background outline-none transition-all placeholder:text-muted-foreground/50 leading-relaxed"
                  style={{ boxShadow: '0 0 0 1px hsl(var(--border))' }}
                  onFocus={(e) => { e.currentTarget.style.boxShadow = '0 0 0 2px hsl(258 90% 60% / 0.5)' }}
                  onBlur={(e) => { e.currentTarget.style.boxShadow = '0 0 0 1px hsl(var(--border))' }}
                />
                <p className="text-xs text-muted-foreground">Leave empty to use the default prompt.</p>
              </div>
            </div>

            {/* ── Footer ── */}
            <div className="px-7 pb-7 flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 h-11 rounded-xl border border-border text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending || !name.trim()}
                className="flex-1 h-11 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
                style={{
                  background: isPending || !name.trim()
                    ? 'hsl(258 90% 60% / 0.5)'
                    : 'linear-gradient(135deg, hsl(258 90% 55%), hsl(258 90% 65%))',
                  boxShadow: isPending || !name.trim() ? 'none' : '0 4px 15px hsl(258 90% 60% / 0.35)',
                }}
              >
                {isPending ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Saving...</>
                ) : isEdit ? (
                  'Save Changes'
                ) : (
                  <> Create Project <ArrowRight className="w-4 h-4" /></>
                )}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
