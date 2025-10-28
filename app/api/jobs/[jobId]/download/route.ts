import { NextResponse } from "next/server"
import fs from "fs"
import { Readable } from "stream"
import { jobManager } from "@/lib/job-manager"
import { getProcessedFilePathIfExists, processedFileName } from "@/lib/download-store"

export async function GET(_req: Request, { params }: { params: { jobId: string } }) {
  try {
    const { jobId } = params
    const job = jobManager.getJob(jobId)

    if (!job) {
      return NextResponse.json({ error: "Job not found" }, { status: 404 })
    }

    if (job.status !== "completed") {
      return NextResponse.json({ error: "Job not completed" }, { status: 400 })
    }

    const filePath = await getProcessedFilePathIfExists(jobId)
    if (!filePath) {
      return NextResponse.json({ error: "File not found" }, { status: 404 })
    }

    const filename = processedFileName(jobId)

    // Try to get file size for Content-Length header (improves download UX)
    let contentLength: number | undefined
    try {
      const st = await fs.promises.stat(filePath)
      contentLength = st.size
    } catch {}

    const headers = new Headers({
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${filename}"`,
    })
    if (typeof contentLength === "number") headers.set("Content-Length", String(contentLength))

    // Prefer streaming for better memory efficiency with large files
    try {
      if (typeof Readable !== "undefined" && typeof Readable.toWeb === "function") {
        const nodeStream = fs.createReadStream(filePath)
        const webStream = Readable.toWeb(nodeStream)
        return new NextResponse(webStream as any, { status: 200, headers })
      }
    } catch (streamErr) {
      // Streaming not available, fall through to buffer read
    }

    // Fallback: load entire file into memory (works in all environments)
    try {
      const buf = await fs.promises.readFile(filePath)
      return new NextResponse(new Uint8Array(buf) as any, { status: 200, headers })
    } catch (readErr) {
      console.error("Failed to read processed file:", readErr)
      return NextResponse.json({ error: "Failed to read file" }, { status: 500 })
    }
  } catch (error) {
    return NextResponse.json({ error: "Failed to download file" }, { status: 500 })
  }
}
