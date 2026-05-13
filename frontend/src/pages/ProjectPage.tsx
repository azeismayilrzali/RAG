import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { ChevronLeft, MessageSquare, FileText, Settings, Trash2, Loader2, Save, LogOut, BrainCircuit } from 'lucide-react'
import * as Tabs from '@radix-ui/react-tabs'
import { Button } from '@/components/ui/button'
import { useAuthStore } from '@/store/auth'
import ChatWindow from '@/components/chat/ChatWindow'
import DocumentUpload from '@/components/document/DocumentUpload'
import DocumentList from '@/components/document/DocumentList'
import ProjectFormModal from '@/components/project/ProjectFormModal'
import { useProject, useDeleteProject, useUpdateProject } from '@/hooks/useProjects'

export default function ProjectPage() {
  const { id } = useParams<{ id: string }>()
  const projectId = Number(id)
  const navigate = useNavigate()
  const logout = useAuthStore((s) => s.logout)

  const { data: project, isLoading } = useProject(projectId)
  const deleteProject = useDeleteProject()
  const updateProject = useUpdateProject(projectId)

  const [editOpen, setEditOpen] = useState(false)
  const [systemPrompt, setSystemPrompt] = useState('')
  const [promptSaved, setPromptSaved] = useState(false)

  const handleLogout = () => { logout(); navigate('/login') }

  const handleDelete = async () => {
    if (!confirm('Delete this project? All documents and chat history will be permanently removed.')) return
    await deleteProject.mutateAsync(projectId)
    navigate('/')
  }

  const handleSavePrompt = async () => {
    await updateProject.mutateAsync({ system_prompt: systemPrompt })
    setPromptSaved(true)
    setTimeout(() => setPromptSaved(false), 2000)
  }

  if (isLoading) return (
    <div className="h-screen bg-background flex items-center justify-center">
      <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
    </div>
  )

  if (!project) return (
    <div className="h-screen bg-background flex items-center justify-center">
      <div className="text-center space-y-2">
        <p className="text-muted-foreground">Project not found.</p>
        <Link to="/" className="text-primary text-sm hover:underline">Back to Dashboard</Link>
      </div>
    </div>
  )

  return (
    <div className="h-screen bg-background flex flex-col overflow-hidden">

      {/* ── Single compact header bar ── */}
      <Tabs.Root defaultValue="chat" className="flex-1 min-h-0 flex flex-col overflow-hidden">

        <header className="shrink-0 border-b border-border bg-background/95 backdrop-blur-sm z-10">
          <div className="flex items-center h-12 px-3 gap-2">

            {/* Back + project name */}
            <button
              onClick={() => navigate('/')}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-all shrink-0"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 min-w-0 shrink-0 max-w-[180px] sm:max-w-xs">
              <div className="w-6 h-6 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                <BrainCircuit className="w-3.5 h-3.5 text-primary" />
              </div>
              <span className="font-semibold text-sm truncate text-foreground">{project.name}</span>
            </div>

            {/* Divider */}
            <div className="w-px h-5 bg-border shrink-0 mx-1" />

            {/* Tabs — inline underline style */}
            <Tabs.List className="flex items-center gap-0.5 flex-1">
              {[
                { value: 'chat',     icon: MessageSquare, label: 'Chat' },
                { value: 'docs',     icon: FileText,      label: 'Documents' },
                { value: 'settings', icon: Settings,      label: 'Settings' },
              ].map(({ value, icon: Icon, label }) => (
                <Tabs.Trigger
                  key={value}
                  value={value}
                  className="flex items-center gap-1.5 px-3 h-8 rounded-lg text-sm text-muted-foreground font-medium transition-all whitespace-nowrap data-[state=active]:bg-muted data-[state=active]:text-foreground hover:text-foreground hover:bg-muted/60"
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </Tabs.Trigger>
              ))}
            </Tabs.List>

            {/* Sign out */}
            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 px-2.5 h-8 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted transition-all shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:block">Sign Out</span>
            </button>

          </div>
        </header>

        {/* ── Chat: full screen below header ── */}
        <Tabs.Content
          value="chat"
          className="data-[state=inactive]:hidden flex-1 min-h-0 flex flex-col overflow-hidden"
        >
          <ChatWindow projectId={projectId} />
        </Tabs.Content>

        {/* ── Documents ── */}
        <Tabs.Content
          value="docs"
          className="data-[state=inactive]:hidden flex-1 min-h-0 overflow-y-auto"
        >
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 space-y-4">
            <DocumentUpload projectId={projectId} />
            <DocumentList projectId={projectId} />
          </div>
        </Tabs.Content>

        {/* ── Settings ── */}
        <Tabs.Content
          value="settings"
          className="data-[state=inactive]:hidden flex-1 min-h-0 overflow-y-auto"
        >
          <div className="max-w-xl mx-auto px-4 sm:px-6 py-6 space-y-5">

            <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
              <h2 className="font-semibold">Project Info</h2>
              <div className="space-y-1">
                <p className="text-sm"><span className="text-muted-foreground">Name:</span> {project.name}</p>
                {project.description && (
                  <p className="text-sm"><span className="text-muted-foreground">Description:</span> {project.description}</p>
                )}
              </div>
              <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                Edit Name & Description
              </Button>
            </div>

            <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="font-semibold">System Prompt</h2>
                <p className="text-xs text-muted-foreground mt-1">
                  Controls how the AI responds. Leave empty to use the default prompt.
                </p>
              </div>
              <textarea
                defaultValue={project.system_prompt ?? ''}
                onChange={(e) => setSystemPrompt(e.target.value)}
                rows={5}
                placeholder="You are an expert assistant specialized in..."
                className="w-full resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ring transition-colors"
              />
              <Button size="sm" onClick={handleSavePrompt} disabled={updateProject.isPending} className="gap-2">
                {updateProject.isPending
                  ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  : <Save className="w-3.5 h-3.5" />
                }
                {promptSaved ? 'Saved ✓' : 'Save Prompt'}
              </Button>
            </div>

            <div className="bg-destructive/5 border border-destructive/20 rounded-2xl p-5 space-y-3">
              <h2 className="font-semibold text-destructive">Danger Zone</h2>
              <p className="text-sm text-muted-foreground">
                Deleting this project will permanently remove all documents, vectors, and chat history.
              </p>
              <Button
                variant="destructive" size="sm"
                onClick={handleDelete}
                disabled={deleteProject.isPending}
                className="gap-2"
              >
                {deleteProject.isPending
                  ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  : <Trash2 className="w-3.5 h-3.5" />
                }
                Delete Project
              </Button>
            </div>

          </div>
        </Tabs.Content>
      </Tabs.Root>

      <ProjectFormModal open={editOpen} onClose={() => setEditOpen(false)} project={project} />
    </div>
  )
}
