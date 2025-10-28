"use client"

import type React from "react"
import { useState, useCallback, useRef, useEffect } from "react"
import { Upload, FileArchive, AlertCircle, X, Sparkles } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { ProcessingResults } from "./processing-results"
import type { JobResult } from "@/lib/types"

const MAX_FILE_SIZE = 100 * 1024 * 1024 // 100MB

export function FileUpload() {
  const [file, setFile] = useState<File | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<JobResult | null>(null)
  const [currentFile, setCurrentFile] = useState<string>("")
  const [processedFiles, setProcessedFiles] = useState<number>(0)
  const [totalFiles, setTotalFiles] = useState<number>(0)
  
  const dragCounterRef = useRef(0)
  const pollIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const abortControllerRef = useRef<AbortController | null>(null)

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current)
      }
      if (abortControllerRef.current) {
        abortControllerRef.current.abort()
      }
    }
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounterRef.current++
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragCounterRef.current--
    if (dragCounterRef.current === 0) {
      setIsDragging(false)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
    dragCounterRef.current = 0

    const droppedFile = e.dataTransfer.files[0]
    if (droppedFile) {
      validateAndSetFile(droppedFile)
    } else {
      setError("No file found in drop")
    }
  }, [])

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0]
    if (selectedFile) {
      validateAndSetFile(selectedFile)
    }
    // Reset input to allow selecting the same file again
    e.target.value = ""
  }, [])

  const validateAndSetFile = (file: File) => {
    setError(null)
    setResult(null)
    setProgress(0)
    setCurrentFile("")
    setProcessedFiles(0)
    setTotalFiles(0)

    if (!file.name.endsWith(".zip")) {
      setError("Please upload a ZIP file (.zip extension required)")
      return
    }

    if (file.size === 0) {
      setError("File is empty")
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError(`File size (${(file.size / 1024 / 1024).toFixed(2)}MB) exceeds ${MAX_FILE_SIZE / 1024 / 1024}MB limit`)
      return
    }

    setFile(file)
  }

  const handleProcess = async () => {
    if (!file) return

    // Cleanup any existing poll
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current)
      pollIntervalRef.current = null
    }

    // Create new abort controller
    abortControllerRef.current = new AbortController()

    setIsProcessing(true)
    setError(null)
    setProgress(0)
    setCurrentFile("")
    setProcessedFiles(0)
    setTotalFiles(0)

    try {
      const formData = new FormData()
      formData.append("file", file)

      const response = await fetch("/api/jobs", {
        method: "POST",
        body: formData,
        signal: abortControllerRef.current.signal,
      })

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}))
        throw new Error(errorData.error || `Server error: ${response.status}`)
      }

      const { jobId } = await response.json()

      // Poll for progress with exponential backoff
      let pollDelay = 500
      const maxPollDelay = 2000

      const poll = async () => {
        try {
          const statusResponse = await fetch(`/api/jobs/${jobId}`, {
            signal: abortControllerRef.current?.signal,
          })

          if (!statusResponse.ok) {
            throw new Error("Failed to fetch job status")
          }

          const status = await statusResponse.json()

          setProgress(status.progress || 0)
          
          if (status.currentFile) {
            setCurrentFile(status.currentFile)
          }
          
          if (status.processedFiles !== undefined) {
            setProcessedFiles(status.processedFiles)
          }
          
          if (status.totalFiles !== undefined) {
            setTotalFiles(status.totalFiles)
          }

          if (status.status === "completed") {
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current)
              pollIntervalRef.current = null
            }
            setIsProcessing(false)

            // Fetch results
            const resultResponse = await fetch(`/api/jobs/${jobId}/result`, {
              signal: abortControllerRef.current?.signal,
            })

            if (!resultResponse.ok) {
              throw new Error("Failed to fetch results")
            }

            const resultData = await resultResponse.json()
            setResult(resultData)

            // Save to history (with error handling) — avoid duplicates
            try {
              const historyItem = {
                id: jobId,
                filename: file.name,
                timestamp: Date.now(),
                filesProcessed: resultData.files?.length || 0,
                commentsRemoved: resultData.totalCommentsRemoved || 0,
                sizeSaved: (resultData.totalOriginalSize || 0) - (resultData.totalProcessedSize || 0),
              }
              const history = JSON.parse(localStorage.getItem("sourcescrub-history") || "[]")
              if (!history.some((h: any) => h.id === jobId)) {
                history.unshift(historyItem)
                localStorage.setItem("sourcescrub-history", JSON.stringify(history.slice(0, 20)))
              }
            } catch (storageErr) {
              console.warn("Could not save to history:", storageErr)
            }
          } else if (status.status === "failed") {
            if (pollIntervalRef.current) {
              clearInterval(pollIntervalRef.current)
              pollIntervalRef.current = null
            }
            setIsProcessing(false)
            setError(status.error || "Processing failed")
          } else {
            // Increase poll delay for long-running jobs
            if (pollDelay < maxPollDelay) {
              pollDelay = Math.min(pollDelay * 1.2, maxPollDelay)
            }
          }
        } catch (err) {
          if (err instanceof Error && err.name === "AbortError") {
            return // Ignore abort errors
          }
          
          if (pollIntervalRef.current) {
            clearInterval(pollIntervalRef.current)
            pollIntervalRef.current = null
          }
          setIsProcessing(false)
          setError(err instanceof Error ? err.message : "Failed to poll job status")
        }
      }

      // Initial poll
      await poll()

      // Set up interval polling
      pollIntervalRef.current = setInterval(poll, pollDelay)
    } catch (err) {
      setIsProcessing(false)
      
      if (err instanceof Error && err.name === "AbortError") {
        setError("Upload cancelled")
      } else {
        setError(err instanceof Error ? err.message : "An error occurred")
      }
    }
  }

  const handleReset = () => {
    // Cleanup polling
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current)
      pollIntervalRef.current = null
    }

    // Abort any ongoing requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }

    setFile(null)
    setResult(null)
    setError(null)
    setProgress(0)
    setIsProcessing(false)
    setCurrentFile("")
    setProcessedFiles(0)
    setTotalFiles(0)
  }

  if (result) {
    return <ProcessingResults result={result} onReset={handleReset} />
  }

  return (
    <Card className="p-8 border-border/50 gradient-border">
      <div className="space-y-6">
        <div
          onDragOver={handleDragOver}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={`relative border-2 border-dashed rounded-xl p-12 text-center transition-all duration-300 ${
            isDragging
              ? "border-primary bg-primary/5 scale-[1.02]"
              : "border-border hover:border-primary/50 hover:bg-accent/50"
          } ${isProcessing ? "pointer-events-none opacity-60" : ""}`}
        >
          <div className="flex flex-col items-center gap-4">
            {file ? (
              <>
                <div className="relative">
                  <FileArchive className="h-16 w-16 text-primary" />
                  <div className="absolute -top-1 -right-1 h-6 w-6 rounded-full bg-primary flex items-center justify-center">
                    <Sparkles className="h-3 w-3 text-primary-foreground" />
                  </div>
                </div>
                <div className="max-w-full">
                  <p className="text-base font-medium text-foreground truncate px-4">{file.name}</p>
                  <p className="text-sm text-muted-foreground mt-1">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                {!isProcessing && (
                  <Button variant="outline" size="sm" onClick={handleReset}>
                    <X className="h-4 w-4 mr-2" />
                    Choose Different File
                  </Button>
                )}
              </>
            ) : (
              <>
                <div className="relative">
                  <Upload className="h-16 w-16 text-muted-foreground" />
                  <div className="absolute inset-0 bg-primary/20 blur-xl -z-10" />
                </div>
                <div>
                  <p className="text-base font-medium text-foreground">
                    Drop your ZIP file here, or click to browse
                  </p>
                  <p className="text-sm text-muted-foreground mt-2">
                    Maximum file size: {MAX_FILE_SIZE / 1024 / 1024}MB
                  </p>
                </div>
                <input 
                  type="file" 
                  accept=".zip" 
                  onChange={handleFileSelect} 
                  className="hidden" 
                  id="file-input"
                  disabled={isProcessing}
                />
                <label htmlFor="file-input">
                  <Button variant="secondary" size="lg" asChild>
                    <span>
                      <FileArchive className="h-4 w-4 mr-2" />
                      Select ZIP File
                    </span>
                  </Button>
                </label>
              </>
            )}
          </div>
        </div>

        {error && (
          <Alert variant="destructive" className="border-destructive/50">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {isProcessing && (
          <div className="space-y-4 p-4 rounded-lg bg-accent/50 border border-border">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground font-medium">
                {progress === 0 ? "Initializing..." : "Processing files..."}
              </span>
              <span className="text-foreground font-semibold tabular-nums">{progress}%</span>
            </div>
            <Progress value={progress} className="h-2" />
            {currentFile && (
              <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Current file:</p>
                <p className="text-xs font-mono text-foreground bg-background/50 px-2 py-1 rounded truncate">
                  {currentFile}
                </p>
              </div>
            )}
            {totalFiles > 0 && (
              <p className="text-xs text-muted-foreground text-center">
                Processing {processedFiles} of {totalFiles} file{totalFiles !== 1 ? 's' : ''}
              </p>
            )}
          </div>
        )}

        {file && !isProcessing && !result && (
          <Button onClick={handleProcess} className="w-full" size="lg">
            <Sparkles className="h-4 w-4 mr-2" />
            Process Archive
          </Button>
        )}
      </div>
    </Card>
  )
}