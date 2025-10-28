"use client"

import { useEffect, useState } from "react"

interface StreamedJobStatus {
  status: "pending" | "processing" | "completed" | "failed"
  progress: number
  currentFile?: string
  processedFiles?: number
  totalFiles?: number
  error?: string
}

export function useJobStream(jobId: string | null) {
  const [status, setStatus] = useState<StreamedJobStatus | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!jobId) {
      return
    }

    let eventSource: EventSource

    try {
      eventSource = new EventSource(`/api/jobs/${jobId}/stream`)
    } catch (err) {
      console.error("Failed to create EventSource connection:", err)
      setError("Failed to create connection")
      return
    }

    eventSource.onopen = () => {
      // Connection established successfully, clear any previous errors
      setError(null)
    }

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        setStatus(data)

        if (error) {
          setError(null)
        }
      } catch (err) {
        console.error("Failed to parse SSE message:", err)
        setError("Failed to parse update")
      }
    }

    eventSource.onerror = (ev) => {
      // EventSource fires 'error' for both normal closure and actual errors
      // Check readyState to distinguish between them
      if (eventSource.readyState === EventSource.CLOSED) {
        // Normal closure - server finished streaming (job completed/failed)
        setError(null)
        try {
          eventSource.close()
        } catch {}
        return
      }

      if (eventSource.readyState === EventSource.CONNECTING) {
        // Browser is attempting to reconnect after temporary disconnection
        setError("Reconnecting...")
        return
      }

      // Unexpected error - connection failed and won't recover
      console.error("EventSource connection error:", ev)
      setError("Connection error")
      try {
        eventSource.close()
      } catch {}
    }

    // Cleanup: close connection when component unmounts or jobId changes
    return () => {
      try {
        if (eventSource && eventSource.readyState !== EventSource.CLOSED) {
          eventSource.close()
        }
      } catch (err) {
        console.error("Error closing EventSource during cleanup:", err)
      }
    }
  }, [jobId])

  return { status, error }
}
