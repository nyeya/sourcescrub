import Link from "next/link"
import { EnhancedFileProcessor } from "@/components/enhanced-file-processor"

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 backdrop-blur-sm sticky top-0 z-50 bg-background/80">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-primary/60 font-mono text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20">
                SS
              </div>
              <div>
                <h1 className="text-xl font-semibold text-foreground">SourceScrub</h1>
                <p className="text-xs text-muted-foreground">Code Comment Remover</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/paste" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                Paste
              </Link>
              <a
                href="https://github.com/nyeya/sourcescrub"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Documentation
              </a>
              <a
                href="https://github.com/nyeya"
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                GitHub
              </a>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-16">
        <div className="max-w-7xl mx-auto space-y-16">
          <div className="text-center space-y-6 animate-in">
            <div className="inline-block">
              <span className="text-sm font-medium text-primary bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
                Language-Aware Processing
              </span>
            </div>
            <h2 className="text-5xl md:text-6xl font-bold text-foreground text-balance leading-tight">
              Strip Comments from
              <br />
              <span className="bg-gradient-to-r from-primary via-primary/80 to-primary/60 bg-clip-text text-transparent">
                Code Archives
              </span>
            </h2>
            <p className="text-lg md:text-xl text-muted-foreground text-pretty max-w-3xl mx-auto leading-relaxed">
              Professional comment removal tool that intelligently preserves shebangs, license headers, and file
              permissions. Upload a ZIP archive and get back clean, production-ready code.
            </p>
          </div>

          <EnhancedFileProcessor />

          <div className="grid md:grid-cols-3 gap-6 pt-8">
            <div className="p-6 rounded-lg border border-border bg-card/50 hover:bg-card transition-colors">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">15+ Languages</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Support for JavaScript, TypeScript, Python, Java, C/C++, Go, Rust, and more with AST-based parsing.
              </p>
            </div>
            <div className="p-6 rounded-lg border border-border bg-card/50 hover:bg-card transition-colors">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">Smart Preservation</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Automatically preserves shebangs, license headers, and important metadata while removing comments.
              </p>
            </div>
            <div className="p-6 rounded-lg border border-border bg-card/50 hover:bg-card transition-colors">
              <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <svg className="h-5 w-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">Real-time Processing</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Stream processing with live progress updates and file-by-file status tracking.
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-border/50 mt-24">
        <div className="container mx-auto px-4 py-12">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              Built by Nyeya • Source Scrub • Language-aware processing
            </p>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <a href="#" className="hover:text-foreground transition-colors">
                Privacy
              </a>
              <a href="#" className="hover:text-foreground transition-colors">
                Terms
              </a>
              <a href="#" className="hover:text-foreground transition-colors">
                Support
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
