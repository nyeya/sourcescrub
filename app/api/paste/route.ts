import { NextResponse } from 'next/server'
import { CommentRemover } from '@/lib/comment-remover'
import { LanguageDetector } from '@/lib/language-detector'

export async function POST(req: Request) {
  try {
    const body = await req.json()
    const code: string = body.code || ''
    const languageId: string | null = body.languageId || null
    const options = body.options || {}

    if (typeof code !== 'string') return NextResponse.json({ error: 'Invalid payload' }, { status: 400 })

    const detector = new LanguageDetector()
    let lang = null
    if (languageId) {
      lang = detector.getSupportedLanguages().find((l) => l.id === languageId) || null
    }

    // Fallback to generic JS-like comment syntax when language is unknown
    // This handles most C-style languages (JS, TS, Java, C++, etc.)
    const defaultLang = {
      id: 'plain',
      name: 'Plain Text',
      extensions: [],
      singleLineComment: '//',
      multiLineComment: { start: '/*', end: '*/' },
      preservePatterns: [],
      astParser: 'none',
    }

    const languageToUse = lang || defaultLang

    const remover = new CommentRemover(languageToUse as any)
    const result = remover.removeComments(code, {
      preserveShebangs: options.preserveShebangs !== false,
      preserveSpecialComments: true,
      preserveTodos: options.preserveTodos === true,
      preserveFixmes: options.preserveFixmes === true,
      removeBlankLinesBefore: options.removeBlankLinesBefore || 0,
      removeBlankLinesAfter: options.removeBlankLinesAfter || 0,
    })

    return NextResponse.json(result)
  } catch (err: any) {
    return NextResponse.json({ error: String(err?.message || err) }, { status: 500 })
  }
}
