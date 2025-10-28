import JSZip from "jszip"
import type { ProcessedFile } from "./types"
import { LanguageDetector } from "./language-detector"
import { CommentRemover } from "./comment-remover"
import { SKIP_PATTERNS, BINARY_EXTENSIONS, MAX_FILES_IN_ARCHIVE } from "./constants"

export class ZipHandler {
  private languageDetector: LanguageDetector

  constructor() {
    this.languageDetector = new LanguageDetector()
  }

  async processZip(
    fileBuffer: ArrayBuffer,
    onProgress?: (progress: number, currentFile: string, processedCount: number, totalCount: number) => void,
    settings?: any,
  ): Promise<{ outputZip: JSZip; files: ProcessedFile[] }> {
    const zip = new JSZip()
    const inputZip = await zip.loadAsync(fileBuffer)

    // Security check: file count
    const fileCount = Object.keys(inputZip.files).length
    if (fileCount > MAX_FILES_IN_ARCHIVE) {
      throw new Error(`Archive contains too many files (${fileCount} > ${MAX_FILES_IN_ARCHIVE})`)
    }

    const outputZip = new JSZip()
    const processedFiles: ProcessedFile[] = []
    const files = Object.values(inputZip.files)
    let processedCount = 0

    for (const file of files) {
      if (file.dir) {
        outputZip.folder(file.name)
        continue
      }

      processedCount++
      const progress = Math.round((processedCount / files.length) * 100)
      onProgress?.(progress, file.name, processedCount, files.length)

      // Check if file should be skipped
      if (this.shouldSkipFile(file.name)) {
        const content = await file.async("arraybuffer")
        outputZip.file(file.name, content)
        processedFiles.push({
          path: file.name,
          originalSize: content.byteLength,
          processedSize: content.byteLength,
          commentsRemoved: 0,
          skipped: true,
          skipReason: "Pattern match or binary file",
        })
        continue
      }

      // Detect language
      const language = this.languageDetector.detectLanguage(file.name)

      if (!language) {
        // Unknown language, copy as-is
        const content = await file.async("arraybuffer")
        outputZip.file(file.name, content)
        processedFiles.push({
          path: file.name,
          originalSize: content.byteLength,
          processedSize: content.byteLength,
          commentsRemoved: 0,
          skipped: true,
          skipReason: "Unknown language",
        })
        continue
      }

      // Process file
      try {
        const content = await file.async("string")
        const originalSize = content.length

        const remover = new CommentRemover(language)
        const { content: processedContent, commentsRemoved } = remover.removeComments(content, {
          preserveLicenseHeaders: settings?.preserveLicenseHeaders,
          preserveShebangs: settings?.preserveShebangs,
          preserveSpecialComments: settings?.preserveSpecialComments,
          preserveTodos: settings?.preserveTodos,
          preserveFixmes: settings?.preserveFixmes,
          customPatterns: settings?.customPatterns,
          removeBlankLinesBefore: settings?.removeBlankLinesBefore,
          removeBlankLinesAfter: settings?.removeBlankLinesAfter,
        })

        outputZip.file(file.name, processedContent)

        processedFiles.push({
          path: file.name,
          originalSize,
          processedSize: processedContent.length,
          commentsRemoved,
          language: language.name,
          skipped: false,
        })
      } catch (error) {
        console.error(`[SS] Error processing ${file.name}:`, error)
        // On error, copy original file
        const content = await file.async("arraybuffer")
        outputZip.file(file.name, content)
        processedFiles.push({
          path: file.name,
          originalSize: content.byteLength,
          processedSize: content.byteLength,
          commentsRemoved: 0,
          skipped: true,
          skipReason: "Processing error",
        })
      }
    }

    return { outputZip, files: processedFiles }
  }

  private shouldSkipFile(filePath: string): boolean {
    // Check skip patterns
    for (const pattern of SKIP_PATTERNS) {
      if (pattern.test(filePath)) {
        return true
      }
    }

    // Check binary extensions
    const extension = filePath.match(/\.[^.]+$/)?.[0]
    if (extension && BINARY_EXTENSIONS.includes(extension)) {
      return true
    }

    return false
  }

  async generateZipBuffer(zip: JSZip): Promise<Buffer> {
    const arrayBuffer = await zip.generateAsync({
      type: "arraybuffer",
      compression: "DEFLATE",
      compressionOptions: { level: 6 },
    })

    return Buffer.from(arrayBuffer)
  }
}
