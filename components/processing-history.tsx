"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Download, Clock, FileArchive, Trash2 } from "lucide-react"
import { useState, useEffect } from "react"

interface HistoryItem {
  id: string
  filename: string
  timestamp: number
  filesProcessed: number
  commentsRemoved: number
  sizeSaved: number
}

export function ProcessingHistory() {
  const [history, setHistory] = useState<HistoryItem[]>([])

  useEffect(() => {
    // Load history from localStorage
    const stored = localStorage.getItem("sourcescrub-history")
    if (stored) {
      setHistory(JSON.parse(stored))
    }
  }, [])

  const clearHistory = () => {
    localStorage.removeItem("sourcescrub-history")
    setHistory([])
  }

  const removeItem = (id: string) => {
    const updated = history.filter((item) => item.id !== id)
    setHistory(updated)
    localStorage.setItem("sourcescrub-history", JSON.stringify(updated))
  }

  if (history.length === 0) {
    return (
      <Card className="p-12 text-center border-border/50">
        <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-foreground mb-2">No Processing History</h3>
        <p className="text-sm text-muted-foreground">
          Your processed files will appear here for easy access and re-download.
        </p>
      </Card>
    )
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-foreground">Processing History</h3>
        <Button variant="outline" size="sm" onClick={clearHistory} className="gap-2 bg-transparent">
          <Trash2 className="h-4 w-4" />
          Clear All
        </Button>
      </div>

      <div className="space-y-3">
        {history.map((item) => (
          <Card key={item.id} className="p-4 border-border/50 hover:border-border transition-colors">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                  <FileArchive className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{item.filename}</p>
                  <p className="text-xs text-muted-foreground">{new Date(item.timestamp).toLocaleString()}</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <Badge variant="outline" className="text-xs">
                      {item.filesProcessed} files
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {item.commentsRemoved} comments removed
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      {(item.sizeSaved / 1024).toFixed(1)} KB saved
                    </Badge>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Download className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-destructive hover:text-destructive"
                  onClick={() => removeItem(item.id)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
