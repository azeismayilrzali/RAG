import { useNavigate } from 'react-router-dom'
import { FolderOpen, Calendar, ArrowRight, Cpu } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import type { ProjectOut } from '@/types'

export default function ProjectCard({ project }: { project: ProjectOut }) {
  const navigate = useNavigate()

  return (
    <div
      className="group relative border border-border bg-card rounded-2xl p-5 flex flex-col gap-3 hover:shadow-lg hover:border-primary/40 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer overflow-hidden"
      onClick={() => navigate(`/projects/${project.id}`)}
    >
      {/* Subtle top accent on hover */}
      <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-primary/60 to-primary/20 opacity-0 group-hover:opacity-100 transition-opacity rounded-t-2xl" />

      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary/15 to-primary/5 border border-primary/20 flex items-center justify-center shrink-0">
          <FolderOpen className="w-5 h-5 text-primary" />
        </div>
        {project.system_prompt && (
          <span className="flex items-center gap-1 text-[10px] bg-primary/8 text-primary border border-primary/15 rounded-full px-2.5 py-1 font-medium">
            <Cpu className="w-2.5 h-2.5" />
            Custom AI
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 space-y-1">
        <h3 className="font-semibold text-foreground truncate group-hover:text-primary transition-colors">
          {project.name}
        </h3>
        {project.description ? (
          <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
            {project.description}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground/40 italic">No description</p>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-1">
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="w-3 h-3" />
          {formatDate(project.created_at)}
        </span>
        <span className="flex items-center gap-1 text-xs text-primary font-semibold opacity-0 group-hover:opacity-100 transition-all translate-x-1 group-hover:translate-x-0">
          Open <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </div>
  )
}
