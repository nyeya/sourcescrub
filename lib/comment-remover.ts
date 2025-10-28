import type { LanguageDefinition } from "./types"

export class CommentRemover {
  private language: LanguageDefinition

  constructor(language: LanguageDefinition) {
    this.language = language
  }

  removeComments(content: string, options?: { preserveLicenseHeaders?: boolean; preserveShebangs?: boolean; preserveSpecialComments?: boolean; preserveTodos?: boolean; preserveFixmes?: boolean; customPatterns?: string[]; removeBlankLinesBefore?: number; removeBlankLinesAfter?: number; }): { content: string; commentsRemoved: number } {
    // Use a keep-mask to mark characters that should remain. This preserves exact positions
    // and makes it possible to drop only lines that became empty due to comment removal.
    const len = content.length
    const keep: boolean[] = new Array(len).fill(true)
    let commentsRemoved = 0

    // Precompute line starts to map indices to line numbers
    const lineStarts: number[] = [0]
    for (let idx = 0; idx < len; idx++) {
      const ch = content[idx]
      if (ch === "\n") lineStarts.push(idx + 1)
    }
    const totalLines = lineStarts.length
    const removedInLine: boolean[] = new Array(totalLines).fill(false)

    const getLineNumber = (index: number) => {
      // binary search last lineStart <= index
      let lo = 0
      let hi = lineStarts.length - 1
      while (lo <= hi) {
        const mid = (lo + hi) >> 1
        if (lineStarts[mid] <= index) {
          if (mid === lineStarts.length - 1 || lineStarts[mid + 1] > index) return mid
          lo = mid + 1
        } else {
          hi = mid - 1
        }
      }
      return 0
    }

    let i = 0
    let inSingleQuote = false
    let inDoubleQuote = false
    let inTemplate = false
    let inTripleSingle = false
    let inTripleDouble = false
    let escape = false

    const singlePrefix = this.language.singleLineComment
    const multiPrefix = this.language.multiLineComment?.start
    const multiSuffix = this.language.multiLineComment?.end
    // Merge custom patterns passed via options into language preservePatterns for runtime checks
    const runtimePreservePatterns = [...(this.language.preservePatterns || [])]
    if (options?.customPatterns && options.customPatterns.length) {
      runtimePreservePatterns.push(...options.customPatterns)
    }

  while (i < len) {
      const ch = content[i]

      // Handle escaping inside strings
      if ((inSingleQuote || inDoubleQuote || inTemplate || inTripleSingle || inTripleDouble) && ch === "\\" && !escape) {
        escape = true
        i++
        continue
      }
      if (escape) {
        escape = false
        i++
        continue
      }

      // If inside triple-quoted Python strings
      if (!inSingleQuote && !inDoubleQuote && !inTemplate) {
        // detect triple quotes for Python-like languages
        if (!inTripleSingle && content.startsWith("'''", i)) {
          inTripleSingle = true
          i += 3
          continue
        }
        if (inTripleSingle && content.startsWith("'''", i)) {
          inTripleSingle = false
          i += 3
          continue
        }
        if (!inTripleDouble && content.startsWith('"""', i)) {
          inTripleDouble = true
          i += 3
          continue
        }
        if (inTripleDouble && content.startsWith('"""', i)) {
          inTripleDouble = false
          i += 3
          continue
        }
      }

      // When inside any string (including triple-quoted), skip comment detection
      if (inSingleQuote || inDoubleQuote || inTemplate || inTripleSingle || inTripleDouble) {
        // detect end of single/double/template strings
        if (inSingleQuote && ch === "'") {
          inSingleQuote = false
          i++
          continue
        }
        if (inDoubleQuote && ch === '"') {
          inDoubleQuote = false
          i++
          continue
        }
        if (inTemplate && ch === "`") {
          inTemplate = false
          i++
          continue
        }
        i++
        continue
      }

      // Start of string/template
      if (!inSingleQuote && !inDoubleQuote && !inTemplate && !inTripleSingle && !inTripleDouble) {
        if (ch === "'") {
          inSingleQuote = true
          i++
          continue
        }
        if (ch === '"') {
          inDoubleQuote = true
          i++
          continue
        }
        if (ch === "`") {
          inTemplate = true
          i++
          continue
        }
      }

      // Single-line comment
  if (singlePrefix && content.startsWith(singlePrefix, i)) {
        const start = i
        let j = i
        while (j < len && content[j] !== "\n") j++
  const commentText = content.slice(start, j)
  if (!this.shouldPreserveComment(commentText, start, { runtimePreservePatterns, options })) {
          // mark keep false for comment span
          for (let k = start; k < j; k++) keep[k] = false
          // mark affected lines
          const startLine = getLineNumber(start)
          const endLine = getLineNumber(Math.max(0, j - 1))
          for (let L = startLine; L <= endLine; L++) removedInLine[L] = true
          // remove leading whitespace on the same line
          let p = start - 1
          while (p >= 0 && content[p] !== "\n" && (content[p] === " " || content[p] === "\t")) {
            keep[p] = false
            p--
          }
          commentsRemoved++
        }
        i = j
        continue
      }

      // JSX/TSX: handle `{/* comment */}` or `{ /* comment */ }` patterns by removing the entire
      // brace expression when it contains only a comment (and optional whitespace).
      if (content[i] === "{") {
        let braceStart = i
        let j = i + 1
        // skip whitespace/newlines
        while (j < len && (content[j] === " " || content[j] === "\t" || content[j] === "\r" || content[j] === "\n")) j++
        // check for multi-line comment start
        if (multiPrefix && content.startsWith(multiPrefix, j)) {
          const commentStart = j
          let k = j + multiPrefix.length
          while (k < len && !(multiSuffix && content.startsWith(multiSuffix, k))) k++
          if (k < len && multiSuffix) k += multiSuffix.length
          // skip trailing whitespace/newlines
          let after = k
          while (after < len && (content[after] === " " || content[after] === "\t" || content[after] === "\r" || content[after] === "\n")) after++
          if (after < len && content[after] === "}") {
            const commentText = content.slice(commentStart, k)
            if (!this.shouldPreserveComment(commentText, commentStart, { runtimePreservePatterns, options })) {
              // remove from braceStart to after (inclusive)
              for (let m = braceStart; m <= after; m++) keep[m] = false
              const startLine = getLineNumber(braceStart)
              const endLine = getLineNumber(Math.max(0, after - 1))
              for (let L = startLine; L <= endLine; L++) removedInLine[L] = true
              commentsRemoved++
              i = after + 1
              continue
            }
          }
        }
      }

      // Multi-line comment
  if (multiPrefix && content.startsWith(multiPrefix, i)) {
        const start = i
        let j = i + multiPrefix.length
        while (j < len && !(multiSuffix && content.startsWith(multiSuffix, j))) j++
        if (j < len && multiSuffix) j += multiSuffix.length
  const commentText = content.slice(start, j)
  if (!this.shouldPreserveComment(commentText, start, { runtimePreservePatterns, options })) {
          for (let k = start; k < j; k++) keep[k] = false
          const startLine = getLineNumber(start)
          const endLine = getLineNumber(Math.max(0, j - 1))
          for (let L = startLine; L <= endLine; L++) removedInLine[L] = true
          // remove leading whitespace on first line if the comment consumed the line start
          let p = start - 1
          while (p >= 0 && content[p] !== "\n" && (content[p] === " " || content[p] === "\t")) {
            keep[p] = false
            p--
          }
          commentsRemoved++
        }
        i = j
        continue
      }

      // Default advance
      i++
    }

    // Build per-line metadata first
    const lineCount = totalLines
    const hasKeptNonWhitespace: boolean[] = new Array(lineCount).fill(false)
    const hasAnyKeptChar: boolean[] = new Array(lineCount).fill(false)
    const isBlankLine: boolean[] = new Array(lineCount).fill(false)
    const emitLine: boolean[] = new Array(lineCount).fill(false)

    let p = 0
    for (let lineIdx = 0; lineIdx < lineCount; lineIdx++) {
      const lineStart = lineStarts[lineIdx]
      let lineEnd = lineStart
      while (lineEnd < len && content[lineEnd] !== "\n") lineEnd++

      let anyKept = false
      let anyNonWhitespaceKept = false
      for (let k = lineStart; k < lineEnd; k++) {
        if (keep[k]) {
          anyKept = true
          const ch = content[k]
          if (ch !== " " && ch !== "\t" && ch !== "\r") {
            anyNonWhitespaceKept = true
            break
          }
        }
      }

      hasAnyKeptChar[lineIdx] = anyKept
      hasKeptNonWhitespace[lineIdx] = anyNonWhitespaceKept
      isBlankLine[lineIdx] = !anyNonWhitespaceKept

      const wasTouched = removedInLine[lineIdx]
      emitLine[lineIdx] = anyNonWhitespaceKept || (!wasTouched && anyKept)
    }

    // Apply removeBlankLinesBefore/After options: for each line that was removed due to comment
    // removal, drop up to N surrounding blank lines.
    const removeBefore = options?.removeBlankLinesBefore ?? 0
    const removeAfter = options?.removeBlankLinesAfter ?? 0

    if ((removeBefore > 0 || removeAfter > 0)) {
      for (let L = 0; L < lineCount; L++) {
        if (removedInLine[L] && !emitLine[L]) {
          // remove before
          let count = removeBefore
          let pLine = L - 1
          while (pLine >= 0 && count > 0) {
            if (emitLine[pLine] && isBlankLine[pLine]) {
              emitLine[pLine] = false
              count--
            } else if (!isBlankLine[pLine]) {
              break
            } else {
              pLine--
            }
            pLine--
          }

          // remove after
          let count2 = removeAfter
          let qLine = L + 1
          while (qLine < lineCount && count2 > 0) {
            if (emitLine[qLine] && isBlankLine[qLine]) {
              emitLine[qLine] = false
              count2--
            } else if (!isBlankLine[qLine]) {
              break
            } else {
              qLine++
            }
            qLine++
          }
        }
      }
    }

    // Build output from emitLine and keep[]
    let out = ""
    for (let lineIdx = 0; lineIdx < lineCount; lineIdx++) {
      const lineStart = lineStarts[lineIdx]
      let lineEnd = lineStart
      while (lineEnd < len && content[lineEnd] !== "\n") lineEnd++
      const newlineChar = lineEnd < len && content[lineEnd] === "\n"

      if (emitLine[lineIdx]) {
        for (let k = lineStart; k < lineEnd; k++) if (keep[k]) out += content[k]
        if (newlineChar) out += "\n"
      }
    }

    return { content: out, commentsRemoved }
  }

