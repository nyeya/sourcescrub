# SourceScrub

**[🚀 Live Demo](https://sourcescrub.vercel.app)**

A professional, language-aware code comment removal tool built with Next.js. SourceScrub intelligently strips comments from source code archives while preserving critical metadata like shebangs, license headers, and file permissions.

## Features

### Core Capabilities

- **Multi-Language Support**: Process 30+ programming languages including JavaScript, TypeScript, Python, Java, C/C++, Go, Rust, Ruby, PHP, and more
- **Smart Preservation**: Automatically preserves:
  - Shebangs (`#!/usr/bin/env`)
  - License headers and copyright notices
  - Encoding declarations
  - Special comments (JSDoc, docstrings, etc.)
  - Build directives (Go build tags, etc.)
- **ZIP Archive Processing**: Upload entire project archives and get back cleaned versions
- **Real-time Progress**: Stream processing with live file-by-file status updates
- **Advanced Options**: Configurable settings for fine-grained control
- **Processing History**: Track and review past processing jobs
- **Dark Mode**: Beautiful UI with light/dark theme support

### Technical Highlights

- **AST-Aware Parsing**: Language-specific comment detection that respects code structure
- **String-Safe**: Properly handles comments inside strings, template literals, and multi-line strings
- **JSX/TSX Support**: Special handling for JSX comment syntax (`{/* */}`)
- **Web Worker Processing**: Non-blocking file processing for smooth UX
- **Client-Side Only**: All processing happens in your browser - no server uploads required

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **UI Components**: Radix UI + shadcn/ui
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Archive Handling**: JSZip
- **Package Manager**: pnpm

## Getting Started

### Prerequisites

- Node.js 18+ 
- pnpm (recommended) or npm

### Installation

```bash
# Clone the repository
git clone https://github.com/nyeya/sourcescrub.git
cd sourcescrub

# Install dependencies
pnpm install

# Run development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to see the application.

### Build for Production

```bash
pnpm build
pnpm start
```

## Usage

### Basic Usage

1. Navigate to the application
2. Upload a ZIP archive containing your source code
3. Configure processing options (optional)
4. Click "Process Files"
5. Download the cleaned archive

### Advanced Settings

Access advanced options to customize comment removal:

- **Preserve License Headers**: Keep copyright and license information
- **Preserve Shebangs**: Maintain script execution directives
- **Preserve TODOs/FIXMEs**: Keep task markers in code
- **Custom Patterns**: Define regex patterns for comments to preserve
- **File Size Filters**: Process only files within size range
- **Blank Line Removal**: Remove blank lines before/after removed comments

### Paste Mode

For quick single-file processing:

1. Navigate to `/paste`
2. Paste your code
3. Select language (auto-detected)
4. View cleaned output instantly

## Supported Languages

| Language | Extensions | Comment Types |
|----------|-----------|---------------|
| JavaScript | `.js`, `.mjs`, `.cjs` | `//`, `/* */` |
| TypeScript | `.ts`, `.tsx`, `.mts`, `.cts` | `//`, `/* */` |
| Python | `.py`, `.pyw` | `#`, `"""` |
| Java | `.java` | `//`, `/* */` |
| C/C++ | `.c`, `.cpp`, `.h`, `.hpp` | `//`, `/* */` |
| Go | `.go` | `//`, `/* */` |
| Rust | `.rs` | `//`, `/* */` |
| Ruby | `.rb` | `#`, `=begin/=end` |
| PHP | `.php` | `//`, `/* */` |
| Kotlin | `.kt`, `.kts` | `//`, `/* */` |
| Swift | `.swift` | `//`, `/* */` |
| Dart | `.dart` | `//`, `/* */` |
| R | `.r`, `.R` | `#` |
| Haskell | `.hs`, `.lhs` | `--`, `{- -}` |
| SQL | `.sql` | `--`, `/* */` |
| CSS/SCSS | `.css`, `.scss`, `.sass`, `.less` | `/* */` |
| HTML | `.html`, `.htm` | `<!-- -->` |
| YAML | `.yaml`, `.yml` | `#` |
| Dockerfile | `Dockerfile` | `#` |
| Makefile | `Makefile` | `#` |

...and more! See `config/languages.json` for the complete list.

## Project Structure

```
sourcescrub/
├── app/                      # Next.js app router pages
│   ├── api/                  # API routes (if any)
│   ├── paste/                # Paste mode page
│   ├── layout.tsx            # Root layout
│   └── page.tsx              # Home page
├── components/               # React components
│   ├── ui/                   # shadcn/ui components
│   ├── enhanced-file-processor.tsx
│   ├── file-upload-enhanced.tsx
│   ├── processing-results.tsx
│   └── ...
├── lib/                      # Core logic
│   ├── comment-remover.ts    # Comment removal engine
│   ├── language-detector.ts  # Language detection
│   ├── job-manager.ts        # Processing job management
│   ├── zip-handler.ts        # ZIP file handling
│   └── types.ts              # TypeScript definitions
├── config/                   # Configuration files
│   └── languages.json        # Language definitions
├── hooks/                    # Custom React hooks
├── styles/                   # Global styles
└── public/                   # Static assets
```

## Key Components

### CommentRemover (`lib/comment-remover.ts`)

The core engine that handles comment removal with:
- State machine for tracking strings, quotes, and comments
- Line-by-line processing with keep-mask algorithm
- Preservation logic for special comments
- Blank line cleanup

### Language Detector (`lib/language-detector.ts`)

Automatically detects file language based on:
- File extension
- Filename patterns
- Content analysis

### Job Manager (`lib/job-manager.ts`)

Manages processing jobs with:
- Progress tracking
- Status updates
- Error handling
- Result aggregation

## Configuration

### Language Configuration

Languages are defined in `config/languages.json`:

```json
{
  "id": "javascript",
  "name": "JavaScript",
  "extensions": [".js", ".mjs", ".cjs"],
  "singleLineComment": "//",
  "multiLineComment": { "start": "/*", "end": "*/" },
  "preservePatterns": ["^#!/", "^/\\*!", "@license", "@preserve"],
  "astParser": "babel"
}
```

### Adding New Languages

1. Add language definition to `config/languages.json`
2. Define comment syntax and preservation patterns
3. Specify file extensions or filenames
4. Optionally specify AST parser (for future enhancements)

## Performance

- **Client-Side Processing**: No server uploads, instant processing
- **Web Workers**: Non-blocking UI during processing
- **Streaming**: Real-time progress updates
- **Efficient Algorithms**: Optimized string parsing with minimal memory overhead

## Browser Compatibility

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Any modern browser with ES2020+ support

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

### Development Guidelines

1. Follow existing code style (TypeScript + ESLint)
2. Add tests for new features
3. Update documentation as needed
4. Ensure all builds pass before submitting PR

## License

This project is private and proprietary. All rights reserved.

## Author

Built by **Nyeya**

## Links

- [GitHub](https://github.com/nyeya)
- [Documentation](https://github.com/nyeya/sourcescrub)

## Roadmap

- [ ] Add support for more languages
- [ ] Implement AST-based parsing for improved accuracy
- [ ] Add batch processing for multiple archives
- [ ] Export processing statistics and reports
- [ ] Add API for programmatic access
- [ ] Support for custom language definitions
- [ ] Integration with popular IDEs

## Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- UI components from [shadcn/ui](https://ui.shadcn.com/)
- Icons by [Lucide](https://lucide.dev/)
