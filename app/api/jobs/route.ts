import { type NextRequest, NextResponse } from "next/server"
import { jobManager } from "@/lib/job-manager"
import { processArchive } from "@/lib/worker"

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const file = formData.get("file") as File
    const settingsRaw = formData.get("settings")
    let settings = undefined
    if (settingsRaw) {
      try {
        settings = JSON.parse(settingsRaw as string)
      } catch {
        return NextResponse.json({ error: "Invalid settings" }, { status: 400 })
      }
    }

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 })
    }

    if (!file.name.endsWith(".zip")) {
      return NextResponse.json({ error: "Only ZIP files are supported" }, { status: 400 })
    }

    // Create job immediately and return ID to client
    const jobId = jobManager.createJob()

    // Process archive asynchronously - don't await to avoid request timeout
    // Client will poll/stream job status using the returned jobId
    processArchive(jobId, file, settings).catch((error) => {
      jobManager.updateJob(jobId, {
        status: "failed",
        error: error.message,
      })
    })

    return NextResponse.json({ jobId }, { status: 201 })
  } catch (error) {
    return NextResponse.json({ error: "Failed to create job" }, { status: 500 })
  }
}
