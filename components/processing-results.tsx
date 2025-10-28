"use client"

import { Download, CheckCircle2, FileText, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { JobResult } from "@/lib/types"

interface ProcessingResultsProps {
  result: JobResult
  onReset: () => void
}

export function ProcessingResults({ result, onReset }: ProcessingResultsProps) {
  const sizeSaved = result.totalOriginalSize - result.totalProcessedSize
  const percentSaved = ((sizeSaved / result.totalOriginalSize) * 100).toFixed(1)

  return (
    <div className="space-y-6">
      <Card className="p-6 bg-accent border-primary/20">
        <div className="flex items-start gap-4">
          <CheckCircle2 className="h-6 w-6 text-primary flex-shrink-0 mt-1" />
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-foreground mb-2">Processing Complete</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Files Processed</p>
                <p className="text-foreground font-semibold">{result.files.length}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Comments Removed</p>
                <p className="text-foreground font-semibold">{result.totalCommentsRemoved}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Size Saved</p>
                <p className="text-foreground font-semibold">{(sizeSaved / 1024).toFixed(1)} KB</p>
              </div>
              <div>
                <p className="text-muted-foreground">Reduction</p>
                <p className="text-foreground font-semibold">{percentSaved}%</p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <div className="flex gap-3">
        <Button onClick={onReset} variant="outline" className="gap-2 bg-transparent">
          <ArrowLeft className="h-4 w-4" />
          Process Another File
        </Button>
        {result.downloadUrl && (
          <Button asChild className="gap-2">
            <a href={result.downloadUrl} download>
              <Download className="h-4 w-4" />
              Download Processed Archive
            </a>
          </Button>
        )}
      </div>

      <Card className="p-6">
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Processed Files
        </h3>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {result.files.map((file, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-mono text-foreground truncate">{file.path}</p>
                {file.language && (
                  <Badge variant="outline" className="mt-1 text-xs">
                    {file.language}
                  </Badge>
                )}
              </div>
              <div className="text-right ml-4">
                {file.skipped ? (
                  <Badge variant="secondary" className="text-xs">
                    Skipped
                  </Badge>
                ) : (
                  <p className="text-xs text-muted-foreground">{file.commentsRemoved} comments removed</p>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
