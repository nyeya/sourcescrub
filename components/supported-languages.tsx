import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import languageConfig from "@/config/languages.json"

export function SupportedLanguages() {
  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold text-foreground mb-4">Supported Languages</h3>
      <div className="flex flex-wrap gap-2">
        {languageConfig.languages.map((lang) => (
          <Badge key={lang.id} variant="secondary" className="font-mono text-xs">
            {lang.name}
          </Badge>
        ))}
      </div>
      <p className="text-sm text-muted-foreground mt-4">
        Automatically detects language by file extension and applies appropriate comment removal strategies.
      </p>
    </Card>
  )
}
