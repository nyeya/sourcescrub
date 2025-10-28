import React from "react"
import PasteEditor from "@/components/paste-editor"
import languageConfig from "@/config/languages.json"

export default function PastePage() {
  const languages = (languageConfig.languages || []).map((l: any) => ({ id: l.id, name: l.name }))

  return (
    <main className="container mx-auto px-4 py-16">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-foreground">Paste to Remove Comments</h2>
          <p className="text-muted-foreground">Quickly strip comments from a snippet of code. Select language or use auto-detection.</p>
        </div>

        <PasteEditor languages={languages} />
      </div>
    </main>
  )
}
