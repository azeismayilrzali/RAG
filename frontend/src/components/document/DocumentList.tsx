import { FileText, Trash2, Loader2, Files } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { formatDate } from '@/lib/utils'
import { useDocuments, useDeleteDocument } from '@/hooks/useDocuments'

export default function DocumentList({ projectId }: { projectId: number }) {
  const { data: docs = [], isLoading } = useDocuments(projectId)
  const deleteMut = useDeleteDocument(projectId)

  if (isLoading) return (
    <div className="flex justify-center py-10">
      <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
    </div>
  )

  if (docs.length === 0) return (
    <div className="flex flex-col items-center justify-center py-12 text-center space-y-2">
      <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
        <Files className="w-5 h-5 text-muted-foreground/60" />
      </div>
      <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
      <p className="text-xs text-muted-foreground/60">Upload a PDF or DOCX file above to get started.</p>
    </div>
  )

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground font-medium px-0.5">
        {docs.length} document{docs.length !== 1 ? 's' : ''}
      </p>
      {docs.map((doc) => (
        <div
          key={doc.id}
          className="flex items-center gap-3 p-3 sm:p-4 rounded-xl border border-border bg-card hover:bg-muted/20 transition-colors group"
        >
          <div className="w-9 h-9 rounded-lg bg-primary/8 border border-primary/15 flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4 text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{doc.filename}</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {doc.chunk_count} chunks · {doc.file_type.toUpperCase()} · {formatDate(doc.created_at)}
            </p>
          </div>
          <Button
            variant="ghost" size="icon"
            className="text-muted-foreground hover:text-destructive shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
            onClick={() => deleteMut.mutate(doc.id)}
            disabled={deleteMut.isPending}
          >
            {deleteMut.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          </Button>
        </div>
      ))}
    </div>
  )
}
