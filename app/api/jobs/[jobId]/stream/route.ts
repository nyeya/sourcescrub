import type { NextRequest } from "next/server"
import { jobManager } from "@/lib/job-manager"

export async function GET(request: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  try {
    const { jobId } = await params

    const job = jobManager.getJob(jobId)

    if (!job) {
      return new Response("Job not found", { status: 404 })
    }

    // Return 410 Gone to prevent EventSource from auto-reconnecting to finished jobs
    // This saves unnecessary network traffic and server resources
    if (job.status === "completed" || job.status === "failed") {
      return new Response("Job already finished", { status: 410 })
    }

    const encoder = new TextEncoder()

    // Server-Sent Events stream for real-time job progress updates
    const stream = new ReadableStream({
      async start(controller) {
        // Track timers and connection state to ensure clean shutdown
        let interval: ReturnType<typeof setInterval> | null = null
        let heartbeat: ReturnType<typeof setInterval> | null = null
        let closed = false

        const abortHandler = () => {
          safeClose()
        }

        // Clean up all timers and event listeners to prevent memory leaks
        const cleanup = () => {
          try {
            if (interval) {
              clearInterval(interval)
              interval = null
            }
          } catch {}
          try {
            if (heartbeat) {
              clearInterval(heartbeat)
              heartbeat = null
            }
          } catch {}
          try {
            request.signal.removeEventListener("abort", abortHandler)
          } catch {}
        }

        // Safely close the stream, preventing multiple close attempts
        const safeClose = () => {
          if (closed) return
          closed = true
          cleanup()
          try {
            controller.close()
          } catch (err) {
            // Controller may already be closed by the browser
          }
        }

        // Send SSE-formatted message to client
        const sendEvent = (data: any) => {
          if (closed) return
          try {
            const message = `data: ${JSON.stringify(data)}\n\n`
            controller.enqueue(encoder.encode(message))
          } catch (err) {
            // Stream likely closed, clean up gracefully
            safeClose()
          }
        }

        // Send initial job state immediately upon connection
        sendEvent({
          status: job.status,
          progress: job.progress,
          currentFile: job.currentFile,
          processedFiles: job.processedFiles || 0,
          totalFiles: job.totalFiles || 0,
        })

        // Poll job status every 500ms and stream updates to client
        interval = setInterval(() => {
          try {
            const currentJob = jobManager.getJob(jobId)

            if (!currentJob) {
              // Job was removed from manager, close stream
              safeClose()
              return
            }

            sendEvent({
              status: currentJob.status,
              progress: currentJob.progress,
              currentFile: currentJob.currentFile,
              processedFiles: currentJob.processedFiles || 0,
              totalFiles: currentJob.totalFiles || 0,
              error: currentJob.error,
            })

            // Job finished - send final update then close stream after brief delay
            if (currentJob.status === "completed" || currentJob.status === "failed") {
              if (interval) {
                clearInterval(interval)
                interval = null
              }
              // 100ms delay ensures client receives the final message before close
              setTimeout(() => safeClose(), 100)
            }
          } catch (err) {
            safeClose()
          }
        }, 500)

        // Send heartbeat every 15s to keep connection alive through proxies/load balancers
        heartbeat = setInterval(() => {
          if (closed) return
          try {
            controller.enqueue(encoder.encode(`: heartbeat\n\n`))
          } catch (err) {
            safeClose()
          }
        }, 15000)

        // Handle client disconnect (browser tab closed, navigation, etc.)
        request.signal.addEventListener("abort", abortHandler)
      },
    })

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "Access-Control-Allow-Origin": "*",
        "X-Accel-Buffering": "no",
      },
    })
  } catch (error) {
    console.error("[SSE] Unexpected error in stream endpoint:", error)
    return new Response("Internal server error", { status: 500 })
  }
}
