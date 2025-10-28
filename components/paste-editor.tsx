"use client"

import React, { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Switch } from "@/components/ui/switch"
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip"
import {
  Select,
  SelectTrigger,
  SelectContent,
  SelectItem,
  SelectValue,
} from "@/components/ui/select"
import Link from "next/link"
import { ArrowLeftIcon, SkipBack } from "lucide-react"
type LangOption = { id: string; name: string }

export default function PasteEditor({ languages }: { languages: LangOption[] }) {
  const [input, setInput] = useState("")
  const [output, setOutput] = useState("")
  const [loading, setLoading] = useState(false)
  const [commentsRemoved, setCommentsRemoved] = useState<number | null>(null)
  const [languageId, setLanguageId] = useState<string>("auto")
  const [preserveShebangs, setPreserveShebangs] = useState(true)
  const [preserveTodos, setPreserveTodos] = useState(false)
  const [preserveFixmes, setPreserveFixmes] = useState(false)
  const [removeBlankBefore, setRemoveBlankBefore] = useState(0)
  const [removeBlankAfter, setRemoveBlankAfter] = useState(0)
  const inputViewportRef = useRef<HTMLDivElement | null>(null)
  const outputViewportRef = useRef<HTMLDivElement | null>(null)
  const isSyncingRef = useRef<{ source?: 'input' | 'output'; raf?: number } | null>(null)
  const [syncEnabled, setSyncEnabled] = useState(true)

  useEffect(() => {
    // reset counts when input changes
    setCommentsRemoved(null)
  }, [input])

  async function processCode() {
    setLoading(true)
    try {
      const res = await fetch("/api/paste", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: input,
          languageId: languageId === "auto" ? null : languageId,
          options: {
            preserveShebangs,
            preserveTodos,
            preserveFixmes,
            removeBlankLinesBefore: Number(removeBlankBefore) || 0,
            removeBlankLinesAfter: Number(removeBlankAfter) || 0,
          },
        }),
      })

      if (!res.ok) {
        const text = await res.text()
        throw new Error(text || "Failed to process")
      }

      const data = await res.json()
      setOutput(data.content ?? "")
      setCommentsRemoved(typeof data.commentsRemoved === "number" ? data.commentsRemoved : null)
    } catch (err: any) {
      console.error(err)
      alert(err?.message || "Error processing code")
    } finally {
      setLoading(false)
    }
  }

  function clearAll() {
    setInput("")
    setOutput("")
    setCommentsRemoved(null)
  }

  function copyOutput() {
    if (!output) return
    navigator.clipboard
      .writeText(output)
      .then(() => {
        // small visual confirmation
      })
      .catch(() => alert("Copy failed"))
  }

  function downloadOutput() {
    if (!output) return
    const blob = new Blob([output], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = "processed.txt"
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  // synchronized scrolling logic (proportional)

  useEffect(() => {
    const inputEl = inputViewportRef.current
    const outputEl = outputViewportRef.current
    if (!inputEl || !outputEl) return

    const inEl = inputEl as HTMLDivElement
    const outEl = outputEl as HTMLDivElement

    let isHandling = false

    function syncScrollByLine(source: 'input' | 'output') {
      if (isHandling) return
      isHandling = true

      const src = source === 'input' ? inEl : outEl
      const dst = source === 'input' ? outEl : inEl

      // proportional sync only
      const srcScrollTop = src.scrollTop
      const srcScrollHeight = src.scrollHeight - src.clientHeight
      const dstScrollHeight = dst.scrollHeight - dst.clientHeight
      const ratio = srcScrollHeight > 0 ? srcScrollTop / srcScrollHeight : 0

      const rafId = window.requestAnimationFrame(() => {
        dst.scrollTop = Math.round(ratio * dstScrollHeight)
        isHandling = false
      })

      if (isSyncingRef.current) {
        if (isSyncingRef.current.raf) window.cancelAnimationFrame(isSyncingRef.current.raf)
        isSyncingRef.current.raf = rafId
      } else {
        isSyncingRef.current = { raf: rafId }
      }
    }

    function onInputScroll() {
      // check if sync is enabled via data attributes on the root elements
      const root = inEl.closest('[data-slot="scroll-area"]') as HTMLElement | null
      const otherRoot = outEl.closest('[data-slot="scroll-area"]') as HTMLElement | null
      if (
        root?.dataset.sync !== 'true' ||
        otherRoot?.dataset.sync !== 'true' ||
        otherRoot?.dataset.syncGroup !== root?.dataset.syncGroup
      )
        return
      syncScrollByLine('input')
    }

    function onOutputScroll() {
      const root = outEl.closest('[data-slot="scroll-area"]') as HTMLElement | null
      const otherRoot = inEl.closest('[data-slot="scroll-area"]') as HTMLElement | null
      if (
        root?.dataset.sync !== 'true' ||
        otherRoot?.dataset.sync !== 'true' ||
        otherRoot?.dataset.syncGroup !== root?.dataset.syncGroup
      )
        return
      syncScrollByLine('output')
    }

    inEl.addEventListener('scroll', onInputScroll, { passive: true })
    outEl.addEventListener('scroll', onOutputScroll, { passive: true })

    return () => {
      inEl.removeEventListener('scroll', onInputScroll)
      outEl.removeEventListener('scroll', onOutputScroll)
      if (isSyncingRef.current?.raf) window.cancelAnimationFrame(isSyncingRef.current.raf)
      isSyncingRef.current = null
    }
  }, [input, output])

  return (
    <div className="space-y-6">
        <div>
            <Link href="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeftIcon />
              </Link>
        </div>
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-foreground">Paste & Clean</h3>
          <p className="text-sm text-muted-foreground">Paste your code on the left and get a comment-free version on the right.</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-sm text-muted-foreground">Language</label>
          <Select value={languageId} onValueChange={(v) => setLanguageId(v)}>
            <SelectTrigger size="sm">
              <SelectValue>{languages.find((l) => l.id === languageId)?.name ?? 'Auto / Plain'}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">Auto / Plain</SelectItem>
              {languages.map((l) => (
                <SelectItem key={l.id} value={l.id}>
                  {l.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="p-4 rounded-lg border border-border bg-card/50">
          <div className="flex items-start justify-between mb-3">
            <div className="text-sm text-muted-foreground">Input</div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  try {
                    if (navigator.clipboard && navigator.clipboard.readText) {
                      const text = await navigator.clipboard.readText()
                      setInput((s) => s + text)
                    } else {
                      // fallback: prompt
                      const text = window.prompt("Paste your code here:") || ""
                      if (text) setInput((s) => s + text)
                    }
                  } catch (err: any) {
                    console.error(err)
                    // permission denied or other clipboard error: fallback to prompt
                    const text = window.prompt("Unable to access clipboard. Paste your code here:") || ""
                    if (text) setInput((s) => s + text)
                  }
                }}
              >
                Paste
              </Button>
              <Button size="sm" variant="outline" onClick={() => clearAll()}>Clear</Button>
            </div>
          </div>
          <ScrollArea className="h-72 md:h-[28rem]" viewportRef={inputViewportRef} sync={syncEnabled} syncGroup="paste">
            <Textarea placeholder="Paste your code here" value={input} onChange={(e) => setInput(e.target.value)} rows={18} className="min-h-full h-full resize-none" />
          </ScrollArea>
        </div>

        <div className="p-4 rounded-lg border border-border bg-card/50 flex flex-col">
          <div className="flex items-start justify-between mb-3">
            <div>
              <div className="text-sm text-muted-foreground">Processed</div>
              {commentsRemoved !== null && (
                <div className="text-xs text-muted-foreground">Comments removed: {commentsRemoved}</div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="default" onClick={processCode} disabled={loading || !input}>
                {loading ? "Processing..." : "Process"}
              </Button>
              <Button size="sm" variant="outline" onClick={copyOutput} disabled={!output}>
                Copy
              </Button>
              <Button size="sm" variant="ghost" onClick={downloadOutput} disabled={!output}>
                Download
              </Button>
            </div>
          </div>

          <ScrollArea className="h-72 md:h-[28rem]" viewportRef={outputViewportRef} sync={syncEnabled} syncGroup="paste">
            <Textarea readOnly value={output} onChange={() => {}} rows={18} className="min-h-full h-full resize-none" />
          </ScrollArea>

          <div className="mt-4 grid grid-cols-2 gap-4 text-sm text-muted-foreground">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={preserveShebangs} onChange={(e) => setPreserveShebangs(e.target.checked)} />
              Preserve shebangs
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={preserveTodos} onChange={(e) => setPreserveTodos(e.target.checked)} />
              Preserve TODO
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={preserveFixmes} onChange={(e) => setPreserveFixmes(e.target.checked)} />
              Preserve FIXME
            </label>
            <div className="flex gap-2 items-center">
              <div className="text-xs">Blank lines before:</div>
              <input type="number" min={0} className="w-16 rounded-md border px-2 py-1 bg-transparent text-sm" value={removeBlankBefore} onChange={(e) => setRemoveBlankBefore(Number(e.target.value))} />
            </div>
            <div className="flex gap-2 items-center">
              <div className="text-xs">Blank lines after:</div>
              <input type="number" min={0} className="w-16 rounded-md border px-2 py-1 bg-transparent text-sm" value={removeBlankAfter} onChange={(e) => setRemoveBlankAfter(Number(e.target.value))} />
            </div>
            <div className="flex items-center gap-2">
              <Tooltip>
                <TooltipTrigger>
                  <div className="flex items-center gap-2">
                    <Switch checked={syncEnabled} onCheckedChange={(v: boolean) => setSyncEnabled(!!v)} aria-label="Toggle synchronized scrolling" />
                    <span>Sync scroll</span>
                  </div>
                </TooltipTrigger>
                <TooltipContent sideOffset={6}>
                  Sync scrolling between input and processed panes using a diff-based mapping. Falls back to proportional sync when mapping is unavailable.
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
