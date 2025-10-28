// Security limits
export const MAX_FILE_SIZE = 100 * 1024 * 1024 // 100MB
export const MAX_ARCHIVE_SIZE = 500 * 1024 * 1024 // 500MB
export const MAX_FILES_IN_ARCHIVE = 10000
export const MAX_COMPRESSION_RATIO = 100

// Job configuration
export const JOB_TIMEOUT = 5 * 60 * 1000 // 5 minutes
export const CLEANUP_INTERVAL = 60 * 60 * 1000 // 1 hour
export const JOB_RETENTION = 24 * 60 * 60 * 1000 // 24 hours

// File patterns to skip
export const SKIP_PATTERNS = [/node_modules/, /\.git/, /\.next/,/\.build/,/\.vscode/,/\.cursor/,/docs/,/logs/, /dist/, /build/, /\.DS_Store/, /thumbs\.db/i]

// Binary file extensions to skip
export const BINARY_EXTENSIONS = [
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".bmp",
  ".ico",
  ".svg",
  ".pdf",
  ".zip",
  ".tar",
  ".gz",
  ".rar",
  ".7z",
  ".exe",
  ".dll",
  ".so",
  ".dylib",
  ".mp3",
  ".mp4",
  ".avi",
  ".mov",
  ".wav",
  ".ttf",
  ".woff",
  ".woff2",
  ".eot",
  ".otf",
  ".psd",
  ".ai",
  ".eps",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".ppt",
  ".pptx",
  ".heic",
  ".webp",
  ".mkv",
  ".flac",
  ".aac",
  ".iso",
  ".db",
  ".sqlite",
]
