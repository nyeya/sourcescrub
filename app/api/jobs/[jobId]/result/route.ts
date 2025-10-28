import { type NextRequest, NextResponse } from "next/server"
import { jobManager } from "@/lib/job-manager"

export async function GET(request: NextRequest, { params }: { params: Promise<{ jobId: string }> }) {
  try {
    const { jobId } = await params
    let result = jobManager.getJobResult(jobId)
    if (!result) {
      // Brief retry delay - job may have just completed and result is being finalized
      await new Promise((resolve) => setTimeout(resolve, 150))
      result = jobManager.getJobResult(jobId)
    }

    if (!result) {
      return NextResponse.json({ error: "Result not found" }, { status: 404 })
    }

    return NextResponse.json(result)
  } catch (error) {
    return NextResponse.json({ error: "Failed to fetch result" }, { status: 500 })
  }
}
