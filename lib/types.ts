export interface LanguageDefinition {
  id: string
  name: string
  extensions: string[]
  filenames?: string[]
  singleLineComment?: string
  multiLineComment?: {
    start: string
    end: string
  }
  preservePatterns?: string[]
  astParser: string
}

export interface LanguageConfig {
  languages: LanguageDefinition[]
}

export interface JobStatus {
  id: string
  status: "pending" | "processing" | "completed" | "failed"
  progress: number
  totalFiles: number
  processedFiles: number
  currentFile?: string
  error?: string
  createdAt: Date
  completedAt?: Date
}

export interface ProcessedFile {
  path: string
  originalSize: number
  processedSize: number
  commentsRemoved: number
  language?: string
  skipped: boolean
  skipReason?: string
}

export interface JobResult {
  jobId: string
  files: ProcessedFile[]
  totalOriginalSize: number
  totalProcessedSize: number
  totalCommentsRemoved: number
  downloadUrl?: string
}

export interface CommentRemovalOptions {
  preserveLicenseHeaders: boolean
  preserveShebangs: boolean
  preserveSpecialComments: boolean
  dryRun: boolean
}
