"use client"

import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { X, Plus } from "lucide-react"
import { useState } from "react"

interface AdvancedSettingsProps {
  settings: {
    preserveLicenseHeaders: boolean
    preserveShebangs: boolean
    preserveTodos: boolean
    preserveFixmes: boolean
    preserveSpecialComments?: boolean
    removeBlankLinesBefore?: number
    removeBlankLinesAfter?: number
    customPatterns: string[]
    minFileSize: number
    maxFileSize: number
  }
  onSettingsChange: (settings: any) => void
}

export function AdvancedSettings({ settings, onSettingsChange }: AdvancedSettingsProps) {
  const [newPattern, setNewPattern] = useState("")

  const updateSetting = (key: string, value: any) => {
    onSettingsChange({ ...settings, [key]: value })
  }

  const addPattern = () => {
    if (newPattern.trim()) {
      updateSetting("customPatterns", [...settings.customPatterns, newPattern.trim()])
      setNewPattern("")
    }
  }

  const removePattern = (index: number) => {
    updateSetting(
      "customPatterns",
      settings.customPatterns.filter((_, i) => i !== index),
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Card className="p-6 border-border/50">
        <h3 className="text-lg font-semibold text-foreground mb-6">Comment Preservation Rules</h3>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="license-headers" className="text-sm font-medium">
                Preserve License Headers
              </Label>
              <p className="text-xs text-muted-foreground">Keep copyright and license information at file tops</p>
            </div>
            <Switch
              id="license-headers"
              checked={settings.preserveLicenseHeaders}
              onCheckedChange={(checked) => updateSetting("preserveLicenseHeaders", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="shebangs" className="text-sm font-medium">
                Preserve Shebangs
              </Label>
              <p className="text-xs text-muted-foreground">Keep #! lines for executable scripts</p>
            </div>
            <Switch
              id="shebangs"
              checked={settings.preserveShebangs}
              onCheckedChange={(checked) => updateSetting("preserveShebangs", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="todos" className="text-sm font-medium">
                Preserve TODO Comments
              </Label>
              <p className="text-xs text-muted-foreground">Keep comments containing TODO markers</p>
            </div>
            <Switch
              id="todos"
              checked={settings.preserveTodos}
              onCheckedChange={(checked) => updateSetting("preserveTodos", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="fixmes" className="text-sm font-medium">
                Preserve FIXME Comments
              </Label>
              <p className="text-xs text-muted-foreground">Keep comments containing FIXME markers</p>
            </div>
            <Switch
              id="fixmes"
              checked={settings.preserveFixmes}
              onCheckedChange={(checked) => updateSetting("preserveFixmes", checked)}
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label htmlFor="special" className="text-sm font-medium">
                Preserve Special Comments
              </Label>
              <p className="text-xs text-muted-foreground">Keep region markers, doc-tags, or other special markers</p>
            </div>
            <Switch
              id="special"
              checked={!!settings.preserveSpecialComments}
              onCheckedChange={(checked) => updateSetting("preserveSpecialComments", checked)}
            />
          </div>
        </div>
      </Card>

      <Card className="p-6 border-border/50">
        <h3 className="text-lg font-semibold text-foreground mb-6">Custom Patterns</h3>
        <div className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Enter regex pattern to preserve (e.g., @preserve)"
              value={newPattern}
              onChange={(e) => setNewPattern(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addPattern()}
              className="flex-1"
            />
            <Button onClick={addPattern} size="icon" variant="secondary">
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          {settings.customPatterns.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {settings.customPatterns.map((pattern, index) => (
                <Badge key={index} variant="secondary" className="gap-2 pr-1">
                  <span className="font-mono text-xs">{pattern}</span>
                  <button
                    onClick={() => removePattern(index)}
                    className="hover:bg-muted rounded p-0.5 transition-colors"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>
      </Card>

      <Card className="p-6 border-border/50">
        <h3 className="text-lg font-semibold text-foreground mb-6">Blank Line Removal</h3>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="blank-before" className="text-sm font-medium">
              Remove Blank Lines Before (N)
            </Label>
            <Input
              id="blank-before"
              type="number"
              min="0"
              value={settings.removeBlankLinesBefore ?? 0}
              onChange={(e) => updateSetting("removeBlankLinesBefore", Number.parseInt(e.target.value) || 0)}
            />
            <p className="text-xs text-muted-foreground">Remove up to N blank lines before removed comments</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="blank-after" className="text-sm font-medium">
              Remove Blank Lines After (N)
            </Label>
            <Input
              id="blank-after"
              type="number"
              min="0"
              value={settings.removeBlankLinesAfter ?? 0}
              onChange={(e) => updateSetting("removeBlankLinesAfter", Number.parseInt(e.target.value) || 0)}
            />
            <p className="text-xs text-muted-foreground">Remove up to N blank lines after removed comments</p>
          </div>
        </div>
      </Card>

      <Card className="p-6 border-border/50">
        <h3 className="text-lg font-semibold text-foreground mb-6">File Size Limits</h3>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="min-size" className="text-sm font-medium">
              Minimum File Size (KB)
            </Label>
            <Input
              id="min-size"
              type="number"
              min="0"
              value={settings.minFileSize}
              onChange={(e) => updateSetting("minFileSize", Number.parseInt(e.target.value) || 0)}
            />
            <p className="text-xs text-muted-foreground">Skip files smaller than this size</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="max-size" className="text-sm font-medium">
              Maximum Archive Size (MB)
            </Label>
            <Input
              id="max-size"
              type="number"
              min="1"
              max="500"
              value={settings.maxFileSize}
              onChange={(e) => updateSetting("maxFileSize", Number.parseInt(e.target.value) || 100)}
            />
            <p className="text-xs text-muted-foreground">Maximum size for uploaded archives</p>
          </div>
        </div>
      </Card>
    </div>
  )
}