  private shouldPreserveComment(
    comment: string,
    startIndex?: number,
    opts?: { runtimePreservePatterns?: string[]; options?: { preserveShebangs?: boolean; preserveSpecialComments?: boolean; preserveTodos?: boolean; preserveFixmes?: boolean } },
  ): boolean {
    const trimmed = comment.trim()
    // Preserve shebang if it's the first line and option enabled
    if (startIndex === 0 && trimmed.startsWith("#!") && opts?.options?.preserveShebangs !== false) return true

    // Preserve encoding declarations (always)
    if (/coding[:=]/i.test(comment) || /-\*-\s*coding\s*:/i.test(comment)) return true

    // Quick checks for TODO/FIXME if options request preservation
    if (opts?.options?.preserveTodos && /\bTODO\b/i.test(comment)) return true
    if (opts?.options?.preserveFixmes && /\bFIXME\b/i.test(comment)) return true

    // Match runtime preserve patterns
    const firstChunk = comment.slice(0, 200)
    for (const pattern of opts?.runtimePreservePatterns || []) {
      try {
        const regex = new RegExp(pattern)
        if (regex.test(firstChunk)) return true
        if (regex.test(comment)) return true
      } catch (e) {
        // ignore invalid regex patterns in config
      }
    }

    return false
  }
}
