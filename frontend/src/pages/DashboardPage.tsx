import { useState } from 'react'
import { Plus, Loader2, FolderOpen, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Navbar from '@/components/layout/Navbar'
import ProjectCard from '@/components/project/ProjectCard'
import ProjectFormModal from '@/components/project/ProjectFormModal'
import { useProjects } from '@/hooks/useProjects'

export default function DashboardPage() {
  const [modalOpen, setModalOpen] = useState(false)
  const { data: projects = [], isLoading } = useProjects()

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">My Projects</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Manage your document-powered AI assistants
            </p>
          </div>
          <Button onClick={() => setModalOpen(true)} className="gap-2 self-start sm:self-auto">
            <Plus className="w-4 h-4" />
            New Project
          </Button>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        )}

        {/* Empty state */}
        {!isLoading && projects.length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 text-center space-y-4">
            <div className="w-20 h-20 rounded-3xl bg-primary/8 border border-primary/15 flex items-center justify-center">
              <FolderOpen className="w-9 h-9 text-primary/60" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-semibold text-lg">No projects yet</h3>
              <p className="text-muted-foreground text-sm max-w-xs">
                Create your first project, upload documents, and start chatting with your AI assistant.
              </p>
            </div>
            <Button onClick={() => setModalOpen(true)} className="mt-2 gap-2">
              <Sparkles className="w-4 h-4" />
              Create First Project
            </Button>
          </div>
        )}

        {/* Grid */}
        {!isLoading && projects.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {projects.map((p) => <ProjectCard key={p.id} project={p} />)}
          </div>
        )}
      </main>

      <ProjectFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  )
}
