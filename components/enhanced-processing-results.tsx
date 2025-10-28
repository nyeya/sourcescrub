"use client"

import { Download, CheckCircle2, FileText, ArrowLeft, TrendingDown, Zap } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import type { JobResult } from "@/lib/types"
import { useState } from "react"

interface EnhancedProcessingResultsProps {
  result: JobResult
  onReset: () => void
}

export function EnhancedProcessingResults({ result, onReset }: EnhancedProcessingResultsProps) {
  const [expandedFile, setExpandedFile] = useState<string | null>(null)

  const sizeSaved = result.totalOriginalSize - result.totalProcessedSize
  const percentSaved = ((sizeSaved / result.totalOriginalSize) * 100).toFixed(1)

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in">
      {/* Success banner */}
      <Card className="p-6 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border-primary/20">
        <div className="flex items-start gap-4">
          <div className="h-12 w-12 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0">
            <CheckCircle2 className="h-6 w-6 text-primary" />
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-semibold text-foreground mb-3">Processing Complete!</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Files Processed</p>
                <p className="text-2xl font-bold text-foreground">{result.files.length}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Comments Removed</p>
                <p className="text-2xl font-bold text-primary">{result.totalCommentsRemoved}</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Size Reduced</p>
                <p className="text-2xl font-bold text-foreground">{(sizeSaved / 1024).toFixed(1)} KB</p>
              </div>
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Reduction</p>
                <p className="text-2xl font-bold text-primary">{percentSaved}%</p>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3">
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

      {/* Statistics cards */}
      <div className="grid md:grid-cols-3 gap-4">
        <Card className="p-4 border-border/50">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Zap className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Processing Speed</p>
              <p className="text-lg font-semibold text-foreground">{(result.files.length / 2).toFixed(1)} files/sec</p>
            </div>
          </div>
        </Card>
        <Card className="p-4 border-border/50">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <TrendingDown className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Avg. Comments/File</p>
              <p className="text-lg font-semibold text-foreground">
                {(result.totalCommentsRemoved / result.files.length).toFixed(1)}
              </p>
            </div>
          </div>
        </Card>
        <Card className="p-4 border-border/50">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <FileText className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Languages Detected</p>
              <p className="text-lg font-semibold text-foreground">
                {new Set(result.files.map((f) => f.language).filter(Boolean)).size}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* File list */}
      <Card className="p-6 border-border/50">
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Processed Files ({result.files.length})
        </h3>
        <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2">
          {result.files.map((file, index) => (
            <div
              key={index}
              className="flex items-center justify-between p-3 rounded-lg bg-accent/30 hover:bg-accent/50 transition-all cursor-pointer border border-transparent hover:border-border"
              onClick={() => setExpandedFile(expandedFile === file.path ? null : file.path)}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-mono text-foreground truncate">{file.path}</p>
                <div className="flex items-center gap-2 mt-1">
                  {file.language && (
                    <Badge variant="outline" className="text-xs">
                      {file.language}
                    </Badge>
                  )}
                  {file.skipped && (
                    <Badge variant="secondary" className="text-xs">
                      Skipped
                    </Badge>
                  )}
                </div>
              </div>
              <div className="text-right ml-4">
                {!file.skipped && <p className="text-sm font-semibold text-primary">{file.commentsRemoved} removed</p>}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  )
}
