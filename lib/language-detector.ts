import languageConfig from "@/config/languages.json"
import type { LanguageDefinition } from "./types"

export class LanguageDetector {
  private languages: LanguageDefinition[]

  constructor() {
    this.languages = languageConfig.languages
  }

  detectLanguage(filePath: string): LanguageDefinition | null {
    const extension = this.getFileExtension(filePath)
    const fileName = this.getFileName(filePath)

    // First try exact filename matches (Makefile, Dockerfile, etc.)
    if (fileName) {
      const byName = this.languages.find((lang) => (lang.filenames || []).includes(fileName))
      if (byName) return byName
    }

    if (!extension) {
      return null
    }

    // Normalize extension to lower case for matching
    const normExt = extension.toLowerCase()
    return (
      this.languages.find((lang) => lang.extensions.map((e) => e.toLowerCase()).includes(normExt)) || null
    )
  }

  private getFileExtension(filePath: string): string | null {
    const match = filePath.match(/\.[^.]+$/)
    return match ? match[0] : null
  }

  private getFileName(filePath: string): string | null {
    const parts = filePath.split(/\\|\//)
    if (parts.length === 0) return null
    return parts[parts.length - 1]
  }

  getSupportedLanguages(): LanguageDefinition[] {
    return this.languages
  }

  getSupportedExtensions(): string[] {
    return this.languages.flatMap((lang) => lang.extensions)
  }
}
