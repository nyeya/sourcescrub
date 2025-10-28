  "use client"

  import { useEffect, useRef } from "react"
  import type React from "react"
  import { useState, useCallback } from "react"
  import { Upload, FileArchive, Sparkles, File as FileIcon, Folder, Files, X } from "lucide-react"
  import { Button } from "@/components/ui/button"
  import { Card } from "@/components/ui/card"
  import { Alert, AlertDescription } from "@/components/ui/alert"
  import { Progress } from "@/components/ui/progress"
  import { EnhancedProcessingResults } from "./enhanced-processing-results"
  import { useJobStream } from "@/hooks/use-job-stream"
  import type { JobResult } from "@/lib/types"
  import JSZip from "jszip"
  import { saveUpload, loadUpload, clearUpload, saveResult, loadResult, clearResult, PersistedUpload } from "@/lib/file-persistence"

  const MAX_FILE_SIZE = 100 * 1024 * 1024

  interface FileUploadEnhancedProps {
    settings: any
  }

  type UploadType = "zip" | "single" | "multiple" | "folder"

  interface UploadData {
    type: UploadType
    files: File[]
    displayName: string
    totalSize: number
  }

  export function FileUploadEnhanced({ settings }: FileUploadEnhancedProps) {
    const [uploadData, setUploadData] = useState<UploadData | null>(null)
    const [isDragging, setIsDragging] = useState(false)
    const [jobId, setJobId] = useState<string | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [result, setResult] = useState<JobResult | null>(null)
    const [isCreatingZip, setIsCreatingZip] = useState(false)
    const [zipProgress, setZipProgress] = useState(0)
    const dragCounterRef = useRef(0)

    const { status: jobStatus, error: streamError } = useJobStream(jobId)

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

    const handleDrop = useCallback(async (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(false)
      dragCounterRef.current = 0

      const items = Array.from(e.dataTransfer.items)
      const files: File[] = []

      try {
        let hasDirectory = false
        for (const item of items) {
          if (item.kind === "file") {
            const entry = item.webkitGetAsEntry()
            if (entry?.isDirectory) {
              hasDirectory = true
              await traverseDirectory(entry as FileSystemDirectoryEntry, files)
            } else {
              const file = item.getAsFile()
              if (file) files.push(file)
            }
          }
        }

        if (files.length > 0) {
          validateAndSetFiles(files, hasDirectory ? "folder" : files.length === 1 ? "single" : "multiple")
        } else {
          setError("No valid files found in the dropped content")
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to process dropped files")
      }
    }, [])

    const traverseDirectory = async (entry: FileSystemDirectoryEntry, files: File[], path = ""): Promise<void> => {
      const reader = entry.createReader()
      
      const readEntries = (): Promise<FileSystemEntry[]> => {
        return new Promise((resolve, reject) => {
          reader.readEntries(
            (entries) => resolve(entries),
            (error) => reject(error)
          )
        })
      }

      try {
        let entries: FileSystemEntry[] = []
        let batch: FileSystemEntry[]
        
        // Read all entries (may require multiple calls)
        do {
          batch = await readEntries()
          entries = entries.concat(batch)
        } while (batch.length > 0)

        for (const entry of entries) {
          const fullPath = path ? `${path}/${entry.name}` : entry.name
          
          if (entry.isFile) {
            const file = await new Promise<File>((resolve, reject) => {
              (entry as FileSystemFileEntry).file(
                (file) => resolve(file),
                (error) => reject(error)
              )
            })
            // Add path information to file
            Object.defineProperty(file, 'webkitRelativePath', {
              value: fullPath,
              writable: false
            })
            files.push(file)
          } else if (entry.isDirectory) {
            await traverseDirectory(entry as FileSystemDirectoryEntry, files, fullPath)
          }
        }
      } catch (err) {
        console.error("Error reading directory:", err)
        throw new Error("Failed to read directory contents")
      }
    }

    const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = Array.from(e.target.files || [])
      if (selectedFiles.length > 0) {
        const type =
          selectedFiles.length === 1 && selectedFiles[0].name.endsWith(".zip")
            ? "zip"
            : selectedFiles.length === 1
              ? "single"
              : "multiple"
        validateAndSetFiles(selectedFiles, type)
      }
      // Reset input to allow selecting the same file again
      e.target.value = ""
    }, [])

    const handleFolderSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = Array.from(e.target.files || [])
      if (selectedFiles.length > 0) {
        validateAndSetFiles(selectedFiles, "folder")
      }
      // Reset input to allow selecting the same folder again
      e.target.value = ""
    }, [])

    const validateAndSetFiles = (files: File[], type: UploadType) => {
      setError(null)
      setResult(null)
      setJobId(null)

      if (files.length === 0) {
        setError("No files selected")
        return
      }

      const totalSize = files.reduce((sum, file) => sum + file.size, 0)
      const maxSize = (settings.maxFileSize || 100) * 1024 * 1024

      if (totalSize > maxSize) {
        setError(`Total file size (${(totalSize / 1024 / 1024).toFixed(2)}MB) exceeds ${settings.maxFileSize || 100}MB limit`)
        return
      }

      if (totalSize === 0) {
        setError("Selected files are empty")
        return
      }

      const displayName =
        type === "zip"
          ? files[0].name
          : type === "single"
            ? files[0].name
            : type === "folder"
              ? `${files.length} file${files.length !== 1 ? 's' : ''} from folder`
              : `${files.length} file${files.length !== 1 ? 's' : ''}`

      setUploadData({
        type,
        files,
        displayName,
        totalSize,
      })
    }

    const createZipFromFiles = async (files: File[]): Promise<Blob> => {
      const zip = new JSZip()
      let processedFiles = 0

      for (const file of files) {
        // Preserve folder structure using webkitRelativePath if available
        const path = (file as any).webkitRelativePath || file.name
        zip.file(path, file)
        processedFiles++
        setZipProgress(Math.round((processedFiles / files.length) * 50)) // 0-50%
      }

      const blob = await zip.generateAsync(
        { 
          type: "blob",
          compression: "DEFLATE",
          compressionOptions: { level: 6 }
        },
        (metadata) => {
          // 50-100% for compression
          setZipProgress(50 + Math.round(metadata.percent / 2))
        }
      )

      setZipProgress(100)
      return blob
    }

    const handleProcess = async () => {
      console.log("In hre")
      if (!uploadData) return
      // clear any previously persisted result so UI reflects the running job
      try { await clearResult() } catch {}
      setError(null)
      setZipProgress(0)
      setIsCreatingZip(uploadData.type !== "zip")

      try {
        let fileToUpload: File

        if (uploadData.type === "zip") {
          fileToUpload = uploadData.files[0]
        } else {
          // Create ZIP from files
          const zipBlob = await createZipFromFiles(uploadData.files)
          const zipName = uploadData.type === "folder" 
            ? "folder-archive.zip"
            : uploadData.type === "single"
              ? `${uploadData.files[0].name}.zip`
              : "files-archive.zip"
          fileToUpload = new File([zipBlob], zipName, { type: "application/zip" })
        }

        setIsCreatingZip(false)
        setZipProgress(0)

        const formData = new FormData()
        formData.append("file", fileToUpload)
        formData.append("settings", JSON.stringify(settings))

        const response = await fetch("/api/jobs", {
          method: "POST",
          body: formData,
        })

        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}))
          throw new Error(errorData.error || `Server error: ${response.status}`)
        }

        const { jobId: newJobId } = await response.json()
        setJobId(newJobId)
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred during processing")
        setIsCreatingZip(false)
        setZipProgress(0)
      }
    }

    const handleReset = () => {
      setUploadData(null)
      setResult(null)
      setError(null)
      setJobId(null)
      setIsCreatingZip(false)
      setZipProgress(0)
      // clear persisted state
      try {
        clearUpload()
      } catch {}
      try { clearResult() } catch {}
    }

    // Persist uploadData to IndexedDB whenever it changes
    useEffect(() => {
      if (!uploadData) return

      // Convert File objects to blobs with metadata for persistence
      const persist = async () => {
        try {
          const files = await Promise.all(
            uploadData.files.map(async (f) => {
              const blob = f.slice(0, f.size, f.type)
              return {
                name: f.name,
                type: f.type,
                size: f.size,
                webkitRelativePath: (f as any).webkitRelativePath || null,
                blob,
              }
            })
          )

          const p: PersistedUpload = {
            type: uploadData.type,
            displayName: uploadData.displayName,
            totalSize: uploadData.totalSize,
            files,
          }

          await saveUpload(p)
        } catch (err) {
          console.warn("Failed to persist uploadData:", err)
        }
      }

      persist()
    }, [uploadData])

    // Restore persisted upload on mount
    useEffect(() => {
      let mounted = true
      ;(async () => {
        try {
          const persisted = await loadUpload()
          if (!mounted || !persisted) return

          // Reconstruct File objects from blobs
          const files: File[] = persisted.files.map((f) => {
            const file = new File([f.blob], f.name, { type: f.type })
            try {
              Object.defineProperty(file, "webkitRelativePath", { value: f.webkitRelativePath || "", writable: false })
            } catch {}
            return file
          })

          setUploadData({
            type: persisted.type as UploadType,
            files,
            displayName: persisted.displayName,
            totalSize: persisted.totalSize,
          })
        } catch (err) {
          // ignore
        }
      })()
      return () => { mounted = false }
    }, [])

    useEffect(() => {
        // Only fetch result once per job run to avoid duplicate entries from reconnects
        const fetchedRef = (window as any).__sourcescrub_fetched_results ||= {}

        if (jobStatus?.status === "completed" && jobId && !fetchedRef[jobId]) {
          fetchedRef[jobId] = true
          fetch(`/api/jobs/${jobId}/result`)
            .then((res) => {
              if (!res.ok) throw new Error("Failed to fetch result")
              return res.json()
            })
            .then((data) => {
              setResult(data)
              // persist the latest result so it can be restored when returning to the tab
              try { saveResult(data) } catch {}
              // Save to history (in-memory fallback) and prevent duplicate entries
              try {
                const historyItem = {
                  id: jobId,
                  filename: uploadData?.displayName || "unknown",
                  timestamp: Date.now(),
                  filesProcessed: data.files.length,
                  commentsRemoved: data.totalCommentsRemoved,
                  sizeSaved: data.totalOriginalSize - data.totalProcessedSize,
                }
                const history = JSON.parse(localStorage.getItem("sourcescrub-history") || "[]")
                // Avoid duplicate entries for the same job id
                if (!history.some((h: any) => h.id === jobId)) {
                  history.unshift(historyItem)
                  localStorage.setItem("sourcescrub-history", JSON.stringify(history.slice(0, 20)))
                }
              } catch (storageErr) {
                console.warn("Could not save to history:", storageErr)
              }
            })
            .catch((err) => {
              // Reset fetched flag on error so retry is possible
              try {
                fetchedRef[jobId] = false
              } catch {}
              setError(err.message)
            })
        } else if (jobStatus?.status === "failed") {
          setError(jobStatus.error || "Processing failed")
        }
    }, [jobStatus, jobId, uploadData])

    // On mount, attempt to restore a previously saved result (if any)
    useEffect(() => {
      let mounted = true
      ;(async () => {
        try {
          const prev = await loadResult()
          if (!mounted || !prev) return
          setResult(prev)
        } catch (err) {
          // ignore
        }
      })()
      return () => { mounted = false }
    }, [])

    if (result) {
      return <EnhancedProcessingResults result={result} onReset={handleReset} />
    }
    const isProcessing = Boolean(jobStatus?.status === "pending" || jobStatus?.status === "processing")
    // const isProcessing = jobStatus && (jobStatus.status === "pending" || jobStatus.status === "processing")

    const getUploadIcon = () => {
      if (!uploadData) return <Upload className="h-16 w-16 text-muted-foreground" />
      switch (uploadData.type) {
        case "zip":
          return <FileArchive className="h-16 w-16 text-primary" />
        case "single":
          return <FileIcon className="h-16 w-16 text-primary" />
        case "folder":
          return <Folder className="h-16 w-16 text-primary" />
        case "multiple":
          return <Files className="h-16 w-16 text-primary" />
      }
    }

    return (
      <div className="max-w-3xl mx-auto">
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
              } ${isProcessing || isCreatingZip ? "pointer-events-none opacity-60" : ""}`}
            >
              <div className="flex flex-col items-center gap-4">
                {uploadData ? (
                  <>
                    <div className="relative">
                      {getUploadIcon()}
                      <div className="absolute -top-1 -right-1 h-6 w-6 rounded-full bg-primary flex items-center justify-center">
                        <Sparkles className="h-3 w-3 text-primary-foreground" />
                      </div>
                    </div>
                    <div className="max-w-full">
                      <p className="text-base font-medium text-foreground truncate px-4">{uploadData.displayName}</p>
                      <p className="text-sm text-muted-foreground mt-1">
                        {(uploadData.totalSize / 1024 / 1024).toFixed(2)} MB
                        {uploadData.files.length > 1 && ` • ${uploadData.files.length} file${uploadData.files.length !== 1 ? 's' : ''}`}
                      </p>
                    </div>
                    {!isProcessing && !isCreatingZip && (
                      <Button variant="outline" size="sm" onClick={handleReset}>
                        <X className="h-4 w-4 mr-2" />
                        Choose Different Files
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
                      <p className="text-base font-medium text-foreground">Drop files, folders, or ZIP archives here</p>
                      <p className="text-sm text-muted-foreground mt-2">
                        or click to browse • Maximum: {settings.maxFileSize || 100}MB
                      </p>
                    </div>
                    <div className="flex gap-3 mt-2">
                      <input
                        type="file"
                        accept=".zip,.js,.ts,.jsx,.tsx,.py,.java,.cpp,.c,.h,.cs,.rb,.go,.rs,.php,.swift,.kt"
                        onChange={handleFileSelect}
                        className="hidden"
                        id="file-input"
                        multiple
                      />
                      <label htmlFor="file-input">
                        <Button variant="secondary" size="lg" asChild>
                          <span>
                            <Files className="h-4 w-4 mr-2" />
                            Select Files
                          </span>
                        </Button>
                      </label>
                      <input
                        type="file"
                        onChange={handleFolderSelect}
                        className="hidden"
                        id="folder-input"
                        {...({ webkitdirectory: "", directory: "" } as any)}
                        multiple
                      />
                      <label htmlFor="folder-input">
                        <Button variant="secondary" size="lg" asChild>
                          <span>
                            <Folder className="h-4 w-4 mr-2" />
                            Select Folder
                          </span>
                        </Button>
                      </label>
                    </div>
                  </>
                )}
              </div>
            </div>

            {(error || streamError) && (
              <Alert variant="destructive" className="border-destructive/50">
                {/* <AlertCircle className="h-4 w-4" /> */}
                <AlertDescription>{error || streamError}</AlertDescription>
              </Alert>
            )}

            {isCreatingZip && (
              <div className="space-y-4 p-4 rounded-lg bg-accent/50 border border-border">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground font-medium">Creating archive...</span>
                  <span className="text-foreground font-semibold tabular-nums">{zipProgress}%</span>
                </div>
                <Progress value={zipProgress} className="h-2" />
              </div>
            )}

            {isProcessing && jobStatus && (
              <div className="space-y-4 p-4 rounded-lg bg-accent/50 border border-border">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground font-medium">
                    {jobStatus.status === "pending" ? "Initializing..." : "Processing files..."}
                  </span>
                  <span className="text-foreground font-semibold tabular-nums">{jobStatus.progress}%</span>
                </div>
                <Progress value={jobStatus.progress} className="h-2" />
                {jobStatus.currentFile && (
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground">Current file:</p>
                    <p className="text-xs font-mono text-foreground bg-background/50 px-2 py-1 rounded truncate">
                      {jobStatus.currentFile}
                    </p>
                  </div>
                )}
                {jobStatus.processedFiles !== undefined && jobStatus.totalFiles !== undefined && (
                  <p className="text-xs text-muted-foreground text-center">
                    Processing {jobStatus.processedFiles} of {jobStatus.totalFiles} file{jobStatus.totalFiles !== 1 ? 's' : ''}
                  </p>
                )}
              </div>
            )}

            {uploadData && !isProcessing && !result && !isCreatingZip && (
              <Button onClick={handleProcess} className="w-full" size="lg" type="button">
                <Sparkles className="h-4 w-4 mr-2" />
                Process {uploadData.type === "folder" ? "Folder" : uploadData.type === "multiple" ? "Files" : "File"}
              </Button>
            )}
          </div>
        </Card>

      </div>
    )
  }