"use client"

import { useState, useEffect } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { FileUploadEnhanced } from "./file-upload-enhanced"
import { AdvancedSettings } from "./advanced-settings"
import { ProcessingHistory } from "./processing-history"
import { Settings, History, Upload } from "lucide-react"

export function EnhancedFileProcessor() {
  const [settings, setSettings] = useState({
    preserveLicenseHeaders: true,
    preserveShebangs: true,
    preserveTodos: false,
    preserveFixmes: false,
    preserveSpecialComments: true,
    customPatterns: [] as string[],
    minFileSize: 0,
    maxFileSize: 100,
    removeBlankLinesBefore: 0,
    removeBlankLinesAfter: 0,
  })

  // Load settings from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem("sourcescrub.settings")
      if (raw) {
        const parsed = JSON.parse(raw)
        setSettings((s) => ({ ...s, ...parsed }))
      }
    } catch (e) {
      // ignore parse errors
    }
  }, [])

  // Persist settings to localStorage when they change
  useEffect(() => {
    try {
      localStorage.setItem("sourcescrub.settings", JSON.stringify(settings))
    } catch (e) {
      // ignore storage errors
    }
  }, [settings])

  return (
    <div className="space-y-6">
      <Tabs defaultValue="upload" className="w-full">
        <TabsList className="grid w-full max-w-md mx-auto grid-cols-3 bg-muted/50">
          <TabsTrigger value="upload" className="gap-2">
            <Upload className="h-4 w-4" />
            Upload
          </TabsTrigger>
          <TabsTrigger value="settings" className="gap-2">
            <Settings className="h-4 w-4" />
            Settings
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2">
            <History className="h-4 w-4" />
            History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload" className="mt-8">
          <FileUploadEnhanced settings={settings} />
        </TabsContent>

        <TabsContent value="settings" className="mt-8">
          <AdvancedSettings settings={settings} onSettingsChange={setSettings} />
        </TabsContent>

        <TabsContent value="history" className="mt-8">
          <ProcessingHistory />
        </TabsContent>
      </Tabs>
    </div>
  )
}
